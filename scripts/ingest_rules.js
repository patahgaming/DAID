#!/usr/bin/env node
/**
 * ingest_rules.js
 *
 * Ingests 5e SRD markdown files into Qdrant for RAG retrieval.
 * Uses MySQL srd_entries as source, chunks each entry, embeds, upserts to Qdrant.
 *
 * Usage: node scripts/ingest_rules.js [--from-mysql|--from-md]
 */

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { QdrantClient } = require('@qdrant/js-client-rest');

// ── Config ──────────────────────────────────────────────────────────────────
const QDRANT_URL = process.env.QDRANT_URL || 'http://localhost:6333';
const COLLECTION = process.env.QDRANT_COLLECTION_RULES || 'dnd_rules';
const CHUNK_SIZE = 500; // approximate tokens per chunk
const CHUNK_OVERLAP = 50;

const DB_CONFIG = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: parseInt(process.env.MYSQL_PORT || '3306', 10),
  user: process.env.MYSQL_USER || 'daid',
  password: process.env.MYSQL_PASSWORD || 'daid_secret',
  database: process.env.MYSQL_DATABASE || 'daid_srd',
};

const DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, '../data');
const CHUNKS_DIR = path.join(DATA_DIR, 'rules', 'chunks');

// ── Helpers ─────────────────────────────────────────────────────────────────

/** Simple token counter (split by whitespace) */
function countTokens(text) {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Split text into chunks by paragraphs/tokens */
function chunkText(text, maxTokens = CHUNK_SIZE, overlap = CHUNK_OVERLAP) {
  const paragraphs = text.split(/\n\n+/).filter(Boolean);
  const chunks = [];
  let currentChunk = '';
  let currentTokens = 0;

  for (const para of paragraphs) {
    const paraTokens = countTokens(para);

    if (currentTokens + paraTokens > maxTokens && currentChunk) {
      chunks.push(currentChunk.trim());
      // Overlap: keep last `overlap` tokens worth
      const words = currentChunk.split(/\s+/);
      currentChunk = words.slice(-overlap).join(' ') + '\n\n';
      currentTokens = countTokens(currentChunk);
    }

    currentChunk += para + '\n\n';
    currentTokens = countTokens(currentChunk);
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

/** Embed text using DeepSeek API (or placeholder for now) */
async function embedText(text) {
  // In production: use OpenAI/DeepSeek embeddings API
  // For now, return a placeholder vector
  // const response = await fetch('https://api.deepseek.com/v1/embeddings', { ... });
  console.log(`  → Embedding ${countTokens(text)} tokens...`);
  return new Array(1536).fill(0).map(() => Math.random() * 0.01); // placeholder
}

// ── Ingest from MySQL ───────────────────────────────────────────────────────

async function ingestFromMySQL() {
  console.log('══ Ingest Rules from MySQL ══');

  const conn = await mysql.createConnection(DB_CONFIG);
  try {
    await conn.query(`USE \`${DB_CONFIG.database}\``);

    const [rows] = await conn.query('SELECT id, category, entry_name, title, content FROM srd_entries');

    console.log(`Found ${rows.length} entries in MySQL`);

    const qdrant = new QdrantClient({ url: QDRANT_URL });

    // Ensure collection exists
    const collections = await qdrant.getCollections();
    if (!collections.collections.some(c => c.name === COLLECTION)) {
      await qdrant.createCollection(COLLECTION, {
        vectors: { size: 1536, distance: 'Cosine' },
      });
      console.log(`✓ Collection "${COLLECTION}" created`);
    }

    let totalChunks = 0;
    const points = [];

    for (const row of rows) {
      const chunks = chunkText(row.content);
      for (let i = 0; i < chunks.length; i++) {
        const chunkId = `${row.category}_${row.entry_name}_chunk_${i}`;
        const vector = await embedText(chunks[i]);

        points.push({
          id: chunkId,
          vector,
          payload: {
            category: row.category,
            entryName: row.entry_name,
            title: row.title,
            text: chunks[i],
            chunkIndex: i,
            sourceId: row.id,
          },
        });

        totalChunks++;

        // Batch upsert every 50 points
        if (points.length >= 50) {
          await qdrant.upsert(COLLECTION, { points });
          console.log(`  ✓ Upserted ${points.length} chunks (${totalChunks} total)`);
          points.length = 0;
        }
      }
    }

    // Final batch
    if (points.length > 0) {
      await qdrant.upsert(COLLECTION, { points });
      console.log(`  ✓ Upserted final ${points.length} chunks`);
    }

    console.log(`\n✓ Done! ${totalChunks} chunks indexed from ${rows.length} entries`);
  } finally {
    await conn.end();
  }
}

// ── Ingest from MD files directly ───────────────────────────────────────────

async function ingestFromMD() {
  console.log('══ Ingest Rules from MD files ══');

  const srdDir = path.join(DATA_DIR, 'srd-5e-2024');
  if (!fs.existsSync(srdDir)) {
    console.error('SRD directory not found. Run `make setup` first.');
    process.exit(1);
  }

  const categories = ['Characterizations', 'Classes', 'Equipment', 'Gamemastering', 'Gameplay', 'Monsters', 'Races', 'Spells', 'Treasure'];

  const qdrant = new QdrantClient({ url: QDRANT_URL });
  const collections = await qdrant.getCollections();
  if (!collections.collections.some(c => c.name === COLLECTION)) {
    await qdrant.createCollection(COLLECTION, {
      vectors: { size: 1536, distance: 'Cosine' },
    });
  }

  fs.mkdirSync(CHUNKS_DIR, { recursive: true });

  let totalChunks = 0;
  const points = [];

  for (const category of categories) {
    const catDir = path.join(srdDir, category);
    if (!fs.existsSync(catDir)) continue;

    const files = fs.readdirSync(catDir).filter(f => f.endsWith('.md'));
    for (const file of files) {
      const entryName = file.replace('.md', '');
      const content = fs.readFileSync(path.join(catDir, file), 'utf-8');
      const chunks = chunkText(content);

      for (let i = 0; i < chunks.length; i++) {
        const chunkId = `${category}_${entryName}_chunk_${i}`;
        const vector = await embedText(chunks[i]);

        points.push({
          id: chunkId,
          vector,
          payload: {
            category,
            entryName,
            text: chunks[i],
            chunkIndex: i,
          },
        });

        totalChunks++;

        if (points.length >= 50) {
          await qdrant.upsert(COLLECTION, { points });
          points.length = 0;
        }
      }
    }
    console.log(`  ✓ ${category}: done`);
  }

  if (points.length > 0) {
    await qdrant.upsert(COLLECTION, { points });
  }

  console.log(`\n✓ Done! ${totalChunks} chunks indexed`);
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const mode = args.includes('--from-md') ? 'md' : 'mysql';

  if (mode === 'md') {
    await ingestFromMD();
  } else {
    await ingestFromMySQL();
  }
}

main().catch(err => {
  console.error('✗ Ingest failed:', err.message);
  process.exit(1);
});

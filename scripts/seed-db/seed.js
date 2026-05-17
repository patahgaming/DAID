#!/usr/bin/env node

/**
 * Seed MySQL with 5e SRD markdown entries.
 *
 * Reads all .md files from /data/srd-5e-2024/ (git submodule),
 * parses them into srd_entries table, and skips if already seeded.
 *
 * Usage:  node seed.js
 * Env:    MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE
 */

const fs   = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

// ── Config ──────────────────────────────────────────────────────────────────
const SRD_DIR = process.env.SRD_DIR || '/data/srd-5e-2024';
const DB_CONFIG = {
  host:     process.env.MYSQL_HOST     || 'mysql',
  port:     parseInt(process.env.MYSQL_PORT, 10) || 3306,
  user:     process.env.MYSQL_USER     || 'daid',
  password: process.env.MYSQL_PASSWORD || 'daid_secret',
  database: process.env.MYSQL_DATABASE || 'daid_srd',
  charset:  'utf8mb4',
};

const SEED_KEY = 'srd_5e_2024_md';

// Dirs to scan inside the SRD repo (skip "Alt" variants and dotfiles)
const CATEGORIES = [
  'Characterizations',
  'Classes',
  'Equipment',
  'Gamemastering',
  'Gameplay',
  'Monsters',
  'Races',
  'Spells',
  'Treasure',
];

// ── Helpers ─────────────────────────────────────────────────────────────────

/** Parse the first H1 heading from markdown content. */
function extractTitle(content) {
  const match = content.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : null;
}

/** Recursively find all .md files in a directory (flat 1-level only). */
function findMdFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries
    .filter(e => e.isFile() && e.name.endsWith('.md') && !e.name.startsWith('.'))
    .map(e => path.join(dir, e.name));
}

/** Wait for MySQL to accept connections (retry up to 60s). */
async function waitForMySQL(maxRetries = 30, delayMs = 2000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const conn = await mysql.createConnection({
        host: DB_CONFIG.host,
        port: DB_CONFIG.port,
        user: DB_CONFIG.user,
        password: DB_CONFIG.password,
      });
      await conn.ping();
      await conn.end();
      console.log('✓ MySQL is ready');
      return;
    } catch (err) {
      console.log(`Waiting for MySQL... (${i + 1}/${maxRetries})`);
      await new Promise(r => setTimeout(r, delayMs));
    }
  }
  throw new Error('MySQL not reachable after max retries');
}

/** Ensure the database and tables exist. */
async function ensureSchema(conn) {
  // Create database if not exists
  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_CONFIG.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await conn.query(`USE \`${DB_CONFIG.database}\``);

  // Create tables
  await conn.query(`
    CREATE TABLE IF NOT EXISTS srd_entries (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      category    VARCHAR(50)  NOT NULL,
      entry_name  VARCHAR(255) NOT NULL,
      title       VARCHAR(255),
      content     LONGTEXT     NOT NULL,
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_category   (category),
      INDEX idx_entry_name (entry_name),
      FULLTEXT idx_content (content)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS srd_seed_status (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      seed_key    VARCHAR(100) UNIQUE NOT NULL,
      seeded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  console.log('✓ Schema ensured');
}

/** Check if already seeded. */
async function isSeeded(conn) {
  const [rows] = await conn.query(
    'SELECT id FROM srd_seed_status WHERE seed_key = ?',
    [SEED_KEY]
  );
  return rows.length > 0;
}

/** Mark seeding as complete. */
async function markSeeded(conn) {
  await conn.query(
    'INSERT INTO srd_seed_status (seed_key) VALUES (?)',
    [SEED_KEY]
  );
  console.log('✓ Seed status recorded');
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log('══ DAID SRD Seed ══');
  console.log(`SRD directory: ${SRD_DIR}`);

  await waitForMySQL();

  const conn = await mysql.createConnection(DB_CONFIG);
  try {
    await ensureSchema(conn);

    if (await isSeeded(conn)) {
      console.log('✓ Already seeded — skipping');
      return;
    }

    console.log('→ Seeding SRD entries...');
    let totalInserted = 0;

    for (const category of CATEGORIES) {
      const catDir = path.join(SRD_DIR, category);
      const mdFiles = findMdFiles(catDir);

      if (mdFiles.length === 0) {
        console.log(`  ○ ${category}: 0 files (skipped)`);
        continue;
      }

      for (const filePath of mdFiles) {
        const entryName = path.basename(filePath, '.md');
        const content = fs.readFileSync(filePath, 'utf-8');
        const title = extractTitle(content) || entryName;

        await conn.query(
          'INSERT INTO srd_entries (category, entry_name, title, content) VALUES (?, ?, ?, ?)',
          [category, entryName, title, content]
        );
        totalInserted++;
      }

      console.log(`  ✓ ${category}: ${mdFiles.length} entries`);
    }

    await markSeeded(conn);
    console.log(`\n✓ Seeding complete — ${totalInserted} total entries inserted`);
  } finally {
    await conn.end();
  }
}

main().catch(err => {
  console.error('✗ Seed failed:', err.message);
  process.exit(1);
});

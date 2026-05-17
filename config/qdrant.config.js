const { QdrantClient } = require('@qdrant/js-client-rest');

const client = new QdrantClient({
  url: process.env.QDRANT_URL || 'http://localhost:6333',
});

const COLLECTIONS = {
  RULES: process.env.QDRANT_COLLECTION_RULES || 'dnd_rules',
  WORLD: process.env.QDRANT_COLLECTION_WORLD || 'dnd_world',
};

const SEARCH_THRESHOLD = parseFloat(process.env.QDRANT_SEARCH_THRESHOLD || '0.75');

/** Ensure collections exist with proper vector config (1536 = OpenAI ada2, DeepSeek) */
async function ensureCollections() {
  const existing = await client.getCollections();
  const existingNames = existing.collections.map(c => c.name);

  for (const name of Object.values(COLLECTIONS)) {
    if (!existingNames.includes(name)) {
      await client.createCollection(name, {
        vectors: { size: 1536, distance: 'Cosine' },
      });
      console.log(`✓ Qdrant collection created: ${name}`);
    }
  }
}

module.exports = { client, COLLECTIONS, SEARCH_THRESHOLD, ensureCollections };

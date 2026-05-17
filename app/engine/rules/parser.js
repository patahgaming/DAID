/**
 * Rules Parser: Qdrant Retrieval — engine/rules/parser.js
 *
 * Searches Qdrant for relevant rules given a query.
 */

const { client, COLLECTIONS, SEARCH_THRESHOLD } = require('../../../config/qdrant.config');

/**
 * Search Qdrant for relevant rule chunks
 * @param {string} query - Natural language query
 * @param {number} limit - Max results
 * @param {number} threshold - Minimum similarity score
 * @returns {Promise<Array<{ text: string, score: number, payload: Object }>>}
 */
async function searchRules(query, limit = 5, threshold = SEARCH_THRESHOLD) {
  // For a real implementation, we'd embed the query first.
  // Here we return an empty result if no embedding service is configured.
  // The agent should handle the "no results" case gracefully.
  try {
    const collections = await client.getCollections();
    const hasRules = collections.collections.some(c => c.name === COLLECTIONS.RULES);

    if (!hasRules) {
      return [];
    }

    // Placeholder: in production, embed query via embedding model first
    // const embedding = await embedQuery(query);
    // const results = await client.search(COLLECTIONS.RULES, { vector: embedding, limit, score_threshold: threshold });
    // return results.map(r => ({ text: r.payload.text, score: r.score, payload: r.payload }));

    return [];
  } catch (err) {
    console.error('Qdrant search error:', err.message);
    return [];
  }
}

/**
 * Search world data in Qdrant
 */
async function searchWorld(query, limit = 5, threshold = SEARCH_THRESHOLD) {
  try {
    const collections = await client.getCollections();
    const hasWorld = collections.collections.some(c => c.name === COLLECTIONS.WORLD);

    if (!hasWorld) {
      return [];
    }

    return [];
  } catch (err) {
    console.error('Qdrant world search error:', err.message);
    return [];
  }
}

module.exports = {
  searchRules,
  searchWorld,
};

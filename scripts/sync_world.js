#!/usr/bin/env node
/**
 * sync_world.js
 *
 * Merges world_base.json + world_state.json and upserts to Qdrant collection "dnd_world".
 * Run whenever world_state.json is updated.
 */

const fs = require('fs');
const path = require('path');
const { QdrantClient } = require('@qdrant/js-client-rest');

const QDRANT_URL = process.env.QDRANT_URL || 'http://localhost:6333';
const COLLECTION = process.env.QDRANT_COLLECTION_WORLD || 'dnd_world';
const DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, '../data');

async function syncWorld() {
  console.log('══ Sync World to Qdrant ══');

  const basePath = path.join(DATA_DIR, 'world', 'world_base.json');
  const statePath = path.join(DATA_DIR, 'world', 'world_state.json');

  if (!fs.existsSync(basePath)) {
    console.log('No world_base.json found — skipping world sync');
    return;
  }

  const base = JSON.parse(fs.readFileSync(basePath, 'utf-8'));
  const state = fs.existsSync(statePath)
    ? JSON.parse(fs.readFileSync(statePath, 'utf-8'))
    : { locations: {}, npcs: {}, factions: {} };

  const qdrant = new QdrantClient({ url: QDRANT_URL });

  // Ensure collection
  const collections = await qdrant.getCollections();
  if (!collections.collections.some(c => c.name === COLLECTION)) {
    await qdrant.createCollection(COLLECTION, {
      vectors: { size: 1536, distance: 'Cosine' },
    });
    console.log(`✓ Collection "${COLLECTION}" created`);
  }

  const points = [];

  // Index locations/features from world base
  const features = base.features || base.pack?.cells || [];
  for (const feature of features) {
    const id = feature.id || feature.i;
    const name = feature.name || `Location ${id}`;
    const override = state.locations?.[id] || {};

    const merged = {
      id,
      name,
      type: feature.type || 'location',
      ...feature,
      ...override,
    };

    const text = `Location: ${name}\nType: ${merged.type}\nStatus: ${override.status || 'normal'}\n${JSON.stringify(merged)}`;
    const vector = new Array(1536).fill(0).map(() => Math.random() * 0.01); // placeholder

    points.push({
      id: `world_loc_${id}`,
      vector,
      payload: {
        type: 'location',
        entityId: id,
        name,
        text: text.substring(0, 2000),
        data: merged,
      },
    });
  }

  // Index NPCs from world state
  for (const [npcId, npcData] of Object.entries(state.npcs || {})) {
    const text = `NPC: ${npcId}\nStatus: ${npcData.status}\n${JSON.stringify(npcData)}`;
    const vector = new Array(1536).fill(0).map(() => Math.random() * 0.01);

    points.push({
      id: `world_npc_${npcId}`,
      vector,
      payload: {
        type: 'npc',
        entityId: npcId,
        name: npcId,
        text: text.substring(0, 2000),
        data: npcData,
      },
    });
  }

  // Index factions
  for (const [factionId, factionData] of Object.entries(state.factions || {})) {
    const text = `Faction: ${factionId}\nRelation: ${factionData.playerRelation}\n${JSON.stringify(factionData)}`;
    const vector = new Array(1536).fill(0).map(() => Math.random() * 0.01);

    points.push({
      id: `world_faction_${factionId}`,
      vector,
      payload: {
        type: 'faction',
        entityId: factionId,
        name: factionId,
        text: text.substring(0, 2000),
        data: factionData,
      },
    });
  }

  if (points.length > 0) {
    // Delete existing points first, then upsert
    // (simplified: upsert will overwrite same IDs)
    await qdrant.upsert(COLLECTION, { points });
  }

  console.log(`✓ Synced ${points.length} world entities to Qdrant`);
}

syncWorld().catch(err => {
  console.error('✗ World sync failed:', err.message);
  process.exit(1);
});

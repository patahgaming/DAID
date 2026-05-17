/**
 * World Query Tool — agent/tools/world_query.tool.js
 *
 * Queries world data (merged base + state) for location/NPC/faction info.
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, '../../../data');

/**
 * Load and merge world base + state
 */
function loadWorld() {
  const basePath = path.join(DATA_DIR, 'world', 'world_base.json');
  const statePath = path.join(DATA_DIR, 'world', 'world_state.json');

  let base = {};
  let state = {};

  try { base = JSON.parse(fs.readFileSync(basePath, 'utf-8')); } catch (e) { /* no base yet */ }
  try { state = JSON.parse(fs.readFileSync(statePath, 'utf-8')); } catch (e) { /* no state yet */ }

  return { base, state };
}

/**
 * Query world information
 * @param {Object} params
 * @param {string} params.queryType - 'location' | 'npc' | 'faction' | 'region'
 * @param {string} params.entityId - ID of the entity
 * @returns {Object} World context
 */
async function worldQueryTool(params) {
  const { queryType = 'location', entityId } = params;
  const { base, state } = loadWorld();

  let result = { queryType, entityId, found: false };

  switch (queryType) {
  case 'location': {
    const loc = base.features?.find(f => f.id === entityId || f.name === entityId) || {};
    const override = state.locations?.[entityId] || {};
    result = { ...result, ...loc, ...override, found: !!loc.id || !!override.status };
    break;
  }
  case 'npc': {
    const npc = state.npcs?.[entityId] || {};
    result = { ...result, ...npc, found: !!npc.status };
    break;
  }
  case 'faction': {
    const faction = state.factions?.[entityId] || {};
    result = { ...result, ...faction, found: !!faction.playerRelation };
    break;
  }
  default:
    result.found = false;
  }

  result.narrativeContext = {
    queryType,
    entityId,
    found: result.found,
    summary: JSON.stringify(result).substring(0, 500),
  };

  return result;
}

module.exports = { worldQueryTool };

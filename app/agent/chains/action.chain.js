/**
 * Action Chain — agent/chains/action.chain.js
 *
 * Main command router: parses command → executes tool → returns result + narration context.
 */

const { attackTool } = require('../tools/attack.tool');
const { spellTool } = require('../tools/spell.tool');
const { skillCheckTool } = require('../tools/skill_check.tool');
const { restTool } = require('../tools/rest.tool');
const { worldQueryTool } = require('../tools/world_query.tool');

/**
 * Parse a command string into structured action
 * Commands:
 *   /atk [target]
 *   /spell [name] [target]
 *   /check [skill]
 *   /rest [short|long]
 *   /ask [question]
 *   /move [location]
 *   /inv
 *   /roll [dice]
 *   /event
 *   /npc [id] react
 */
function parseCommand(commandStr, context = {}) {
  const trimmed = commandStr.trim();

  if (!trimmed.startsWith('/')) {
    return { type: 'chat', text: trimmed };
  }

  const parts = trimmed.slice(1).split(/\s+/);
  const cmd = parts[0].toLowerCase();

  switch (cmd) {
  case 'atk':
  case 'attack':
    return {
      type: 'attack',
      target: parts.slice(1).join('_'),
      targetName: parts.slice(1).join(' '),
    };

  case 'spell':
  case 'cast':
    return {
      type: 'spell',
      spellName: parts.slice(1, -1).join(' ') || parts[1],
      target: parts.length > 2 ? parts.slice(2).join('_') : null,
    };

  case 'check':
    return {
      type: 'skill_check',
      skill: parts.slice(1).join('_').toLowerCase(),
    };

  case 'rest':
    return {
      type: 'rest',
      restType: parts[1] === 'long' ? 'long' : 'short',
    };

  case 'ask':
    return {
      type: 'ask',
      question: parts.slice(1).join(' '),
    };

  case 'move':
    return {
      type: 'move',
      location: parts.slice(1).join('_'),
    };

  case 'inv':
  case 'inventory':
    return { type: 'inventory' };

  case 'roll':
    return {
      type: 'roll',
      dice: parts.slice(1).join(''),
      targetDM: parts[parts.length - 1] === 'atk' ? parts.slice(1, -1).join('_') : null,
    };

  case 'event':
    return { type: 'event' };

  case 'npc':
    return {
      type: 'npc_react',
      npcId: parts[1],
    };

  case 'pause':
    return { type: 'pause' };

  case 'restart':
    return { type: 'restart' };

  case 'override':
    return {
      type: 'override',
      text: parts.slice(1).join(' '),
    };

  default:
    return { type: 'unknown', raw: trimmed };
  }
}

/**
 * Execute a parsed command
 * @param {Object} parsed - Parsed command from parseCommand()
 * @param {Object} context - { session, player, enemies, players, worldState }
 * @returns {Object} { success, result, narrativeContext, error? }
 */
async function executeAction(parsed, context = {}) {
  const { session, player, enemies = {}, players = {} } = context;

  try {
    switch (parsed.type) {
    case 'attack': {
      const targetEnemy = Object.values(enemies).find(e =>
        e.id === parsed.target || e.name?.toLowerCase() === parsed.targetName?.toLowerCase()
      );
      if (!targetEnemy) return { success: false, error: `Target "${parsed.targetName}" not found` };

      const action = (player.actions || [])[0] || { name: 'Unarmed Strike', type: 'melee', damage: '1d4', damageType: 'bludgeoning' };
      const result = await attackTool({ attacker: player, defender: targetEnemy, action, attackType: action.type });
      return { success: true, result, narrativeContext: result.narrativeContext };
    }

    case 'spell': {
      const targetEnemy = parsed.target ? Object.values(enemies).find(e => e.id === parsed.target) : null;
      const result = await spellTool({ caster: player, spellName: parsed.spellName, target: targetEnemy });
      return { success: true, result, narrativeContext: result.narrativeContext };
    }

    case 'skill_check': {
      const result = await skillCheckTool({ character: player, skill: parsed.skill, dc: 15 });
      return { success: true, result, narrativeContext: result.narrativeContext };
    }

    case 'rest': {
      const result = await restTool({ character: player, restType: parsed.restType, hitDice: player.level || 1 });
      return { success: true, result, narrativeContext: result.narrativeContext };
    }

    case 'ask': {
      return {
        success: true,
        type: 'ask',
        question: parsed.question,
        narrativeContext: { type: 'question', question: parsed.question },
      };
    }

    case 'move': {
      return {
        success: true,
        type: 'move',
        location: parsed.location,
        narrativeContext: { type: 'movement', location: parsed.location },
      };
    }

    case 'roll': {
      const { rollDice } = require('../../engine/utils/dice');
      const diceResult = rollDice(parsed.dice || 'd20');
      return {
        success: true,
        type: 'roll',
        diceResult,
        narrativeContext: { type: 'dice_roll', ...diceResult },
      };
    }

    case 'inventory': {
      return {
        success: true,
        type: 'inventory',
        inventory: player.inventory || [],
        gold: player.gold || 0,
        narrativeContext: { type: 'inventory', items: (player.inventory || []).map(i => i.name) },
      };
    }

    case 'event': {
      return { success: true, type: 'event', narrativeContext: { type: 'random_event' } };
    }

    case 'npc_react': {
      return { success: true, type: 'npc_react', npcId: parsed.npcId, narrativeContext: { type: 'npc_reaction', npcId: parsed.npcId } };
    }

    case 'pause': {
      return { success: true, type: 'pause', narrativeContext: { type: 'pause' } };
    }

    case 'restart': {
      return { success: true, type: 'restart', narrativeContext: { type: 'restart' } };
    }

    case 'override': {
      return { success: true, type: 'override', text: parsed.text, narrativeContext: { type: 'override', text: parsed.text } };
    }

    case 'chat': {
      return { success: true, type: 'chat', text: parsed.text, narrativeContext: { type: 'chat', text: parsed.text } };
    }

    default:
      return { success: false, error: `Unknown command type: ${parsed.type}` };
    }
  } catch (err) {
    return { success: false, error: err.message };
  }
}

module.exports = { parseCommand, executeAction };

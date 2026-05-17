/**
 * Attack Tool — agent/tools/attack.tool.js
 *
 * LangChain tool for resolving attacks (melee/ranged/spell).
 */

const { resolveMeleeAttack, resolveSpellAttack, resolveSavingThrow } = require('../../engine/combat/attack');
const { applyDamage } = require('../../engine/combat/defense');
const { getConditionAdvantage } = require('../../engine/combat/conditions');

/**
 * Execute an attack action
 * @param {Object} params
 * @param {Object} params.attacker - The attacking entity
 * @param {Object} params.defender - The defending entity
 * @param {Object} params.action - The action/weapon to use
 * @param {'melee'|'ranged'|'spell'} params.attackType
 * @returns {Object} Attack result with narrative
 */
async function attackTool(params) {
  const { attacker, defender, action, attackType = 'melee' } = params;

  const advantageMode = getConditionAdvantage(
    attacker.conditions || [],
    defender.conditions || []
  );

  let result;
  if (attackType === 'spell') {
    result = resolveSpellAttack(attacker, defender, action);
  } else {
    result = resolveMeleeAttack(attacker, defender, action, advantageMode);
  }

  // Apply damage to defender
  if (result.hit && result.damage > 0) {
    applyDamage(defender, result.damage, result.damageType);
  }

  return {
    success: true,
    action: 'attack',
    attackerName: attacker.name || 'Unknown',
    defenderName: defender.name || 'Unknown',
    ...result,
    narrativeContext: {
      attacker: attacker.name,
      defender: defender.name,
      hit: result.hit,
      critical: result.critical,
      damage: result.damage,
      damageType: result.damageType,
      actionName: action.name,
    },
  };
}

module.exports = { attackTool };

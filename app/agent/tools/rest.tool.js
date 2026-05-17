/**
 * Rest Tool — agent/tools/rest.tool.js
 */

const { applyHeal } = require('../../engine/combat/defense');
const { removeCondition } = require('../../engine/combat/conditions');
const { rollDice } = require('../../engine/utils/dice');
const { abilityModifier } = require('../../engine/utils/modifiers');

/**
 * Perform a short or long rest
 * @param {Object} params
 * @param {Object} params.character
 * @param {'short'|'long'} params.restType
 * @param {number} params.hitDice - Hit dice available (for short rest)
 * @returns {Object} Rest result
 */
async function restTool(params) {
  const { character, restType = 'short', hitDice = 1 } = params;

  const result = {
    success: true,
    action: 'rest',
    restType,
    characterName: character.name || 'Unknown',
  };

  if (restType === 'short') {
    // Short rest: roll hit dice
    const conMod = abilityModifier(character.stats.con || 10);
    const hdSize = character.class === 'Fighter' || character.class === 'Paladin' || character.class === 'Ranger' ? 10
      : character.class === 'Cleric' || character.class === 'Druid' || character.class === 'Monk' ? 8 : 6;

    let totalHealed = 0;
    for (let i = 0; i < Math.min(hitDice, character.level || 1); i++) {
      const roll = rollDice(`1d${hdSize}`);
      totalHealed += roll.total + conMod;
    }

    const { healed } = applyHeal(character, totalHealed);
    result.healed = healed;
    result.hitDiceUsed = Math.min(hitDice, character.level || 1);

  } else if (restType === 'long') {
    // Long rest: full HP, remove conditions, recover resources
    const { healed } = applyHeal(character, character.stats.hp.max);

    // Remove most conditions
    const removableConditions = ['poisoned', 'frightened', 'charmed', 'stunned', 'paralyzed', 'blinded', 'deafened'];
    for (const cond of removableConditions) {
      removeCondition(character, cond);
    }

    result.healed = healed;
    result.fullRestore = true;
  }

  result.narrativeContext = {
    character: character.name,
    restType,
    healed: result.healed,
    currentHP: character.stats.hp.current,
  };

  return result;
}

module.exports = { restTool };

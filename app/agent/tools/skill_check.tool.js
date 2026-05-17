/**
 * Skill Check Tool — agent/tools/skill_check.tool.js
 */

const { rollD20 } = require('../../engine/utils/dice');
const { abilityModifier, proficiencyBonus } = require('../../engine/utils/modifiers');
const { hasCondition } = require('../../engine/combat/conditions');

const SKILL_ABILITIES = {
  acrobatics: 'dex',
  animal_handling: 'wis',
  arcana: 'int',
  athletics: 'str',
  deception: 'cha',
  history: 'int',
  insight: 'wis',
  intimidation: 'cha',
  investigation: 'int',
  medicine: 'wis',
  nature: 'int',
  perception: 'wis',
  performance: 'cha',
  persuasion: 'cha',
  religion: 'int',
  sleight_of_hand: 'dex',
  stealth: 'dex',
  survival: 'wis',
};

/**
 * Perform a skill check
 * @param {Object} params
 * @param {Object} params.character
 * @param {string} params.skill - Skill name
 * @param {number} params.dc - Difficulty Class (default 15)
 * @param {boolean} params.proficient - Character is proficient
 * @returns {Object} Skill check result
 */
async function skillCheckTool(params) {
  const { character, skill, dc = 15, proficient = false } = params;

  const ability = SKILL_ABILITIES[skill] || 'int';
  const abilityMod = abilityModifier(character.stats[ability] || 10);
  const profBonus = proficient ? proficiencyBonus(character.level || 1) : 0;

  // Check for condition-based disadvantage
  const isPoisoned = hasCondition(character, 'poisoned');
  const isFrightened = hasCondition(character, 'frightened');
  const mode = (isPoisoned || isFrightened) ? 'disadvantage' : 'normal';

  const { total, rolls } = rollD20(abilityMod + profBonus, mode);
  const success = total >= dc;

  return {
    success: true,
    action: 'skill_check',
    skill,
    dc,
    roll: total,
    rolls,
    modifier: abilityMod + profBonus,
    ability,
    proficient,
    success,
    characterName: character.name || 'Unknown',
    narrativeContext: {
      character: character.name,
      skill,
      roll: total,
      dc,
      success,
      criticalSuccess: rolls[rolls.length - 1] === 20,
      criticalFailure: rolls[rolls.length - 1] === 1,
    },
  };
}

module.exports = { skillCheckTool, SKILL_ABILITIES };

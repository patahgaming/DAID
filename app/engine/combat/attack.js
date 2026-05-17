/**
 * Combat: Attack Resolution — engine/combat/attack.js
 *
 * Flow: roll d20 + attack bonus → compare vs target AC → roll damage → apply
 */

const { rollD20, rollDice, isCritical } = require('../utils/dice');
const { abilityModifier, proficiencyBonus } = require('../utils/modifiers');
const { applyCondition } = require('./conditions');

/**
 * Resolve a melee attack
 * @param {Object} attacker - { stats, level, actions, conditions }
 * @param {Object} defender - { stats, conditions }
 * @param {Object} action - { id, name, type, attackBonus, damage, damageType }
 * @param {'normal'|'advantage'|'disadvantage'} advantageMode
 * @returns {Object} attack result
 */
function resolveMeleeAttack(attacker, defender, action, advantageMode = 'normal') {
  // Determine relevant ability (STR for melee, DEX for finesse/ranged)
  const isFinesse = action.type === 'finesse';
  const isRanged = action.type === 'ranged';
  const abilityKey = isRanged || isFinesse ? 'dex' : 'str';

  const abilityMod = abilityModifier(attacker.stats[abilityKey] || 10);
  const profBonus = proficiencyBonus(attacker.level || 1);

  // Override advantage based on conditions
  let effectiveMode = advantageMode;
  if (attacker.conditions?.includes('blinded')) effectiveMode = 'disadvantage';
  if (defender.conditions?.includes('unconscious') && action.type === 'melee') effectiveMode = 'advantage';
  if (defender.conditions?.includes('prone') && action.type === 'ranged') effectiveMode = 'disadvantage';
  if (defender.conditions?.includes('prone') && action.type === 'melee') effectiveMode = 'advantage';

  const attackBonus = action.attackBonus || (abilityMod + profBonus);
  const { total: attackRoll, rolls } = rollD20(attackBonus, effectiveMode);
  const targetAC = defender.stats.ac || 10;

  const natRoll = rolls[rolls.length - 1]; // the actual d20 (before modifier)
  const crit = isCritical(natRoll);

  const hit = crit === 'hit' || attackRoll >= targetAC;

  let damage = 0;
  let damageRolls = [];
  if (hit) {
    const damageRoll = rollDice(action.damage || '1d4');
    damageRolls = damageRoll.rolls;
    damage = damageRoll.total;

    // Add ability modifier to damage (melee/ranged)
    if (action.type !== 'spell') {
      damage += abilityMod;
    }

    // Critical hit doubles dice (not modifiers)
    if (crit === 'hit') {
      const critRoll = rollDice(action.damage || '1d4');
      damage += critRoll.total - (abilityMod); // double dice only
      damageRolls = [...damageRolls, ...critRoll.rolls];
    }
  }

  return {
    hit,
    critical: crit,
    attackRoll,
    natRoll,
    rolls,
    targetAC,
    damage: Math.max(0, Math.floor(damage)),
    damageRolls,
    damageType: action.damageType || 'bludgeoning',
    action: action.name,
  };
}

/**
 * Resolve a spell attack
 * @param {Object} caster - { stats, level, spellAbility }
 * @param {Object} defender - { stats, conditions }
 * @param {Object} spell - { name, attackBonus, damage, damageType, saveDC, saveType }
 * @returns {Object} spell attack result
 */
function resolveSpellAttack(caster, defender, spell) {
  const spellAbility = caster.spellAbility || 'int';
  const abilityMod = abilityModifier(caster.stats[spellAbility] || 10);
  const profBonus = proficiencyBonus(caster.level || 1);

  const attackBonus = spell.attackBonus || (abilityMod + profBonus);
  const { total: attackRoll, rolls } = rollD20(attackBonus);
  const targetAC = defender.stats.ac || 10;

  const natRoll = rolls[0];
  const crit = isCritical(natRoll);
  const hit = crit === 'hit' || attackRoll >= targetAC;

  let damage = 0;
  let damageRolls = [];
  if (hit) {
    const damageRoll = rollDice(spell.damage || '1d6');
    damageRolls = damageRoll.rolls;
    damage = damageRoll.total;

    if (crit === 'hit') {
      const critRoll = rollDice(spell.damage || '1d6');
      damage += critRoll.total;
      damageRolls = [...damageRolls, ...critRoll.rolls];
    }
  }

  // Check for saving throw if applicable
  let saveResult = null;
  if (spell.saveType && spell.saveDC) {
    saveResult = resolveSavingThrow(defender, spell.saveDC, spell.saveType, spell.saveEffect || 'half');
  }

  return {
    hit,
    critical: crit,
    attackRoll,
    natRoll,
    rolls,
    targetAC,
    damage: Math.max(0, Math.floor(damage)),
    damageRolls,
    damageType: spell.damageType || 'force',
    action: spell.name,
    saveResult,
  };
}

/**
 * Resolve a saving throw
 * @param {Object} target - entity making the save
 * @param {number} dc - Difficulty Class
 * @param {string} ability - Ability to save with (str, dex, con, int, wis, cha)
 * @param {'half'|'none'|'full'} effect - Effect on save
 * @returns {{ success: boolean, roll: number, dc: number }}
 */
function resolveSavingThrow(target, dc, ability = 'dex', effect = 'half') {
  const mod = abilityModifier(target.stats[ability] || 10);
  const { total: roll, rolls } = rollD20(mod);
  const success = roll >= dc;

  return { success, roll, rolls, dc, ability, effect };
}

module.exports = {
  resolveMeleeAttack,
  resolveSpellAttack,
  resolveSavingThrow,
};

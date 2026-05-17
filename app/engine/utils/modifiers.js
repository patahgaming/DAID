/**
 * Ability modifiers — engine/utils/modifiers.js
 *
 * D&D 5e: modifier = floor((score - 10) / 2)
 */

const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

/** Calculate ability modifier from score */
function abilityModifier(score) {
  return Math.floor((score - 10) / 2);
}

/** Calculate proficiency bonus from level */
function proficiencyBonus(level) {
  return Math.floor((level - 1) / 4) + 2;
}

/** Get all ability modifiers from stats object */
function getModifiers(stats) {
  const mods = {};
  for (const ab of ABILITIES) {
    mods[ab] = abilityModifier(stats[ab] || 10);
  }
  return mods;
}

/** Calculate initiative = d20 + DEX modifier */
function initiativeBonus(stats) {
  return abilityModifier(stats.dex || 10);
}

/** Calculate passive perception = 10 + WIS modifier + proficiency (if proficient) */
function passivePerception(stats, level, proficient = false) {
  const wisMod = abilityModifier(stats.wis || 10);
  const prof = proficient ? proficiencyBonus(level) : 0;
  return 10 + wisMod + prof;
}

/** Spell save DC = 8 + proficiency + spellcasting ability modifier */
function spellSaveDC(stats, level, spellAbility = 'int') {
  const mod = abilityModifier(stats[spellAbility] || 10);
  return 8 + proficiencyBonus(level) + mod;
}

/** Spell attack bonus = proficiency + spellcasting ability modifier */
function spellAttackBonus(stats, level, spellAbility = 'int') {
  const mod = abilityModifier(stats[spellAbility] || 10);
  return proficiencyBonus(level) + mod;
}

module.exports = {
  ABILITIES,
  abilityModifier,
  proficiencyBonus,
  getModifiers,
  initiativeBonus,
  passivePerception,
  spellSaveDC,
  spellAttackBonus,
};

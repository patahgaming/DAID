/**
 * Rules Validator — engine/rules/validator.js
 *
 * Validates game actions against D&D rules.
 */

const { searchRules } = require('./parser');

/**
 * Validate an action against rules
 * @param {string} action - Action type (attack, spell, skill_check, rest)
 * @param {Object} params - Action parameters
 * @returns {Promise<{ valid: boolean, reason?: string, rules?: string[] }>}
 */
async function validateAction(action, params) {
  switch (action) {
  case 'attack':
    return validateAttack(params);
  case 'spell':
    return validateSpell(params);
  case 'skill_check':
    return validateSkillCheck(params);
  case 'rest':
    return validateRest(params);
  default:
    return { valid: false, reason: `Unknown action: ${action}` };
  }
}

async function validateAttack(params) {
  const { attacker, target, weaponType } = params;

  if (!attacker || !target) {
    return { valid: false, reason: 'Attack requires attacker and target' };
  }

  // Check if attacker is incapacitated
  if (attacker.conditions?.includes('incapacitated') ||
      attacker.conditions?.includes('paralyzed') ||
      attacker.conditions?.includes('stunned') ||
      attacker.conditions?.includes('unconscious')) {
    return { valid: false, reason: 'Attacker is incapacitated' };
  }

  // Search rules for any special conditions
  const rules = await searchRules(`${weaponType || 'melee'} attack rules`);
  const rulesText = rules.map(r => r.text);

  return { valid: true, rules: rulesText };
}

async function validateSpell(params) {
  const { caster, spellName, target } = params;

  if (!caster || !spellName) {
    return { valid: false, reason: 'Spell requires caster and spell name' };
  }

  if (caster.conditions?.includes('incapacitated') ||
      caster.conditions?.includes('paralyzed') ||
      caster.conditions?.includes('stunned') ||
      caster.conditions?.includes('unconscious')) {
    return { valid: false, reason: 'Caster is incapacitated' };
  }

  const rules = await searchRules(`spell ${spellName} rules`);
  return { valid: true, rules: rules.map(r => r.text) };
}

async function validateSkillCheck(params) {
  const { character, skill } = params;

  if (!character || !skill) {
    return { valid: false, reason: 'Skill check requires character and skill name' };
  }

  return { valid: true };
}

async function validateRest(params) {
  const { character, restType } = params;

  if (!character || !restType) {
    return { valid: false, reason: 'Rest requires character and rest type (short|long)' };
  }

  if (!['short', 'long'].includes(restType)) {
    return { valid: false, reason: 'Rest type must be "short" or "long"' };
  }

  return { valid: true };
}

module.exports = {
  validateAction,
  validateAttack,
  validateSpell,
  validateSkillCheck,
  validateRest,
};

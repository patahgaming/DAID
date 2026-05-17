/**
 * Combat: Defense & Damage Application — engine/combat/defense.js
 */

const CONDITIONS = require('./conditions');

/**
 * Apply damage to an entity, accounting for resistances/immunities
 * @param {Object} entity - { stats: { hp: { current, max } }, conditions }
 * @param {number} damage - Raw damage
 * @param {string} damageType - e.g. 'slashing', 'fire', 'piercing'
 * @param {Object} options - { resistances: string[], immunities: string[], vulnerabilities: string[] }
 * @returns {{ damageTaken: number, newHP: number, entity: Object }}
 */
function applyDamage(entity, damage, damageType, options = {}) {
  const { resistances = [], immunities = [], vulnerabilities = [] } = options;

  let effectiveDamage = damage;

  if (immunities.includes(damageType)) {
    effectiveDamage = 0;
  } else if (resistances.includes(damageType)) {
    effectiveDamage = Math.floor(damage / 2);
  } else if (vulnerabilities.includes(damageType)) {
    effectiveDamage = damage * 2;
  }

  const newHP = Math.max(0, entity.stats.hp.current - effectiveDamage);
  entity.stats.hp.current = newHP;

  // Check for unconscious if player
  if (newHP <= 0 && entity.type === 'player') {
    entity.conditions = entity.conditions || [];
    if (!entity.conditions.includes('unconscious')) {
      entity.conditions.push('unconscious');
      entity.deathSaves = { successes: 0, failures: 0 };
    }
  }

  return {
    damageTaken: effectiveDamage,
    newHP,
    entity,
    isDead: newHP <= 0,
  };
}

/**
 * Calculate Armor Class from equipment and stats
 * @param {Object} stats - { dex, ac, armor, shield }
 * @returns {number} Effective AC
 */
function calculateAC(stats) {
  const dexMod = Math.floor((stats.dex - 10) / 2);
  let ac = stats.ac || (10 + dexMod);

  if (stats.armor) {
    // Simple armor AC override
    const armorAC = {
      'leather': 11 + dexMod,
      'studded_leather': 12 + dexMod,
      'chain_shirt': 13 + Math.min(dexMod, 2),
      'scale_mail': 14 + Math.min(dexMod, 2),
      'breastplate': 14 + Math.min(dexMod, 2),
      'half_plate': 15 + Math.min(dexMod, 2),
      'chain_mail': 16,
      'splint': 17,
      'plate': 18,
    };
    ac = armorAC[stats.armor] || ac;
  }

  if (stats.shield) {
    ac += 2;
  }

  return ac;
}

/**
 * Heal an entity
 * @param {Object} entity
 * @param {number} amount
 * @returns {{ healed: number, newHP: number }}
 */
function applyHeal(entity, amount) {
  const hp = entity.stats.hp;
  const healed = Math.min(amount, hp.max - hp.current);
  hp.current += healed;

  // Remove unconscious if HP > 0
  if (hp.current > 0 && entity.conditions?.includes('unconscious')) {
    entity.conditions = entity.conditions.filter(c => c !== 'unconscious');
    entity.deathSaves = undefined;
  }

  return { healed, newHP: hp.current };
}

module.exports = {
  applyDamage,
  calculateAC,
  applyHeal,
};

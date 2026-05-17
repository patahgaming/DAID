/**
 * Combat: Conditions — engine/combat/conditions.js
 *
 * D&D 5e condition effects
 */

const CONDITION_EFFECTS = {
  blinded: {
    description: 'Disadvantage on attack rolls. Attackers have advantage against you.',
    attackDisadvantage: true,
    grantsAdvantage: true, // to attackers
  },
  charmed: {
    description: 'Cannot attack the charmer. Charmer has advantage on social checks.',
  },
  deafened: {
    description: 'Cannot hear. Auto-fail perception checks relying on hearing.',
  },
  frightened: {
    description: 'Disadvantage on ability checks and attacks while source is in sight. Cannot move closer.',
    attackDisadvantage: true,
    abilityDisadvantage: true,
  },
  grappled: {
    description: 'Speed = 0. Ends if grappler is incapacitated.',
    speedZero: true,
  },
  incapacitated: {
    description: 'Cannot take actions or reactions.',
    noActions: true,
  },
  invisible: {
    description: 'Attackers have disadvantage against you. You have advantage on attacks.',
    attackAdvantage: true,
    grantsDisadvantage: true, // to attackers
  },
  paralyzed: {
    description: 'Incapacitated + auto-fail STR/DEX saves. Attacks from 5ft = critical.',
    noActions: true,
    autoFailStrDex: true,
    adjacentCritical: true,
  },
  petrified: {
    description: 'Turned to stone. Incapacitated + resistance to all damage.',
    noActions: true,
    resistanceAll: true,
  },
  poisoned: {
    description: 'Disadvantage on attack rolls and ability checks.',
    attackDisadvantage: true,
    abilityDisadvantage: true,
  },
  prone: {
    description: 'Disadvantage on attacks. Melee attacks against you = advantage. Ranged = disadvantage.',
    attackDisadvantage: true,
    grantsAdvantageMelee: true,
    grantsDisadvantageRanged: true,
  },
  restrained: {
    description: 'Speed = 0. Disadvantage on attacks + DEX saves. Attackers have advantage.',
    speedZero: true,
    attackDisadvantage: true,
    grantsAdvantage: true,
  },
  stunned: {
    description: 'Incapacitated + auto-fail STR/DEX saves. Attackers have advantage.',
    noActions: true,
    autoFailStrDex: true,
    grantsAdvantage: true,
  },
  unconscious: {
    description: 'Incapacitated + prone + auto-fail STR/DEX saves. Adjacent attacks = critical.',
    noActions: true,
    autoFailStrDex: true,
    adjacentCritical: true,
    attackDisadvantage: true,
    grantsAdvantageMelee: true,
    grantsDisadvantageRanged: true,
  },
};

/**
 * Get the effect profile for a condition
 */
function getConditionEffect(conditionName) {
  return CONDITION_EFFECTS[conditionName] || null;
}

/**
 * Apply a condition to an entity
 */
function applyCondition(entity, conditionName) {
  if (!CONDITION_EFFECTS[conditionName]) {
    throw new Error(`Unknown condition: ${conditionName}`);
  }
  entity.conditions = entity.conditions || [];
  if (!entity.conditions.includes(conditionName)) {
    entity.conditions.push(conditionName);
  }
  return entity;
}

/**
 * Remove a condition from an entity
 */
function removeCondition(entity, conditionName) {
  entity.conditions = (entity.conditions || []).filter(c => c !== conditionName);
  return entity;
}

/**
 * Check if an entity has a specific condition
 */
function hasCondition(entity, conditionName) {
  return (entity.conditions || []).includes(conditionName);
}

/**
 * Determine attack advantage/disadvantage based on conditions
 */
function getConditionAdvantage(attackerConditions, defenderConditions) {
  const attackerEffects = (attackerConditions || []).map(getConditionEffect).filter(Boolean);
  const defenderEffects = (defenderConditions || []).map(getConditionEffect).filter(Boolean);

  if (attackerEffects.some(e => e.attackAdvantage)) return 'advantage';
  if (attackerEffects.some(e => e.attackDisadvantage)) return 'disadvantage';
  if (defenderEffects.some(e => e.grantsAdvantage)) return 'advantage'; // attacker gets advantage
  if (defenderEffects.some(e => e.grantsDisadvantage)) return 'disadvantage'; // attacker gets disadvantage

  return 'normal';
}

/**
 * Resolve death saving throw
 * @param {Object} entity - Must have deathSaves: { successes, failures }
 * @param {boolean} isDamage - If this is due to taking damage while unconscious
 * @param {boolean} isCritical - If the damage was a critical hit
 * @returns {{ result: 'success'|'failure'|'stable'|'dead'|'continue', deathSaves: Object }}
 */
function resolveDeathSavingThrow(entity, isDamage = false, isCritical = false) {
  if (!entity.deathSaves) {
    entity.deathSaves = { successes: 0, failures: 0 };
  }

  if (isDamage) {
    entity.deathSaves.failures += isCritical ? 2 : 1;
  } else {
    const { total, rolls } = require('../utils/dice').rollD20();
    const natRoll = rolls[0];

    if (natRoll === 20) {
      // Natural 20 = regain 1 HP, conscious
      entity.stats.hp.current = 1;
      entity.conditions = (entity.conditions || []).filter(c => c !== 'unconscious');
      entity.deathSaves = undefined;
      return { result: 'stable', deathSaves: null };
    } else if (natRoll === 1) {
      entity.deathSaves.failures += 2;
    } else if (total >= 10) {
      entity.deathSaves.successes += 1;
    } else {
      entity.deathSaves.failures += 1;
    }
  }

  if (entity.deathSaves.failures >= 3) {
    return { result: 'dead', deathSaves: entity.deathSaves };
  }
  if (entity.deathSaves.successes >= 3) {
    entity.stats.hp.current = 1;
    entity.conditions = (entity.conditions || []).filter(c => c !== 'unconscious');
    entity.deathSaves = undefined;
    return { result: 'stable', deathSaves: null };
  }

  return { result: 'continue', deathSaves: entity.deathSaves };
}

module.exports = {
  CONDITION_EFFECTS,
  getConditionEffect,
  applyCondition,
  removeCondition,
  hasCondition,
  getConditionAdvantage,
  resolveDeathSavingThrow,
};

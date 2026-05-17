/**
 * Dice roller utility — engine/utils/dice.js
 *
 * Standard dice notation: d4, d6, d8, d10, d12, d20, d100
 * Supports modifiers: "1d6+2", "2d8-1", "d20+3", "4d6k3"
 */

/**
 * Roll a single die
 * @param {number} sides - Number of sides on the die
 * @returns {number} Result (1..sides)
 */
function rollDie(sides) {
  return Math.floor(Math.random() * sides) + 1;
}

/**
 * Parse dice notation string
 * @param {string} notation - e.g. "2d6+3", "d20-1", "4d6k3", "1d8"
 * @returns {{ count: number, sides: number, modifier: number, keepHighest?: number, keepLowest?: number }}
 */
function parseDiceNotation(notation) {
  const cleaned = notation.toLowerCase().replace(/\s/g, '');

  // Check for keep highest/lowest
  const keepMatch = cleaned.match(/^(\d+)?d(\d+)k(\d+)$/);
  if (keepMatch) {
    return {
      count: parseInt(keepMatch[1] || '1', 10),
      sides: parseInt(keepMatch[2], 10),
      modifier: 0,
      keepHighest: parseInt(keepMatch[3], 10),
    };
  }

  const klMatch = cleaned.match(/^(\d+)?d(\d+)kl(\d+)$/);
  if (klMatch) {
    return {
      count: parseInt(klMatch[1] || '1', 10),
      sides: parseInt(klMatch[2], 10),
      modifier: 0,
      keepLowest: parseInt(klMatch[3], 10),
    };
  }

  const match = cleaned.match(/^(\d+)?d(\d+)([+-]\d+)?$/);
  if (!match) {
    throw new Error(`Invalid dice notation: ${notation}`);
  }

  return {
    count: parseInt(match[1] || '1', 10),
    sides: parseInt(match[2], 10),
    modifier: parseInt(match[3] || '0', 10),
  };
}

/**
 * Roll dice from notation string
 * @param {string} notation - e.g. "2d6+3", "d20-1", "4d6k3"
 * @returns {{ total: number, rolls: number[], notation: string }}
 */
function rollDice(notation) {
  const parsed = parseDiceNotation(notation);
  const rolls = [];

  for (let i = 0; i < parsed.count; i++) {
    rolls.push(rollDie(parsed.sides));
  }

  let selected = rolls;

  if (parsed.keepHighest) {
    selected = rolls.sort((a, b) => b - a).slice(0, parsed.keepHighest);
  } else if (parsed.keepLowest) {
    selected = rolls.sort((a, b) => a - b).slice(0, parsed.keepLowest);
  }

  const total = selected.reduce((sum, r) => sum + r, 0) + parsed.modifier;

  return { total, rolls, notation };
}

/**
 * Roll with advantage/disadvantage
 * @param {number} modifier - Ability modifier
 * @param {'normal'|'advantage'|'disadvantage'} mode
 * @returns {{ total: number, rolls: number[], mode: string }}
 */
function rollD20(modifier = 0, mode = 'normal') {
  const roll1 = rollDie(20);
  const roll2 = mode !== 'normal' ? rollDie(20) : null;

  let total;
  if (mode === 'advantage') {
    total = Math.max(roll1, roll2) + modifier;
  } else if (mode === 'disadvantage') {
    total = Math.min(roll1, roll2) + modifier;
  } else {
    total = roll1 + modifier;
  }

  const rolls = roll2 !== null ? [roll1, roll2] : [roll1];
  return { total, rolls, mode, modifier };
}

/**
 * Check if a roll is a critical hit (natural 20) or critical miss (natural 1)
 */
function isCritical(roll) {
  return roll === 20 ? 'hit' : roll === 1 ? 'miss' : null;
}

module.exports = {
  rollDie,
  rollDice,
  rollD20,
  parseDiceNotation,
  isCritical,
};

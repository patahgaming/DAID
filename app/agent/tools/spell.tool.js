/**
 * Spell Tool — agent/tools/spell.tool.js
 */

const { resolveSpellAttack, resolveSavingThrow } = require('../../engine/combat/attack');
const { applyDamage, applyHeal } = require('../../engine/combat/defense');
const { applyCondition, removeCondition } = require('../../engine/combat/conditions');

/**
 * Cast a spell
 * @param {Object} params
 * @param {Object} params.caster
 * @param {string} params.spellName
 * @param {Object} params.target - optional
 * @param {Object} params.spellData - spell details from SRD or custom
 * @returns {Object} Spell result
 */
async function spellTool(params) {
  const { caster, spellName, target, spellData = {} } = params;

  const result = {
    success: true,
    action: 'spell',
    spellName,
    casterName: caster.name || 'Unknown',
  };

  // Handle different spell types
  if (spellData.damage && target) {
    // Damage spell
    const attackResult = resolveSpellAttack(caster, target, {
      name: spellName,
      damage: spellData.damage,
      damageType: spellData.damageType || 'force',
      saveDC: spellData.saveDC,
      saveType: spellData.saveType,
    });

    if (attackResult.hit && attackResult.damage > 0) {
      applyDamage(target, attackResult.damage, attackResult.damageType);
    }

    result.attackResult = attackResult;
    result.narrativeContext = {
      spellName,
      caster: caster.name,
      target: target.name,
      hit: attackResult.hit,
      damage: attackResult.damage,
      damageType: attackResult.damageType,
    };

  } else if (spellData.heal && target) {
    // Healing spell
    const healRoll = require('../../engine/utils/dice').rollDice(spellData.heal);
    const { healed } = applyHeal(target, healRoll.total);
    result.healResult = { healed, amount: healRoll.total };
    result.narrativeContext = {
      spellName,
      caster: caster.name,
      target: target.name,
      healed,
    };

  } else if (spellData.condition && target) {
    // Condition spell
    if (spellData.removeCondition) {
      removeCondition(target, spellData.condition);
    } else {
      applyCondition(target, spellData.condition);
    }
    result.conditionResult = {
      condition: spellData.condition,
      applied: !spellData.removeCondition,
      target: target.name,
    };
    result.narrativeContext = {
      spellName,
      caster: caster.name,
      target: target.name,
      condition: spellData.condition,
      removed: !!spellData.removeCondition,
    };

  } else {
    // Utility spell
    result.narrativeContext = {
      spellName,
      caster: caster.name,
      target: target?.name || 'self',
      utility: true,
    };
  }

  return result;
}

module.exports = { spellTool };

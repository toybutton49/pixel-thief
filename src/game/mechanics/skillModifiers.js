import { SKILL_TREE } from '../data/gameData.js';

/**
 * Single source of truth for resolving unlocked Computer Skill Tree nodes into gameplay modifiers.
 */
function computeSkillModifiers(unlockedSkillIds) {
  const mods = {
    footstepNoiseMult: 1,
    enemyNoticeDistMult: 1,
    timingZoneBonus: 0,
    moveSpeedMult: 1,
    slowTimeUnlocked: false,
    canBuyGun: false,
    startingExtraMags: 0,
    maxHpBonus: 0,
    empDurationBonus: 0,
    plateGraceBonus: 0,
    fenceValueMult: 1,
  };
  const set = new Set(unlockedSkillIds || []);
  for (const node of SKILL_TREE) {
    if (!set.has(node.id)) continue;
    switch (node.effectKey) {
      case 'footstep_noise_mult':
        mods.footstepNoiseMult *= node.effectValue;
        break;
      case 'enemy_notice_dist_mult':
        mods.enemyNoticeDistMult *= node.effectValue;
        break;
      case 'timing_zone_bonus':
        mods.timingZoneBonus += node.effectValue;
        break;
      case 'move_speed_mult':
        mods.moveSpeedMult *= node.effectValue;
        break;
      case 'slow_time_unlock':
        mods.slowTimeUnlocked = true;
        break;
      case 'unlock_gun_purchase':
        mods.canBuyGun = true;
        break;
      case 'starting_extra_mags':
        mods.startingExtraMags += Math.round(node.effectValue);
        break;
      case 'max_hp_bonus':
        mods.maxHpBonus += node.effectValue;
        break;
      case 'emp_duration_bonus':
        mods.empDurationBonus += node.effectValue;
        break;
      case 'plate_grace_bonus':
        mods.plateGraceBonus += node.effectValue;
        break;
      case 'fence_value_mult':
        mods.fenceValueMult *= node.effectValue;
        break;
      default:
        break;
    }
  }
  return mods;
}

export const evaluateSkillModifiers = computeSkillModifiers;

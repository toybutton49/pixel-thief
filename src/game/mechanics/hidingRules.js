import { GAME_CONFIG } from '../data/gameConfig.js';
import { getAssetRule } from '../data/assetRules.js';
import { isPointInVisionCone } from './stealthRules.js';

/**
 * Single source of truth for mission hiding mechanics:
 * - Multiple hiding spot types (Wardrobe, Under Desk, Draped Curtain Alcove)
 * - Explicit Enter / Exit interaction labels
 * - Compromised cover check if an officer directly witnesses the player slipping inside
 */
export function isHidingSpotKind(kind) {
  return getAssetRule(kind).canHide;
}

function getHidingSpotName(kind) {
  return getAssetRule(kind).hideName || 'Cover';
}

export function getHidingSpotPrompt(kind, isInside) {
  const rule = getAssetRule(kind);
  return isInside
    ? rule.exitPrompt || `Step Out of ${getHidingSpotName(kind)}`
    : rule.enterPrompt || `Hide in ${getHidingSpotName(kind)}`;
}

export function findWitnessToHidingEntry(enemies, playerPos, tiles, inBlackout, enemyNoticeDistMult = 1) {
  const blackoutMult = inBlackout ? GAME_CONFIG.stealth.blackoutVisionMult : 1.0;
  for (const enemy of enemies) {
    if (enemy.isDown || enemy.stunTimer > 0 || enemy.archetype === 'clerk') {
      continue;
    }
    const seesEntry = isPointInVisionCone(
      { x: enemy.x, y: enemy.y },
      enemy.facing,
      enemy.visionRange * blackoutMult * enemyNoticeDistMult,
      enemy.visionHalfAngle,
      playerPos,
      tiles
    );
    if (seesEntry) {
      return enemy;
    }
  }
  return null;
}

import { GAME_CONFIG } from '../data/gameConfig.js';
import { isPointInVisionCone } from './stealthRules.js';

/**
 * Single source of truth for mission hiding mechanics:
 * - Multiple hiding spot types (Wardrobe, Under Desk, Draped Curtain Alcove)
 * - Explicit Enter / Exit interaction labels
 * - Compromised cover check if an officer directly witnesses the player slipping inside
 */
export function isHidingSpotKind(kind) {
  return kind === 'hiding_cabinet' || kind === 'hiding_desk' || kind === 'hiding_curtain';
}

function getHidingSpotName(kind) {
  if (kind === 'hiding_desk') return 'Desk';
  if (kind === 'hiding_curtain') return 'Curtain Alcove';
  return 'Wardrobe';
}

export function getHidingSpotPrompt(kind, isInside) {
  const name = getHidingSpotName(kind);
  if (isInside) {
    return `Step Out of ${name}`;
  }
  if (kind === 'hiding_desk') return 'Duck Under Desk';
  if (kind === 'hiding_curtain') return 'Slip Behind Curtain';
  return 'Hide in Wardrobe';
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

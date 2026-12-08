import { GAME_CONFIG } from './gameConfig.js';

/**
 * Single source of truth for Robintown Difficulty Tiers.
 * Reads all numeric balance curves directly from GAME_CONFIG.difficultyTiers.
 */

export const DIFFICULTY_TIER_ORDER = ['tier_1', 'tier_2', 'tier_3', 'tier_4'];

export function defaultTierForDistrict(district) {
  if (district === 'citadel') return 'tier_3';
  if (district === 'financial') return 'tier_2';
  return 'tier_1';
}

export function resolveDifficultyTier(tierId, district = 'suburbs', fallbackSec = 1) {
  if (tierId && GAME_CONFIG.difficultyTiers[tierId]) {
    return GAME_CONFIG.difficultyTiers[tierId];
  }
  if (fallbackSec >= 4) return GAME_CONFIG.difficultyTiers.tier_4;
  if (fallbackSec === 3) return GAME_CONFIG.difficultyTiers.tier_3;
  if (fallbackSec === 2) return GAME_CONFIG.difficultyTiers.tier_2;
  const fallbackId = defaultTierForDistrict(district);
  return GAME_CONFIG.difficultyTiers[fallbackId] || GAME_CONFIG.difficultyTiers.tier_1;
}

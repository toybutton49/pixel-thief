import { GAME_CONFIG } from '../data/gameConfig.js';

/**
 * Single source of truth for extraction payout and anti-grief XP economy.
 * - Defeat grants 0 cash and 0 XP (prevents fail XP farming).
 * - Completing the same mission seed again applies a 0.25x XP multiplier.
 * - Per-mission XP is capped to preserve smooth roguelite pacing.
 */
export const MAX_MISSION_XP = GAME_CONFIG.economy.maxMissionXp;

export function calculateExtractionPayout(params) {
  const eco = GAME_CONFIG.economy;
  if (params.outcome === 'defeat') {
    return {
      grossCash: 0,
      netCash: 0,
      xpEarned: 0,
    };
  }

  const fenceMult = params.madmanFenceMult ?? params.ghostFenceMult ?? 1.0;
  const primary = params.primaryComplete ? params.primaryPayout : 0;
  const side = params.sideComplete ? params.sideBonusPayout : 0;
  const objectiveLoot = primary + side;
  const auxiliaryLoot = Math.max(0, params.carriedLoot - objectiveLoot);
  const fencedLoot = Math.round(
    auxiliaryLoot * params.mods.fenceValueMult * fenceMult
  );
  const missionScore = params.missionMadmanScore ?? params.missionGhostScore ?? 0;
  const stealthBonus =
    missionScore >= eco.ghostBonusThreshold && params.primaryComplete ? eco.ghostBonusCash : 0;
  const grossCash = primary + side + fencedLoot + params.looseCashPicked + stealthBonus;
  const extractionCut = Math.round((grossCash - params.looseCashPicked) * eco.extractionCutRate);
  const netCash = Math.max(0, grossCash - extractionCut);

  let rawXp = 0;
  if (params.primaryComplete) {
    rawXp += eco.xpPrimaryObjective;
  } else if (params.carriedLoot > 0 || params.safesCracked > 0) {
    rawXp += eco.xpPartialLootFallback;
  }

  if (params.sideComplete) {
    rawXp += eco.xpSideObjective;
  }
  rawXp += Math.min(eco.xpSafesCap, params.safesCracked * eco.xpPerSafeCracked);
  rawXp += Math.min(eco.xpSecurityCap, params.securityDevicesDisabled * eco.xpPerSecurityDisabled);

  if (params.primaryComplete) {
    if (missionScore >= GAME_CONFIG.madman.ghostMin) {
      rawXp += eco.xpTierHigh;
    } else if (missionScore >= GAME_CONFIG.madman.shadowMin) {
      rawXp += eco.xpTierMid;
    } else {
      rawXp += eco.xpTierLow;
    }
  }

  const repeatMult = params.isRepeatSeed ? eco.repeatSeedXpMult : 1.0;
  const xpEarned = Math.min(eco.maxMissionXp, Math.round(rawXp * repeatMult));

  return {
    grossCash,
    netCash,
    xpEarned,
  };
}

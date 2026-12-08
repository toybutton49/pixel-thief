import { GAME_CONFIG } from '../data/gameConfig.js';

/**
 * Single source of truth for the Madman Standing System (100 = Ghost, 0 = Madman).
 * Drives real-time cop aggro, starting Heat, patrol speed, fence payouts, and roguelite defeat penalties.
 */

export function evaluateMadmanProfile(score) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const cfg = GAME_CONFIG.madman;
  if (clamped >= cfg.ghostMin) {
    return {
      tier: 'ghost',
      label: 'Ghost',
      summary: 'Buff: -32% cop aggro build, -18% detect speed, +14% lock timing, +12% fence cash.',
      detectSpeedMult: 0.82,
      aggroRateMult: 0.68,
      startingAggro: 0,
      timingZoneBonus: 0.14,
      fencePayoutMult: 1.12,
      damageMult: 1.0,
      startingHeat: 0,
      enemySpeedMult: 0.96,
    };
  }
  if (clamped >= cfg.shadowMin) {
    return {
      tier: 'shadow',
      label: 'Shadow',
      summary: 'Buff: -14% cop aggro build, -8% detect speed, +5% fence cash.',
      detectSpeedMult: 0.92,
      aggroRateMult: 0.86,
      startingAggro: 0,
      timingZoneBonus: 0.05,
      fencePayoutMult: 1.05,
      damageMult: 1.0,
      startingHeat: 0,
      enemySpeedMult: 1.0,
    };
  }
  if (clamped >= cfg.recklessMin) {
    return {
      tier: 'balanced',
      label: 'Balanced',
      summary: 'Balanced: standard detection, patrols, timing, starting Heat, and fence prices.',
      detectSpeedMult: 1,
      aggroRateMult: 1,
      startingAggro: 0,
      timingZoneBonus: 0,
      fencePayoutMult: 1.0,
      damageMult: 1,
      startingHeat: 0,
      enemySpeedMult: 1,
    };
  }
  return {
    tier: 'madman',
    label: 'Madman',
    summary: 'Penalty: +50% cop aggro (primed), +18 starting Heat, +12% patrol speed, -8% fence cash, +16% melee/gun dmg.',
    detectSpeedMult: 1.22,
    aggroRateMult: 1.5,
    startingAggro: 0.25,
    timingZoneBonus: -0.06,
    fencePayoutMult: 0.92,
    damageMult: 1.16,
    startingHeat: 18,
    enemySpeedMult: 1.12,
  };
}

/**
 * Calculates per-mission Madman standing score (0..100).
 * Clean stealth, CCTV wipes, and alarm sabotage keep you near 90-100 (Ghost).
 * Alarms, firefights, witnesses, and spilled blood pull you toward 0 (Madman).
 */
export function calculateMissionMadmanScore(telemetry) {
  let score = 100;
  score -= Math.min(36, telemetry.alarmsTriggered * 12);
  score -= Math.min(36, telemetry.combatAlerts * 12);
  score -= Math.min(16, telemetry.suspiciousAlerts * 4);
  score -= Math.min(24, telemetry.witnessReports * 12);
  score -= Math.min(28, telemetry.loudShotsFired * 7);
  score -= Math.min(20, telemetry.bloodSpilled * 5);
  score -= Math.min(20, telemetry.enemiesNeutralized * 5);

  if (telemetry.cctvErased) {
    score += 14;
  }
  if (telemetry.alarmsSabotaged) {
    score += 6;
  }
  score += Math.min(8, telemetry.sideActivitiesDone * 2);

  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * Averages a completed mission's Madman score with the overall profile score.
 */
export function averageMadmanScore(prevOverall, _prevMissionCount, missionScore) {
  const clampedPrev = Math.max(0, Math.min(100, prevOverall));
  const clampedMission = Math.max(0, Math.min(100, missionScore));
  return Math.round((clampedPrev + clampedMission) / 2);
}

/**
 * Roguelite defeat penalty (no permadeath):
 * Getting busted or killed pulls your profile sharply toward Madman (0) and forfeits all mission gains.
 */
export function applyDefeatMadmanPenalty(prevOverall, missionScore) {
  const cfg = GAME_CONFIG.madman;
  const clampedPrev = Math.max(0, Math.min(100, prevOverall));
  const harshMissionScore = Math.min(cfg.defeatScoreCap, Math.max(0, missionScore - cfg.defeatScorePenalty));
  const averaged = Math.round((clampedPrev + harshMissionScore) / 2);
  return Math.max(0, Math.min(averaged, clampedPrev - cfg.defeatMinDrop));
}

import { GAME_CONFIG } from '../data/gameConfig.js';

/**
 * Single source of truth for Cop/Guard Aggro Slider progression,
 * heat-gated cop running speeds, and per-mission Notoriety tiers.
 */

export function stepCopAggroSlider(params) {
  const {
    currentAggro,
    archetype,
    seesPlayer,
    playerGunDrawn,
    playerArmedAndLoud,
    playerSprinting,
    distPx,
    dt,
  } = params;
  const profileMods = params.madmanMods ?? params.ghostMods;

  if (archetype === 'clerk') {
    return 0;
  }

  if (seesPlayer) {
    const baseRate = archetype === 'enforcer' ? 0.44 : archetype === 'guard' ? 0.36 : 0.32;
    const proximityMult = distPx < 68 ? 1.28 : distPx > 140 ? 0.78 : 1.0;
    const weaponMult = playerArmedAndLoud ? 1.45 : playerGunDrawn ? 1.24 : 0.95;
    const behaviorMult = weaponMult * (playerSprinting ? 1.15 : 1.0);
    const rate = baseRate * proximityMult * behaviorMult * profileMods.aggroRateMult;
    const floor = Math.max(currentAggro, profileMods.startingAggro);
    return Math.min(1, floor + rate * dt);
  }

  const coolRate =
    profileMods.tier === 'ghost' ? 0.34 : profileMods.tier === 'shadow' ? 0.28 : 0.22;
  return Math.max(0, currentAggro - coolRate * dt);
}

/**
 * Cops and guards CANNOT run at low/medium Heat (Tiers 0 and 1).
 * Running unlocks at Tier 2 (50%+ Heat) and escalates at Tier 3 (75%+ Heat).
 */
export function canCopsRunAtHeatTier(notorietyTier) {
  return notorietyTier >= 2;
}

export function calculateEnemyMoveSpeed(params) {
  const { baseSpeed, archetype, alertState, notorietyTier } = params;
  const profileSpeedMult = params.madmanEnemySpeedMult ?? params.ghostEnemySpeedMult ?? 1.0;

  if (archetype === 'clerk') {
    return alertState === 'reporting' ? baseSpeed * 1.28 : baseSpeed;
  }

  const chasing = alertState === 'combat' || alertState === 'alerted';

  if (!canCopsRunAtHeatTier(notorietyTier)) {
    const walkMult = notorietyTier === 1 ? 1.04 : 1.0;
    const alertStep = chasing ? 1.04 : 1.0;
    return baseSpeed * walkMult * alertStep * Math.min(1.04, profileSpeedMult);
  }

  if (notorietyTier === 2) {
    const mult = chasing ? 1.24 : 1.08;
    return baseSpeed * mult * profileSpeedMult;
  }

  const mult = chasing ? 1.44 : 1.16;
  return baseSpeed * mult * profileSpeedMult;
}

export function evaluateNotorietyTier(score) {
  if (score >= 75) {
    return {
      tier: 3,
      label: 'Tactical Response',
      patrolSpeedMult: 1.16,
      copsCanRun: true,
      lockdownShutters: true,
      reinforcementsCount: 2,
    };
  }
  if (score >= 50) {
    return {
      tier: 2,
      label: 'Lockdown Alert',
      patrolSpeedMult: 1.08,
      copsCanRun: true,
      lockdownShutters: true,
      reinforcementsCount: 1,
    };
  }
  if (score >= 25) {
    return {
      tier: 1,
      label: 'Heightened Sweep',
      patrolSpeedMult: 1.04,
      copsCanRun: false,
      lockdownShutters: false,
      reinforcementsCount: 0,
    };
  }
  return {
    tier: 0,
    label: 'Clean Sweep',
    patrolSpeedMult: 1.0,
    copsCanRun: false,
    lockdownShutters: false,
    reinforcementsCount: 0,
  };
}

export const ARREST_DURATION_SEC = GAME_CONFIG.combat.arrestDurationSec;

/**
 * Cops/security attempt a 3-second touch arrest FIRST.
 * Lethal violence is ONLY authorized if the player tries to stab (knife), shoot (pistol), or breach first.
 * Unarmed punching triggers an arrest attempt, never lethal gunfire.
 */
export function doesActionAuthorizeLethalForce(actionKind) {
  return actionKind === 'pistol' || actionKind === 'knife' || actionKind === 'breach';
}

export function stepArrestProgress(currentSec, isTouchedByOfficer, dt) {
  if (isTouchedByOfficer) {
    return Math.min(ARREST_DURATION_SEC, currentSec + dt);
  }
  return Math.max(0, currentSec - dt * 1.4);
}

export function isSecurityArchetype(archetype) {
  return archetype === 'cop' || archetype === 'guard' || archetype === 'enforcer';
}

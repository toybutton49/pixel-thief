import { GAME_CONFIG } from '../data/gameConfig.js';
import {
  calculateMissionMadmanScore,
  calculateNoiseRadiusPx,
  canHearNoise,
  evaluateNotorietyTier,
  getNoiseWaveColor,
} from '../mechanics/rules.js';
import {
  findNearbyInteractable,
  flushPlayerFromCover,
} from './simPlayer.js';
import { resolvePrimaryInteraction } from './interactionResolver.js';

/**
 * Shared subsystem hook bridge, noise propagation, and VFX particle/ripple updates.
 */

export function createEmptyTelemetry() {
  return {
    alarmsTriggered: 0,
    combatAlerts: 0,
    suspiciousAlerts: 0,
    witnessReports: 0,
    loudShotsFired: 0,
    bloodSpilled: 0,
    enemiesNeutralized: 0,
    cctvErased: false,
    alarmsSabotaged: false,
    safesCracked: 0,
    securityDevicesDisabled: 0,
    sideActivitiesDone: 0,
  };
}

export function createSubsystemHooks(engine) {
  return {
    getMap: () => engine.map,
    getCurrentFloor: () => engine.getCurrentFloor(),
    getFloorIndex: () => engine.floorIndex,
    getMode: () => engine.mode,
    getCinematicState: () => engine.cinematic,
    getElapsedTime: () => engine.elapsedTime,
    getPlayer: () => engine.player,
    getSkillMods: () => engine.skillMods,
    getMadmanMods: () => engine.madmanMods,
    getNotorietyTier: () => evaluateNotorietyTier(engine.notoriety).tier,
    getNotoriety: () => engine.notoriety,
    getDetectionSeverity: () =>
      Math.max(engine.notoriety, 100 - calculateMissionMadmanScore(engine.telemetry)),
    hasPlayerBeenSpotted: () =>
      engine.telemetry.suspiciousAlerts > 0 ||
      engine.telemetry.combatAlerts > 0 ||
      engine.telemetry.witnessReports > 0 ||
      engine.telemetry.alarmsTriggered > 0,
    getDebugFlags: () => engine.debugFlags,
    getIntelOwned: () => engine.intelOwned,
    getSettings: () => engine.settings,
    getInputScheme: () => engine.inputScheme,
    getPrimaryInteraction: () => resolvePrimaryInteraction(engine),
    isPrimaryVaultRevealed: () => engine.isPrimaryVaultRevealed(),
    getOverviewMapOpen: () => engine.overviewMapOpen,
    getTelemetry: () => engine.telemetry,
    getDecoys: () => engine.decoys,
    getSmokes: () => engine.smokes,
    getProjectiles: () => engine.projectiles,
    getRipples: () => engine.ripples,
    getParticles: () => engine.particles,
    getFloatTexts: () => engine.floatTexts,
    isSuppressorAttached: () => engine.isSuppressorAttached(),
    isLethalAuthorized: () => Boolean(engine.lethalAuthorized),
    findNearbyInteractable: () =>
      findNearbyInteractable(
        engine.getCurrentFloor(),
        engine.player,
        GAME_CONFIG.navigation.interactionRadiusPx
      ),
    flushPlayerFromCover: (name) => flushPlayerFromCover(engine, name),
    recordUniqueAlert: (id, kind) => engine.recordUniqueAlert(id, kind),
    addFloatText: (x, y, text, color) => engine.addFloatText(x, y, text, color),
    setBanner: (text, sec) => engine.setBanner(text, sec),
    addNotoriety: (delta, reason) => engine.addNotoriety(delta, reason),
    emitNoise: (x, y, source, colorOverride) => engine.emitNoise(x, y, source, colorOverride),
    triggerAlarm: (reason, x, y) => engine.triggerAlarm(reason, x, y),
    spawnParticles: (x, y, count, color, speed, size) =>
      engine.spawnParticles(x, y, count, color, speed, size),
    damagePlayer: (dmg, source) => engine.damagePlayer(dmg, source),
    arrestPlayer: (officerName) => engine.completeMission('defeat', 'arrested', officerName),
    getEnemyAttackDamage: (enemy) =>
      enemy.archetype === 'cop'
        ? GAME_CONFIG.combat.enemyCopDamage
        : enemy.archetype === 'enforcer'
          ? GAME_CONFIG.combat.enemyEnforcerDamage
          : GAME_CONFIG.combat.enemyGuardDamage,
  };
}

export function emitNoiseEvent(engine, x, y, source, colorOverride) {
  const floor = engine.getCurrentFloor();
  if (!floor) return;
  const radiusPx = calculateNoiseRadiusPx(source, engine.skillMods);
  const color = colorOverride || getNoiseWaveColor(source);
  const existingForSource = engine.ripples.filter((r) => r.source === source);
  if (existingForSource.length >= GAME_CONFIG.performance.maxRipplesPerSource) {
    const oldest = existingForSource[0];
    const oldestIndex = engine.ripples.indexOf(oldest);
    if (oldestIndex >= 0) engine.ripples.splice(oldestIndex, 1);
  }
  engine.ripples.push({ x, y, radius: 4, maxRadius: radiusPx, alpha: 1, color, source });
  if (engine.ripples.length > GAME_CONFIG.performance.maxRipples) {
    engine.ripples.splice(0, engine.ripples.length - GAME_CONFIG.performance.maxRipples);
  }

  for (const enemy of floor.enemies) {
    if (enemy.isDown || enemy.stunTimer > 0) continue;
    if (canHearNoise({ x: enemy.x, y: enemy.y }, { x, y }, radiusPx, floor.tiles)) {
      if (enemy.alertState === 'unaware') {
        enemy.alertState = 'suspicious';
        engine.recordUniqueAlert(enemy.id, 'suspicious');
      }
      enemy.investigateTarget = { x, y };
      enemy.investigateTimer = Math.max(enemy.investigateTimer, 6.5);
    }
  }
}

export function spawnBurstParticles(particles, x, y, count, color, speed, size) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (0.3 + Math.random() * 0.7) * speed;
    particles.push({
      active: true,
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      color,
      size,
      ttl: 0.45 + Math.random() * 0.3,
      maxTtl: 0.75,
    });
  }
  if (particles.length > GAME_CONFIG.performance.maxParticles) {
    particles.splice(0, particles.length - GAME_CONFIG.performance.maxParticles);
  }
}

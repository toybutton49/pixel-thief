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
  findNearbyStair,
} from './simPlayer.js';
import { findNearbyMovableBody } from './bodyInteractions.js';
import { findNearbyPickup } from './pickupInteractions.js';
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
        engine.settings.interactionAssist === false ? 42 : 54
      ),
    findNearbyPickup: () =>
      findNearbyPickup(
        engine.getCurrentFloor(),
        engine.player,
        engine.settings.interactionAssist === false ? 42 : 54
      ),
    findNearbyBody: () =>
      findNearbyMovableBody(
        engine.getCurrentFloor(),
        engine.player,
        engine.settings.interactionAssist === false ? 42 : 54
      ),
    findNearbyStair: () =>
      findNearbyStair(
        engine.getCurrentFloor(),
        engine.player,
        engine.settings.interactionAssist === false ? 42 : 54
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

export function updateVfxLists(engine, dt) {
  for (let i = engine.ripples.length - 1; i >= 0; i--) {
    const r = engine.ripples[i];
    r.radius += Math.max(95, r.maxRadius * 1.8) * dt;
    r.alpha = Math.max(0, 1 - r.radius / Math.max(24, r.maxRadius));
    if (r.radius >= r.maxRadius) engine.ripples.splice(i, 1);
  }

  for (let i = engine.particles.length - 1; i >= 0; i--) {
    const pt = engine.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.ttl -= dt;
    if (pt.ttl <= 0) engine.particles.splice(i, 1);
  }

  for (let i = engine.floatTexts.length - 1; i >= 0; i--) {
    const f = engine.floatTexts[i];
    f.y -= 18 * dt;
    f.ttl -= dt;
    if (f.ttl <= 0) engine.floatTexts.splice(i, 1);
  }
  if (engine.floatTexts.length > GAME_CONFIG.performance.maxFloatTexts) {
    engine.floatTexts.splice(
      0,
      engine.floatTexts.length - GAME_CONFIG.performance.maxFloatTexts
    );
  }
}

export function clampCameraToMap(engine, tileSize) {
  const floor = engine.getCurrentFloor();
  if (!floor || !floor.width || !floor.height) return;
  const worldW = floor.width * tileSize;
  const worldH = floor.height * tileSize;
  const halfViewW = engine.viewWidth / (2 * engine.zoom);
  const halfViewH = engine.viewHeight / (2 * engine.zoom);

  if (worldW <= halfViewW * 2) {
    engine.camX = worldW / 2;
  } else {
    engine.camX = Math.max(halfViewW, Math.min(worldW - halfViewW, engine.camX));
  }

  if (worldH <= halfViewH * 2) {
    engine.camY = worldH / 2;
  } else {
    engine.camY = Math.max(halfViewH, Math.min(worldH - halfViewH, engine.camY));
  }
}

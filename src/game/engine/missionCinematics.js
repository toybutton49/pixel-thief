import { TILE_SIZE } from '../data/gameData.js';
import { soundEngine } from './audio.js';
import { clampCameraToMap, updateVfxLists } from './simHelpers.js';

/**
 * Pure & engine-bridged mission Intro (van arrival) and Outro (van getaway) cinematics,
 * plus button-triggered Exfil proximity detection.
 */

const INTRO_DURATION_SEC = 2.0;
const OUTRO_DURATION_SEC = 1.85;

export function createIntroCinematic(targetVanX, targetVanY) {
  return {
    phase: 'intro',
    timer: 0,
    duration: INTRO_DURATION_SEC,
    vanX: targetVanX - 240,
    vanY: targetVanY,
    targetVanX,
    targetVanY,
    headlightAlpha: 0.9,
    braking: false,
    engineBounce: 0,
    playerInsideVan: true,
    exhaustTimer: 0,
  };
}

export function createOutroCinematic(targetVanX, targetVanY) {
  return {
    phase: 'outro',
    timer: 0,
    duration: OUTRO_DURATION_SEC,
    vanX: targetVanX,
    vanY: targetVanY,
    targetVanX,
    targetVanY,
    headlightAlpha: 1.0,
    braking: false,
    engineBounce: 0,
    playerInsideVan: true,
    exhaustTimer: 0,
  };
}

export function stepCinematicMath(cin, dt) {
  if (!cin || cin.phase === 'none') {
    return { finished: true, steppedOut: false, emitExhaust: false };
  }
  cin.timer += dt;
  cin.exhaustTimer -= dt;
  let emitExhaust = false;
  let steppedOut = false;

  if (cin.phase === 'intro') {
    const driveSpan = 1.48;
    const t = Math.min(1, cin.timer / driveSpan);
    const ease = 1 - Math.pow(1 - t, 3);
    cin.vanX = cin.targetVanX - 240 + 240 * ease;
    cin.braking = t > 0.65 && t < 0.98;
    cin.engineBounce = t < 0.96 ? Math.sin(cin.timer * 42) * 1.1 : 0;
    cin.headlightAlpha = 0.88 - t * 0.5;
    if (t < 0.92 && cin.exhaustTimer <= 0) {
      cin.exhaustTimer = 0.11;
      emitExhaust = true;
    }
    if (cin.timer >= 1.56 && cin.playerInsideVan) {
      cin.playerInsideVan = false;
      steppedOut = true;
    }
    if (cin.timer >= cin.duration) {
      cin.vanX = cin.targetVanX;
      cin.engineBounce = 0;
      cin.braking = false;
      cin.playerInsideVan = false;
      cin.phase = 'none';
      return { finished: true, steppedOut, emitExhaust };
    }
    return { finished: false, steppedOut, emitExhaust };
  }

  if (cin.phase === 'outro') {
    const t = Math.min(1, cin.timer / cin.duration);
    const ease = t * t * t;
    cin.vanX = cin.targetVanX + 480 * ease;
    cin.braking = false;
    cin.engineBounce = Math.sin(cin.timer * 48) * 1.25;
    cin.headlightAlpha = 1.0;
    if (cin.exhaustTimer <= 0) {
      cin.exhaustTimer = 0.08;
      emitExhaust = true;
    }
    if (cin.timer >= cin.duration) {
      cin.phase = 'none';
      return { finished: true, steppedOut: false, emitExhaust };
    }
    return { finished: false, steppedOut: false, emitExhaust };
  }

  return { finished: true, steppedOut: false, emitExhaust: false };
}

export function isPlayerAtExtractionVan(engine) {
  if (!engine || !engine.map || engine.floorIndex !== 0) return false;
  const floor = engine.getCurrentFloor();
  const p = engine.player;
  if (!floor || !p || p.isHiddenInCabinet) return false;
  const tx = Math.floor(p.x / TILE_SIZE);
  const ty = Math.floor(p.y / TILE_SIZE);
  if (floor.tiles[ty]?.[tx] === 'extraction') return true;
  const ex = engine.map.extractionZone && engine.map.extractionZone[0];
  if (!ex) return false;
  const vx = ex.tx * TILE_SIZE + 32;
  const vy = ex.ty * TILE_SIZE + 28;
  return Math.hypot(p.x - vx, p.y - vy) <= 58;
}

export function updateEngineCinematic(engine, dt) {
  const cin = engine.cinematic;
  if (!cin || cin.phase === 'none') return;
  const phase = cin.phase;
  const { finished, steppedOut, emitExhaust } = stepCinematicMath(cin, dt);

  if (emitExhaust) {
    engine.spawnParticles(cin.vanX + 4, cin.vanY + 26, 3, '#CBD5E1', 35, 3);
  }
  if (steppedOut) {
    soundEngine.playDoor(true);
    engine.spawnParticles(engine.player.x, engine.player.y + 8, 6, '#E2E8F0', 40, 2.5);
  }

  updateVfxLists(engine, dt);
  const focusX = phase === 'outro' ? cin.vanX + 36 : Math.max(engine.player.x, cin.vanX + 48);
  const focusY = phase === 'outro' ? cin.vanY + 12 : engine.player.y - 18;
  engine.camX += (focusX - engine.camX) * Math.min(1, dt * 7);
  engine.camY += (focusY - engine.camY) * Math.min(1, dt * 7);
  clampCameraToMap(engine, TILE_SIZE);

  if (finished) {
    if (phase === 'intro') {
      engine.mode = 'playing';
      engine.setBanner(`${engine.map.archetypeLabel} - Explore for 4 Vault Keys`, 3.6);
      engine.pushHud();
    } else if (phase === 'outro') {
      engine.completeMission('victory');
    }
  }
}

export function skipEngineIntro(engine) {
  if (!engine || engine.mode !== 'intro' || !engine.cinematic) return;
  engine.cinematic.vanX = engine.cinematic.targetVanX;
  engine.cinematic.engineBounce = 0;
  engine.cinematic.braking = false;
  engine.cinematic.playerInsideVan = false;
  engine.cinematic.phase = 'none';
  engine.mode = 'playing';
  engine.setBanner(`${engine.map.archetypeLabel} - Explore for 4 Vault Keys`, 3.6);
  engine.pushHud();
}

export function beginEngineOutroExfil(engine) {
  if (!engine || engine.mode !== 'playing' || !engine.map) return;
  const ex = engine.map.extractionZone && engine.map.extractionZone[0];
  const vx = ex ? ex.tx * TILE_SIZE : engine.player.x - 32;
  const vy = ex ? ex.ty * TILE_SIZE + 8 : engine.player.y - 16;
  engine.cinematic = createOutroCinematic(vx, vy);
  engine.mode = 'outro';
  engine.activeTiming = null;
  engine.activeTimingTarget = null;
  soundEngine.playDoor(false);
  soundEngine.playVanEngine('depart');
  engine.setBanner('GETAWAY VAN DEPARTING - EXFIL SUCCESSFUL!', 2.2);
  engine.pushHud();
}

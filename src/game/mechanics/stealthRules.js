import { GAME_CONFIG } from '../data/gameConfig.js';
import { isTileOpaque } from '../world/astar.js';

/**
 * Single source of truth for line-of-sight wall clipping, vision cone raycasting,
 * and unified acoustic propagation (visible sound waves with distinct notice radii).
 */

export function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function castVisionRay(tiles, origin, angleRad, maxDistPx) {
  const tileSize = GAME_CONFIG.tileSize;
  const height = tiles.length;
  const width = tiles[0]?.length ?? 0;
  const stepPx = GAME_CONFIG.stealth.rayStepPx;
  const dx = Math.cos(angleRad);
  const dy = Math.sin(angleRad);

  let lastX = origin.x;
  let lastY = origin.y;
  for (let d = stepPx; d <= maxDistPx; d += stepPx) {
    const px = origin.x + dx * d;
    const py = origin.y + dy * d;
    const tx = Math.floor(px / tileSize);
    const ty = Math.floor(py / tileSize);
    if (tx < 0 || ty < 0 || tx >= width || ty >= height) {
      return { x: lastX, y: lastY };
    }
    if (isTileOpaque(tiles[ty][tx])) {
      return { x: px, y: py };
    }
    lastX = px;
    lastY = py;
  }

  return {
    x: origin.x + dx * maxDistPx,
    y: origin.y + dy * maxDistPx,
  };
}

export function hasLineOfSight(tiles, from, to) {
  const tileSize = GAME_CONFIG.tileSize;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) return true;

  const height = tiles.length;
  const width = tiles[0]?.length ?? 0;
  const stepPx = GAME_CONFIG.stealth.rayStepPx;
  const steps = Math.max(2, Math.ceil(dist / stepPx));

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = from.x + dx * t;
    const py = from.y + dy * t;
    const tx = Math.floor(px / tileSize);
    const ty = Math.floor(py / tileSize);
    if (tx < 0 || ty < 0 || tx >= width || ty >= height) return false;
    if (isTileOpaque(tiles[ty][tx])) {
      return false;
    }
  }
  return true;
}

export function isPointInVisionCone(observer, facingAngle, rangePx, halfAngleRad, target, tiles) {
  const dx = target.x - observer.x;
  const dy = target.y - observer.y;
  const dist = Math.hypot(dx, dy);
  if (dist > rangePx) return false;

  if (!hasLineOfSight(tiles, observer, target)) {
    return false;
  }

  if (dist < GAME_CONFIG.stealth.closeDetectDistPx) return true;

  const angleToTarget = Math.atan2(dy, dx);
  const diff = Math.abs(normalizeAngle(angleToTarget - facingAngle));
  return diff <= halfAngleRad;
}

export function calculateNoiseRadiusPx(source, mods) {
  const baseTiles = GAME_CONFIG.stealth.noiseTiles;
  let tilesRadius = baseTiles[source] ?? baseTiles.walk;
  if (source === 'sneak' || source === 'walk' || source === 'sprint' || source === 'creak') {
    tilesRadius *= mods.footstepNoiseMult;
  }
  return Math.round(tilesRadius * GAME_CONFIG.tileSize);
}

export function getNoiseWaveColor(source) {
  return GAME_CONFIG.stealth.noiseColors[source] ?? GAME_CONFIG.stealth.noiseColors.default;
}

function countWallsBetween(tiles, a, b) {
  const tileSize = GAME_CONFIG.tileSize;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return 0;

  const height = tiles.length;
  const width = tiles[0]?.length ?? 0;
  const steps = Math.ceil(dist / GAME_CONFIG.stealth.wallStepPx);
  let wallHits = 0;
  let prevKey = '';

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const tx = Math.floor((a.x + dx * t) / tileSize);
    const ty = Math.floor((a.y + dy * t) / tileSize);
    const k = `${tx},${ty}`;
    if (k === prevKey) continue;
    prevKey = k;
    if (tx >= 0 && ty >= 0 && tx < width && ty < height && isTileOpaque(tiles[ty][tx])) {
      wallHits++;
    }
  }
  return wallHits;
}

export function canHearNoise(listener, noiseOrigin, noiseRadiusPx, tiles) {
  const dist = Math.hypot(listener.x - noiseOrigin.x, listener.y - noiseOrigin.y);
  if (dist > noiseRadiusPx) return false;
  if (!tiles) return true;

  const walls = countWallsBetween(tiles, noiseOrigin, listener);
  const muffledRadius =
    noiseRadiusPx *
    Math.max(GAME_CONFIG.stealth.wallMuffleMin, Math.pow(GAME_CONFIG.stealth.wallMufflePerWall, walls));
  return dist <= muffledRadius;
}

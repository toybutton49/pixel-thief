import { GAME_CONFIG } from '../data/gameConfig.js';
import { TILE_SIZE } from '../data/gameData.js';
import { hasLineOfSight } from '../mechanics/rules.js';

function tileKey(tx, ty) {
  return `${tx},${ty}`;
}

export function updateFogOfWar(engine, force = false) {
  const floor = engine.getCurrentFloor();
  const player = engine.player;
  if (!floor || !player) return;
  if (!floor.exploredTiles) floor.exploredTiles = {};
  if (!floor.visibleTiles) floor.visibleTiles = {};
  if (!force && engine.fogUpdateTimer > 0) return;

  const centerTx = Math.floor(player.x / TILE_SIZE);
  const centerTy = Math.floor(player.y / TILE_SIZE);
  const radius = GAME_CONFIG.rendering.fogRevealRadiusTiles;
  const visibleTiles = {};
  for (let ty = Math.floor(centerTy - radius); ty <= Math.ceil(centerTy + radius); ty++) {
    for (let tx = Math.floor(centerTx - radius); tx <= Math.ceil(centerTx + radius); tx++) {
      if (ty < 0 || ty >= floor.height || tx < 0 || tx >= floor.width) continue;
      const target = {
        x: tx * TILE_SIZE + TILE_SIZE / 2,
        y: ty * TILE_SIZE + TILE_SIZE / 2,
      };
      if (Math.hypot(tx - centerTx, ty - centerTy) > radius) continue;
      if (!hasLineOfSight(floor.tiles, player, target)) continue;
      const key = tileKey(tx, ty);
      visibleTiles[key] = true;
      floor.exploredTiles[key] = true;
    }
  }
  floor.visibleTiles = visibleTiles;
  engine.fogUpdateTimer = GAME_CONFIG.rendering.fogUpdateIntervalSec;
}

export function isTileExplored(floor, tx, ty) {
  return Boolean(floor.exploredTiles?.[tileKey(tx, ty)]);
}

export function isTileCurrentlyVisible(floor, tx, ty) {
  return Boolean(floor.visibleTiles?.[tileKey(tx, ty)]);
}

export function drawWorldFog(ctx, floor) {
  if (!floor.exploredTiles) return;
  for (let ty = 0; ty < floor.height; ty++) {
    for (let tx = 0; tx < floor.width; tx++) {
      if (isTileCurrentlyVisible(floor, tx, ty)) continue;
      ctx.fillStyle = `rgba(2, 6, 14, ${
        isTileExplored(floor, tx, ty)
          ? GAME_CONFIG.rendering.fogExploredAlpha
          : GAME_CONFIG.rendering.fogUnexploredAlpha
      })`;
      ctx.fillRect(
        tx * TILE_SIZE,
        ty * TILE_SIZE,
        TILE_SIZE,
        TILE_SIZE
      );
    }
  }
}

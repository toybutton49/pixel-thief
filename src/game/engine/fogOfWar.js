import { GAME_CONFIG } from '../data/gameConfig.js';
import { TILE_SIZE } from '../data/gameData.js';
import { hasLineOfSight } from '../mechanics/rules.js';

const fogMasks = new WeakMap();

function tileKey(tx, ty) {
  return `${tx},${ty}`;
}

export function resetMissionFog(map) {
  for (const floor of map?.floors || []) {
    floor.exploredTiles = {};
  }
}

export function updateFogOfWar(engine, force = false) {
  const floor = engine.getCurrentFloor();
  const player = engine.player;
  if (!floor || !player) return;
  if (!floor.exploredTiles) floor.exploredTiles = {};
  if (!force && engine.fogUpdateTimer > 0) return;

  const centerTx = Math.floor(player.x / TILE_SIZE);
  const centerTy = Math.floor(player.y / TILE_SIZE);
  const radius = GAME_CONFIG.rendering.fogRevealRadiusTiles;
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
      floor.exploredTiles[key] = true;
    }
  }
  engine.fogUpdateTimer = GAME_CONFIG.rendering.fogUpdateIntervalSec;
}

export function isTileExplored(floor, tx, ty) {
  return Boolean(floor.exploredTiles?.[tileKey(tx, ty)]);
}

export function drawWorldFog(ctx, floor) {
  if (!floor.exploredTiles) return;
  let mask = fogMasks.get(floor);
  if (!mask) {
    mask = document.createElement('canvas');
    mask.width = floor.width * TILE_SIZE;
    mask.height = floor.height * TILE_SIZE;
    fogMasks.set(floor, mask);
  }
  const fog = mask.getContext('2d');
  fog.clearRect(0, 0, mask.width, mask.height);
  fog.globalCompositeOperation = 'source-over';
  fog.globalAlpha = GAME_CONFIG.rendering.fogUnexploredAlpha;
  fog.fillStyle = '#02060e';
  fog.fillRect(0, 0, mask.width, mask.height);

  for (let ty = 0; ty < floor.height; ty++) {
    for (let tx = 0; tx < floor.width; tx++) {
        if (!isTileExplored(floor, tx, ty)) continue;
      fog.globalCompositeOperation = 'destination-out';
        fog.globalAlpha = 1;
      fog.fillStyle = '#000000';
      fog.fillRect(
        tx * TILE_SIZE,
        ty * TILE_SIZE,
        TILE_SIZE,
        TILE_SIZE
      );
    }
  }
  fog.globalAlpha = 1;
  fog.globalCompositeOperation = 'source-over';
  ctx.drawImage(mask, 0, 0);
}

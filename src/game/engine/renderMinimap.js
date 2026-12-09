import { TILE_SIZE } from '../data/gameData.js';
import { isWallTile } from '../data/tileMaterials.js';
import { isTileExplored } from './fogOfWar.js';

const minimapCache = new WeakMap();

export function drawMinimap(ctx, hooks, viewWidth, viewHeight) {
  const floor = hooks.getCurrentFloor();
  const player = hooks.getPlayer();
  const intelOwned = hooks.getIntelOwned();
  const debug = hooks.getDebugFlags();
  const scale = 4.5;
  const mw = Math.round(floor.width * scale);
  const mh = Math.round(floor.height * scale);
  const ox = viewWidth - mw - 18;
  const oy = viewHeight - mh - 18;
  let base = minimapCache.get(floor);
  if (!base) {
    base = document.createElement('canvas');
    base.width = mw + 12;
    base.height = mh + 12;
    const bctx = base.getContext('2d');
    bctx.fillStyle = '#110B08';
    bctx.fillRect(0, 0, mw + 12, mh + 12);
    bctx.fillStyle = '#B67E2E';
    bctx.fillRect(2, 2, mw + 8, mh + 8);
    bctx.fillStyle = '#241914';
    bctx.fillRect(4, 4, mw + 4, mh + 4);
    for (let y = 0; y < floor.height; y++) {
      for (let x = 0; x < floor.width; x++) {
        const tile = floor.tiles[y][x];
        if (tile === 'void') bctx.fillStyle = '#14261E';
        else if (tile === 'wall_brick') bctx.fillStyle = '#633824';
        else if (isWallTile(tile)) bctx.fillStyle = '#475569';
        else if (tile === 'stairs_up' || tile === 'stairs_down') bctx.fillStyle = '#34D399';
        else if (tile === 'door_locked') bctx.fillStyle = '#A78BFA';
        else if (tile === 'door_closed' || tile === 'door_open') bctx.fillStyle = '#2DD4BF';
        else if (tile === 'shadow_cover') bctx.fillStyle = '#56493E';
        else if (tile === 'floor_wood') bctx.fillStyle = '#9A6241';
        else if (tile === 'floor_tile') bctx.fillStyle = '#B9C5CF';
        else if (tile === 'floor_carpet') bctx.fillStyle = '#6D2846';
        else bctx.fillStyle = '#7A5E48';
        bctx.fillRect(6 + x * scale, 6 + y * scale, scale - 0.5, scale - 0.5);
      }
    }
    minimapCache.set(floor, base);
  }
  ctx.drawImage(base, ox - 6, oy - 6);
  for (let ty = 0; ty < floor.height; ty++) {
    for (let tx = 0; tx < floor.width; tx++) {
      if (isTileExplored(floor, tx, ty)) continue;
      ctx.fillStyle = '#02060e';
      ctx.fillRect(ox + tx * scale, oy + ty * scale, scale + 0.5, scale + 0.5);
    }
  }
  for (let ty = 0; ty < floor.height; ty++) {
    for (let tx = 0; tx < floor.width; tx++) {
      if (!isTileExplored(floor, tx, ty)) continue;
      const tile = floor.tiles[ty][tx];
      if (tile === 'door_locked') ctx.fillStyle = '#A78BFA';
      else if (tile === 'door_closed') ctx.fillStyle = '#2DD4BF';
      else if (tile === 'door_open') ctx.fillStyle = '#5EEAD4';
      else continue;
      ctx.fillRect(ox + tx * scale, oy + ty * scale, scale, scale);
    }
  }
  for (const enemy of floor.enemies) {
    if (!isTileExplored(
      floor,
      Math.floor(enemy.x / TILE_SIZE),
      Math.floor(enemy.y / TILE_SIZE)
    )) continue;
    if (
      enemy.isDown ||
      (!intelOwned.has('patrols') &&
        !debug.enabled &&
        enemy.alertState !== 'combat' &&
        enemy.alertState !== 'reporting')
    ) continue;
    ctx.fillStyle = enemy.alertState === 'combat' ? '#EF4444' : '#F97316';
    ctx.fillRect(
      ox + (enemy.x / TILE_SIZE) * scale - 1.5,
      oy + (enemy.y / TILE_SIZE) * scale - 1.5,
      3.5,
      3.5
    );
  }
  ctx.fillStyle = '#34D399';
  ctx.fillRect(
    ox + (player.x / TILE_SIZE) * scale - 2,
    oy + (player.y / TILE_SIZE) * scale - 2,
    4.5,
    4.5
  );
  ctx.font = 'bold 8px "Silkscreen", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#A78BFA';
  ctx.fillText(floor.code, ox + 2, oy - 7);
}

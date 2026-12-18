import { TILE_SIZE, XBOX_BUTTON_LABELS } from '../data/gameData.js';
import { isWallTile } from '../data/tileMaterials.js';

export function drawMissionOverview(ctx, hooks, viewWidth, viewHeight) {
  if (!hooks.getOverviewMapOpen?.()) return;
  const floor = hooks.getCurrentFloor();
  const player = hooks.getPlayer();
  if (!floor) return;
  const scale = 7;
  const mapWidth = floor.width * scale;
  const mapHeight = floor.height * scale;
  const x = Math.round((viewWidth - mapWidth) / 2);
  const y = Math.round((viewHeight - mapHeight) / 2);
  const settings = hooks.getSettings();
  const mapControl =
    hooks.getInputScheme() === 'gamepad'
      ? XBOX_BUTTON_LABELS[settings.gamepadBindings?.map ?? 8]
      : (settings.keyBindings?.map || 'KeyN').replace('Key', '');

  ctx.fillStyle = 'rgba(5, 10, 20, 0.9)';
  ctx.fillRect(x - 20, y - 34, mapWidth + 40, mapHeight + 58);
  ctx.strokeStyle = '#A78BFA';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 20, y - 34, mapWidth + 40, mapHeight + 58);
  ctx.font = 'bold 11px "Silkscreen", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#C4B5FD';
  ctx.fillText(`${floor.code} MISSION MAP`, x - 9, y - 16);

  for (let ty = 0; ty < floor.height; ty++) {
    for (let tx = 0; tx < floor.width; tx++) {
      const tile = floor.tiles[ty][tx];
      if (tile === 'void') ctx.fillStyle = '#0B1220';
      else if (tile === 'wall_brick') ctx.fillStyle = '#5B3322';
      else if (isWallTile(tile)) ctx.fillStyle = '#475569';
      else if (tile === 'door_locked') ctx.fillStyle = '#A78BFA';
      else if (tile === 'door_closed' || tile === 'door_open') ctx.fillStyle = '#2DD4BF';
      else if (tile === 'stairs_up' || tile === 'stairs_down') ctx.fillStyle = '#38BDF8';
      else if (tile === 'shadow_cover') ctx.fillStyle = '#1E3A5F';
      else if (tile === 'floor_wood') ctx.fillStyle = '#8B5A3C';
      else if (tile === 'floor_tile') ctx.fillStyle = '#94A3B8';
      else if (tile === 'floor_carpet') ctx.fillStyle = '#6D2846';
      else ctx.fillStyle = '#475569';
      ctx.fillRect(x + tx * scale, y + ty * scale, scale - 1, scale - 1);
    }
  }

  for (const item of floor.interactables) {
    if (item.completed || (!item.isPrimary && !item.isSideObjective)) continue;
    if (item.isPrimary && !hooks.isPrimaryVaultRevealed?.()) continue;
    ctx.fillStyle = item.isPrimary ? '#FBBF24' : '#38BDF8';
    ctx.fillRect(
      x + item.tx * scale + 1,
      y + item.ty * scale + 1,
      scale - 2,
      scale - 2
    );
  }

  ctx.fillStyle = '#2DD4BF';
  ctx.beginPath();
  ctx.arc(
    x + (player.x / TILE_SIZE) * scale,
    y + (player.y / TILE_SIZE) * scale,
    4,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.font = 'bold 9px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(
    `${mapControl} TO CLOSE / MOVEMENT PAUSED`,
    x + mapWidth / 2,
    y + mapHeight + 17
  );
}

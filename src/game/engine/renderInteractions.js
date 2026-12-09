import { GAME_CONFIG } from '../data/gameConfig.js';
import { TILE_SIZE, XBOX_BUTTON_LABELS } from '../data/gameData.js';
import { isTileOpaque } from '../world/astar.js';

function clearApproach(floor, player, target) {
  const targetTx = Math.floor(target.x / TILE_SIZE);
  const targetTy = Math.floor(target.y / TILE_SIZE);
  const distance = Math.hypot(target.x - player.x, target.y - player.y);
  const steps = Math.max(2, Math.ceil(distance / 4));
  for (let index = 1; index < steps; index++) {
    const ratio = index / steps;
    const tx = Math.floor((player.x + (target.x - player.x) * ratio) / TILE_SIZE);
    const ty = Math.floor((player.y + (target.y - player.y) * ratio) / TILE_SIZE);
    if (tx === targetTx && ty === targetTy) continue;
    if (isTileOpaque(floor.tiles[ty]?.[tx])) return false;
  }
  return true;
}

export function drawInteractionMarkers(ctx, floor, hooks, elapsed) {
  const player = hooks.getPlayer();
  if (player.isHiddenInCabinet) return;
  const settings = hooks.getSettings();
  const maximum = GAME_CONFIG.navigation.interactionRadiusPx;
  const primary = hooks.getPrimaryInteraction();
  const candidates = [];
  if (primary) {
    candidates.push({
      ...primary,
      distance: primary.distance || 0,
      primaryPrompt: true,
    });
  }

  const attackKey =
    hooks.getInputScheme() === 'gamepad'
      ? XBOX_BUTTON_LABELS[settings.gamepadBindings?.attack ?? 2]
      : (settings.keyBindings?.attack || 'KeyF').replace('Key', '');
  for (const prop of floor.props) {
    if (!prop.breakable || prop.broken) continue;
    const target = {
      x: prop.tx * TILE_SIZE + 16,
      y: prop.ty * TILE_SIZE + 16,
      label: `[${attackKey}] BREAK`,
    };
    const distance = Math.hypot(target.x - player.x, target.y - player.y);
    if (distance <= maximum && clearApproach(floor, player, target)) {
      candidates.push({ ...target, distance });
    }
  }

  candidates.sort((left, right) => left.distance - right.distance);
  const target = candidates[0];
  if (!target) return;
  const pulse = 0.65 + Math.sin(elapsed * 5) * 0.2;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = `rgba(94, 234, 212, ${pulse})`;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(target.x - 18, target.y - 18, 36, 36);
  if (target.primaryPrompt) {
    ctx.fillStyle = '#5EEAD4';
    ctx.fillRect(target.x - 3, target.y - 24, 6, 6);
    ctx.restore();
    return;
  }
  const width = Math.max(48, target.label.length * 6.2);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.98)';
  ctx.fillRect(target.x - width / 2 - 2, target.y - 38, width + 4, 17);
  ctx.strokeStyle = '#5EEAD4';
  ctx.lineWidth = 1;
  ctx.strokeRect(target.x - width / 2 - 2, target.y - 38, width + 4, 17);
  ctx.font = 'bold 9px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5EEAD4';
  ctx.fillText(target.label, target.x, target.y - 26);
  ctx.restore();
}

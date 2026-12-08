import { TILE_SIZE } from '../data/gameData.js';
import { hasLineOfSight } from '../mechanics/rules.js';

const MAX_DISTANCE = 46;

function visibleTarget(floor, player, target) {
  const distance = Math.hypot(target.x - player.x, target.y - player.y);
  return distance <= MAX_DISTANCE && hasLineOfSight(floor.tiles, player, target);
}

export function drawInteractionMarkers(ctx, floor, hooks, elapsed) {
  const player = hooks.getPlayer();
  const candidates = [];
  const interactable = hooks.findNearbyInteractable();
  if (interactable) {
    const target = {
      x: interactable.tx * TILE_SIZE + 16,
      y: interactable.ty * TILE_SIZE + 16,
      label: interactable.kind.startsWith('hiding_') ? 'COVER' : 'USE',
      kind: 'interactable',
    };
    if (visibleTarget(floor, player, target)) candidates.push(target);
  }

  const ptx = Math.floor(player.x / TILE_SIZE);
  const pty = Math.floor(player.y / TILE_SIZE);
  for (let ty = pty - 1; ty <= pty + 1; ty++) {
    for (let tx = ptx - 1; tx <= ptx + 1; tx++) {
      const tile = floor.tiles[ty]?.[tx];
      if (tile !== 'door_open' && tile !== 'door_closed' && tile !== 'door_locked') continue;
      const target = {
        x: tx * TILE_SIZE + 16,
        y: ty * TILE_SIZE + 16,
        label: tile === 'door_open' ? 'CLOSE' : tile === 'door_locked' ? 'LOCKED' : 'OPEN',
        kind: 'door',
      };
      if (visibleTarget(floor, player, target)) candidates.push(target);
    }
  }

  for (const prop of floor.props) {
    if (!prop.breakable || prop.broken) continue;
    const target = {
      x: prop.tx * TILE_SIZE + 16,
      y: prop.ty * TILE_SIZE + 16,
      label: 'GLASS',
      kind: 'glass',
    };
    if (visibleTarget(floor, player, target)) candidates.push(target);
  }

  for (const enemy of floor.enemies) {
    if (!enemy.isDown || enemy.isConcealed) continue;
    const target = { x: enemy.x, y: enemy.y, label: 'BODY', kind: 'body' };
    if (visibleTarget(floor, player, target)) candidates.push(target);
  }

  for (const stair of floor.stairs) {
    const target = {
      x: stair.tx * TILE_SIZE + 16,
      y: stair.ty * TILE_SIZE + 16,
      label: 'STAIRS',
      kind: 'stairs',
    };
    if (visibleTarget(floor, player, target)) candidates.push(target);
  }

  candidates.sort(
    (a, b) =>
      Math.hypot(a.x - player.x, a.y - player.y) -
      Math.hypot(b.x - player.x, b.y - player.y)
  );
  const target = candidates[0];
  if (!target) return;
  const pulse = 0.55 + Math.sin(elapsed * 6) * 0.25;
  ctx.save();
  ctx.strokeStyle = `rgba(45, 212, 191, ${pulse})`;
  ctx.lineWidth = 1.7;
  ctx.strokeRect(target.x - 18, target.y - 18, 36, 36);
  ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
  ctx.fillRect(target.x - 20, target.y - 32, 40, 11);
  ctx.font = 'bold 7px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5EEAD4';
  ctx.fillText(target.label, target.x, target.y - 24);
  ctx.restore();
}

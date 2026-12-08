import { hasLineOfSight } from '../mechanics/rules.js';
import { TILE_SIZE } from '../data/gameData.js';
import { isFloorTileBlocked, isTileWalkableForPlayer } from '../world/astar.js';
import { soundEngine } from './audio.js';

export function findCarriedBody(floor, player) {
  if (!player.carryingBodyId) return null;
  return floor.enemies.find((enemy) => enemy.id === player.carryingBodyId) || null;
}

export function findNearbyMovableBody(floor, player, maxDistance = 42) {
  let best = null;
  let bestDistance = maxDistance;
  for (const enemy of floor.enemies) {
    if (!enemy.isDown || enemy.isConcealed || enemy.id === player.carryingBodyId) continue;
    if (!hasLineOfSight(floor.tiles, player, enemy)) continue;
    const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = enemy;
    }
  }
  return best;
}

export function pickupBody(engine, body) {
  const carried = findCarriedBody(engine.getCurrentFloor(), engine.player);
  if (carried) return carried;
  body.carriedByPlayer = true;
  engine.player.carryingBodyId = body.id;
  soundEngine.playHideToggle(true);
  engine.addFloatText(body.x, body.y - 20, 'BODY PICKED UP', '#F59E0B');
  engine.setBanner('Dragging a body slows movement. Press E to drop it.', 2.6);
  return body;
}

export function dropBody(engine) {
  const floor = engine.getCurrentFloor();
  const body = findCarriedBody(floor, engine.player);
  if (!body) {
    engine.player.carryingBodyId = null;
    return null;
  }
  body.carriedByPlayer = false;
  body.x = engine.player.x;
  body.y = engine.player.y;
  engine.player.carryingBodyId = null;
  soundEngine.playHideToggle(false);
  engine.addFloatText(body.x, body.y - 20, 'BODY DROPPED', '#94A3B8');
  return body;
}

export function concealBody(engine, hidingSpot) {
  if (!hidingSpot || hidingSpot.containsBody) return false;
  const body = findCarriedBody(engine.getCurrentFloor(), engine.player);
  if (!body) return false;
  body.carriedByPlayer = false;
  body.isConcealed = true;
  body.concealedInId = hidingSpot.id;
  hidingSpot.containsBody = true;
  engine.player.carryingBodyId = null;
  soundEngine.playHideToggle(true);
  engine.addFloatText(
    hidingSpot.tx * TILE_SIZE + 16,
    hidingSpot.ty * TILE_SIZE - 4,
    'BODY CONCEALED',
    '#34D399'
  );
  engine.setBanner('Body concealed permanently. This hiding place is occupied.', 3.0);
  return true;
}

export function updateCarriedBody(engine) {
  const floor = engine.getCurrentFloor();
  const body = findCarriedBody(floor, engine.player);
  if (!body) {
    engine.player.carryingBodyId = null;
    return;
  }
  const player = engine.player;
  const nextX = player.x + Math.cos(player.facing + Math.PI) * 18;
  const nextY = player.y + Math.sin(player.facing + Math.PI) * 18;
  if (bodyPositionWalkable(floor, nextX, nextY)) {
    body.x = nextX;
    body.y = nextY;
  } else if (Math.hypot(body.x - player.x, body.y - player.y) > 48) {
    dropBody(engine);
  }
}

function bodyPositionWalkable(floor, x, y) {
  const radius = 7;
  const corners = [
    [x - radius, y - radius],
    [x + radius, y - radius],
    [x - radius, y + radius],
    [x + radius, y + radius],
  ];
  for (const [cx, cy] of corners) {
    const tx = Math.floor(cx / TILE_SIZE);
    const ty = Math.floor(cy / TILE_SIZE);
    if (
      !isTileWalkableForPlayer(floor.tiles[ty]?.[tx]) ||
      isFloorTileBlocked(floor, tx, ty)
    ) return false;
  }
  return true;
}

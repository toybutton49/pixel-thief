import { GAME_CONFIG } from '../data/gameConfig.js';
import { getAssetRule } from '../data/assetRules.js';
import { isWallTile } from '../data/tileMaterials.js';

/**
 * Pure grid A* pathfinder on the 32x32 tile map.
 */

export function isTileWalkableForAI(tile) {
  return (
    tile !== undefined &&
    tile !== null &&
    tile !== 'void' &&
    !isWallTile(tile) &&
    tile !== 'shutter_closed' &&
    tile !== 'door_locked' &&
    tile !== 'stairs_up' &&
    tile !== 'stairs_down'
  );
}

export function isTileWalkableForPlayer(tile) {
  return (
    tile !== undefined &&
    tile !== null &&
    tile !== 'void' &&
    !isWallTile(tile) &&
    tile !== 'shutter_closed' &&
    tile !== 'door_locked' &&
    tile !== 'door_closed'
  );
}

export function isTileOpaque(tile) {
  return (
    isWallTile(tile) ||
    tile === 'shutter_closed' ||
    tile === 'door_closed' ||
    tile === 'door_locked'
  );
}

export function isBlockingProp(prop) {
  if (prop?.exterior || prop?.blocksMovement === false) return false;
  return Boolean(prop && !prop.broken && (prop.blocksMovement ?? getAssetRule(prop.kind).blocksMovement));
}

export function getAssetCollisionBounds(asset) {
  const scale = asset?.collisionScale ?? getAssetRule(asset?.kind).collisionScale;
  const tileSize = GAME_CONFIG.tileSize;
  const size = tileSize * Math.max(0.25, Math.min(1, scale));
  const inset = (tileSize - size) / 2;
  return {
    left: asset.tx * tileSize + inset,
    right: asset.tx * tileSize + tileSize - inset,
    top: asset.ty * tileSize + inset,
    bottom: asset.ty * tileSize + tileSize - inset,
  };
}

export function isPointBlockedByAsset(floor, x, y, radius = 0) {
  for (const prop of floor.props || []) {
    if (!isBlockingProp(prop)) continue;
    const bounds = getAssetCollisionBounds(prop);
    if (
      x + radius > bounds.left &&
      x - radius < bounds.right &&
      y + radius > bounds.top &&
      y - radius < bounds.bottom
    ) {
      return true;
    }
  }
  for (const item of floor.interactables || []) {
    if (item.completed || item.kind.startsWith('vent_')) continue;
    if (item.isPrimary && !item.vaultRevealed) continue;
    if (!getAssetRule(item.kind).blocksMovement) continue;
    const bounds = getAssetCollisionBounds(item);
    if (
      x + radius > bounds.left &&
      x - radius < bounds.right &&
      y + radius > bounds.top &&
      y - radius < bounds.bottom
    ) {
      return true;
    }
  }
  return false;
}

export function isFloorTileBlocked(floor, tx, ty) {
  if (!floor) return false;
  if (floor.props?.some((prop) => prop.tx === tx && prop.ty === ty && isBlockingProp(prop))) {
    return true;
  }
  return floor.interactables?.some(
    (item) =>
      item.tx === tx &&
      item.ty === ty &&
      !item.completed &&
      !item.kind.startsWith('vent_') &&
      (!item.isPrimary || item.vaultRevealed) &&
      getAssetRule(item.kind).blocksMovement
  );
}

const DIRS = [
  { tx: 1, ty: 0 },
  { tx: -1, ty: 0 },
  { tx: 0, ty: 1 },
  { tx: 0, ty: -1 },
];

export function findPathAStar(
  tiles,
  start,
  goal,
  allowLockedDoors = false,
  allowBlockedGoal = true
) {
  const height = tiles.length;
  const width = tiles[0] ? tiles[0].length : 0;
  if (
    start.tx < 0 ||
    start.ty < 0 ||
    start.tx >= width ||
    start.ty >= height ||
    goal.tx < 0 ||
    goal.ty < 0 ||
    goal.tx >= width ||
    goal.ty >= height
  ) {
    return [];
  }
  if (start.tx === goal.tx && start.ty === goal.ty) {
    return [{ tx: start.tx, ty: start.ty }];
  }

  const key = (tx, ty) => `${tx},${ty}`;
  const heuristic = (a, b) => Math.abs(a.tx - b.tx) + Math.abs(a.ty - b.ty);

  const open = new Map();
  const closed = new Set();
  const all = new Map();

  const startKey = key(start.tx, start.ty);
  const startNode = {
    tx: start.tx,
    ty: start.ty,
    g: 0,
    f: heuristic(start, goal),
    parent: null,
  };
  open.set(startKey, startNode);
  all.set(startKey, startNode);

  let iterations = 0;
  const maxIterations = width * height * 2;

  while (open.size > 0 && iterations < maxIterations) {
    iterations++;
    let bestKey = '';
    let bestNode = null;
    for (const [k, n] of open) {
      if (!bestNode || n.f < bestNode.f) {
        bestNode = n;
        bestKey = k;
      }
    }
    if (!bestNode) break;

    if (bestNode.tx === goal.tx && bestNode.ty === goal.ty) {
      const path = [];
      let cur = bestNode;
      while (cur) {
        path.push({ tx: cur.tx, ty: cur.ty });
        cur = cur.parent ? all.get(cur.parent) : null;
      }
      path.reverse();
      return path;
    }

    open.delete(bestKey);
    closed.add(bestKey);

    for (const d of DIRS) {
      const ntx = bestNode.tx + d.tx;
      const nty = bestNode.ty + d.ty;
      if (ntx < 0 || nty < 0 || ntx >= width || nty >= height) continue;

      const nk = key(ntx, nty);
      if (closed.has(nk)) continue;

      const tile = tiles[nty][ntx];
      const isGoal = ntx === goal.tx && nty === goal.ty;
      const walkable =
        (isGoal && allowBlockedGoal) ||
        isTileWalkableForAI(tile) ||
        (allowLockedDoors && tile === 'door_locked');
      if (!walkable) continue;

      const stepCost = tile === 'door_closed' ? 1.4 : tile === 'door_locked' ? 2.2 : 1;
      const tentativeG = bestNode.g + stepCost;
      const existing = open.get(nk);
      if (!existing || tentativeG < existing.g) {
        const rec = {
          tx: ntx,
          ty: nty,
          g: tentativeG,
          f: tentativeG + heuristic({ tx: ntx, ty: nty }, goal),
          parent: bestKey,
        };
        open.set(nk, rec);
        all.set(nk, rec);
      }
    }
  }

  return [];
}

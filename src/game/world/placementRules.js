import { isInteriorFloorTile } from './floorBuilder.js';
import { isWallTile } from '../data/tileMaterials.js';
import { GAME_CONFIG } from '../data/gameConfig.js';

export function coordKey(tx, ty) {
  return `${tx},${ty}`;
}

export function isDoorOrStairTile(tile) {
  return (
    tile === 'door_open' ||
    tile === 'door_closed' ||
    tile === 'door_locked' ||
    tile === 'shutter_closed' ||
    tile === 'stairs_up' ||
    tile === 'stairs_down'
  );
}

export function hasDoorwayClearance(
  floor,
  tx,
  ty,
  radius = GAME_CONFIG.navigation.doorwayClearanceRadius
) {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (isDoorOrStairTile(floor.tiles[ty + dy]?.[tx + dx])) return false;
    }
  }
  return true;
}

export function canPlaceInterior(floor, tx, ty, reserved) {
  return (
    isInteriorFloorTile(floor.tiles[ty]?.[tx]) &&
    hasDoorwayClearance(floor, tx, ty) &&
    !reserved.has(coordKey(tx, ty))
  );
}

export function findNearbyInterior(floor, originTx, originTy, reserved, maxRadius = 4) {
  for (let r = 0; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = originTx + dx;
        const ty = originTy + dy;
        if (canPlaceInterior(floor, tx, ty, reserved)) return { tx, ty };
      }
    }
  }
  return null;
}

export function findNearbyWallInterior(floor, originTx, originTy, reserved, maxRadius = 4) {
  for (let r = 0; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = originTx + dx;
        const ty = originTy + dy;
        if (!canPlaceInterior(floor, tx, ty, reserved)) continue;
        if (
          isWallTile(floor.tiles[ty - 1]?.[tx]) ||
          isWallTile(floor.tiles[ty + 1]?.[tx]) ||
          isWallTile(floor.tiles[ty]?.[tx - 1]) ||
          isWallTile(floor.tiles[ty]?.[tx + 1])
        ) {
          return { tx, ty };
        }
      }
    }
  }
  return null;
}

export function findNearbyWallMount(floor, originTx, originTy, reserved, maxRadius = 8) {
  const directions = [
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
  ];

  for (let r = 0; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = originTx + dx;
        const ty = originTy + dy;
        if (!isWallTile(floor.tiles[ty]?.[tx]) || reserved.has(coordKey(tx, ty))) continue;
        for (const dir of directions) {
          const approachTx = tx + dir.dx;
          const approachTy = ty + dir.dy;
          if (!isInteriorFloorTile(floor.tiles[approachTy]?.[approachTx])) continue;
          if (!hasDoorwayClearance(floor, approachTx, approachTy)) continue;
          if (reserved.has(coordKey(approachTx, approachTy))) continue;
          return {
            tx,
            ty,
            approachTx,
            approachTy,
            wallDx: dir.dx,
            wallDy: dir.dy,
          };
        }
      }
    }
  }
  return null;
}

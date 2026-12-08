import { isInteriorFloorTile } from './floorBuilder.js';
import { isWallTile } from '../data/tileMaterials.js';

export function coordKey(tx, ty) {
  return `${tx},${ty}`;
}

export function canPlaceInterior(floor, tx, ty, reserved) {
  return isInteriorFloorTile(floor.tiles[ty]?.[tx]) && !reserved.has(coordKey(tx, ty));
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

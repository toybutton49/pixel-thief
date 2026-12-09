import { isInteriorFloorTile } from './floorBuilder.js';
import { isWallTile } from '../data/tileMaterials.js';

/**
 * Places sealed 1-door stairwell alcoves so every stair door leads strictly
 * and directly to a staircase tile (3 solid wall sides + 1 entry door),
 * with a guaranteed walkable landing tile right outside the door.
 */

const CARDINAL_DIRS = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];

function coordKey(tx, ty) {
  return `${tx},${ty}`;
}

function isDoorTile(tile) {
  return tile === 'door_closed' || tile === 'door_open' || tile === 'door_locked';
}

function canReachLocally(tiles, start, goal, maxDist = 20) {
  const seen = new Set([coordKey(start.tx, start.ty)]);
  const q = [{ tx: start.tx, ty: start.ty, d: 0 }];
  let head = 0;
  while (head < q.length) {
    const cur = q[head++];
    if (cur.tx === goal.tx && cur.ty === goal.ty) return true;
    if (cur.d >= maxDist) continue;
    for (const [dx, dy] of CARDINAL_DIRS) {
      const nx = cur.tx + dx;
      const ny = cur.ty + dy;
      const k = coordKey(nx, ny);
      if (seen.has(k)) continue;
      const t = tiles[ny]?.[nx];
      if (!t || isWallTile(t) || t === 'void' || t === 'shutter_closed' || t === 'stairs_up' || t === 'stairs_down') {
        continue;
      }
      seen.add(k);
      q.push({ tx: nx, ty: ny, d: cur.d + 1 });
    }
  }
  return false;
}

function tryEncloseAt(floor, tx, ty, stairTile, reserved) {
  const tiles = floor.tiles;
  if (!isInteriorFloorTile(tiles[ty]?.[tx])) return null;
  if (reserved.has(coordKey(tx, ty))) return null;

  // Prefer door direction pointing toward floor center
  const cx = Math.floor(floor.width / 2);
  const cy = Math.floor(floor.height / 2);
  const sortedDirs = [...CARDINAL_DIRS].sort((a, b) => {
    const da = Math.hypot(tx + a[0] - cx, ty + a[1] - cy);
    const db = Math.hypot(tx + b[0] - cx, ty + b[1] - cy);
    return da - db;
  });

  for (const [ddx, ddy] of sortedDirs) {
    const doorTx = tx + ddx;
    const doorTy = ty + ddy;
    const landTx = doorTx + ddx;
    const landTy = doorTy + ddy;

    if (!isInteriorFloorTile(tiles[doorTy]?.[doorTx])) continue;
    if (!isInteriorFloorTile(tiles[landTy]?.[landTx])) continue;
    if (reserved.has(coordKey(doorTx, doorTy)) || reserved.has(coordKey(landTx, landTy))) continue;
    const doorTouchesExistingDoor = CARDINAL_DIRS.some(([dx, dy]) =>
      isDoorTile(tiles[doorTy + dy]?.[doorTx + dx])
    );
    if (doorTouchesExistingDoor) continue;

    // Collect the other 3 cardinal sides around (tx, ty) that must be solid walls
    const otherSides = [];
    let blockedBySpecial = false;
    for (const [dx, dy] of CARDINAL_DIRS) {
      if (dx === ddx && dy === ddy) continue;
      const sx = tx + dx;
      const sy = ty + dy;
      const st = tiles[sy]?.[sx];
      if (!st || st === 'void' || st === 'door_closed' || st === 'door_open' || st === 'door_locked' || st === 'stairs_up' || st === 'stairs_down') {
        blockedBySpecial = true;
        break;
      }
      if (!isWallTile(st)) {
        if (reserved.has(coordKey(sx, sy))) {
          blockedBySpecial = true;
          break;
        }
        otherSides.push({ tx: sx, ty: sy, prev: st });
      }
    }
    if (blockedBySpecial) continue;

    // Tentatively place stairwell + door + walls on the other 3 sides
    const prevStair = tiles[ty][tx];
    const prevDoor = tiles[doorTy][doorTx];
    tiles[ty][tx] = stairTile;
    tiles[doorTy][doorTx] = 'door_closed';
    for (const s of otherSides) tiles[s.ty][s.tx] = 'wall';

    // Ensure walling those sides does NOT disconnect any neighboring floor tile from landing
    let connectivityOk = true;
    for (const s of otherSides) {
      for (const [dx, dy] of CARDINAL_DIRS) {
        const ax = s.tx + dx;
        const ay = s.ty + dy;
        if (ax === tx && ay === ty) continue;
        const at = tiles[ay]?.[ax];
        if (isInteriorFloorTile(at)) {
          if (!canReachLocally(tiles, { tx: landTx, ty: landTy }, { tx: ax, ty: ay }, 24)) {
            connectivityOk = false;
            break;
          }
        }
      }
      if (!connectivityOk) break;
    }

    if (connectivityOk) {
      reserved.add(coordKey(tx, ty));
      reserved.add(coordKey(doorTx, doorTy));
      reserved.add(coordKey(landTx, landTy));
      for (const s of otherSides) reserved.add(coordKey(s.tx, s.ty));

      // Frame perpendicular sides of the stair door with wall jambs when safe
      const perpDirs = ddx === 0 ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]];
      for (const [px, py] of perpDirs) {
        const jx = doorTx + px;
        const jy = doorTy + py;
        const jt = tiles[jy]?.[jx];
        if (isInteriorFloorTile(jt) && !reserved.has(coordKey(jx, jy))) {
          tiles[jy][jx] = 'wall';
          let jambSafe = true;
          for (const [dx, dy] of CARDINAL_DIRS) {
            const ax = jx + dx;
            const ay = jy + dy;
            if (isInteriorFloorTile(tiles[ay]?.[ax])) {
              if (!canReachLocally(tiles, { tx: landTx, ty: landTy }, { tx: ax, ty: ay }, 24)) {
                jambSafe = false;
                break;
              }
            }
          }
          if (!jambSafe) {
            tiles[jy][jx] = jt;
          } else {
            reserved.add(coordKey(jx, jy));
          }
        }
      }

      return { tx, ty, doorTx, doorTy, landingTx: landTx, landingTy: landTy };
    }

    // Revert tentative placement
    tiles[ty][tx] = prevStair;
    tiles[doorTy][doorTx] = prevDoor;
    for (const s of otherSides) tiles[s.ty][s.tx] = s.prev;
  }

  return null;
}

export function placeEnclosedStairwell(floor, anchor, stairTile, reserved) {
  // Search radially outward from anchor, prioritizing tiles already hugging >=2 walls
  const candidates = [];
  for (let y = 3; y < floor.height - 4; y++) {
    for (let x = 3; x < floor.width - 3; x++) {
      if (!isInteriorFloorTile(floor.tiles[y]?.[x])) continue;
      if (reserved.has(coordKey(x, y))) continue;
      let wallNeighbors = 0;
      for (const [dx, dy] of CARDINAL_DIRS) {
        if (isWallTile(floor.tiles[y + dy]?.[x + dx])) wallNeighbors++;
      }
      const dist = Math.hypot(x - anchor.tx, y - anchor.ty);
      // Strongly prefer corner/wall-hugging tiles close to the anchor
      const score = dist - wallNeighbors * 2.4;
      candidates.push({ tx: x, ty: y, score });
    }
  }
  candidates.sort((a, b) => a.score - b.score);

  for (const cand of candidates) {
    const placed = tryEncloseAt(floor, cand.tx, cand.ty, stairTile, reserved);
    if (placed) return placed;
  }

  // Fallback: place directly at anchor if map is ultra-tight
  floor.tiles[anchor.ty][anchor.tx] = stairTile;
  reserved.add(coordKey(anchor.tx, anchor.ty));
  return {
    tx: anchor.tx,
    ty: anchor.ty,
    doorTx: anchor.tx,
    doorTy: anchor.ty,
    landingTx: anchor.tx,
    landingTy: anchor.ty,
  };
}

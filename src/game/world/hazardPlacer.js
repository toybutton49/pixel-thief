import { GAME_CONFIG } from '../data/gameConfig.js';
import { isWallTile } from '../data/tileMaterials.js';
import { TILE_SIZE } from '../data/gameData.js';
import { isInteriorFloorTile, tileCenter } from './floorBuilder.js';
import { computeExteriorFloodFill } from './mapValidator.js';
import { hasDoorwayClearance } from './placementRules.js';

/**
 * Places wall-mounted CCTV cameras (strictly on solid wall tiles facing inward)
 * and non-blocking interior security hazards while keeping every doorway clear.
 */

const CARDINAL_DIRS = [
  { dx: 0, dy: 1, angle: Math.PI / 2 },
  { dx: 0, dy: -1, angle: -Math.PI / 2 },
  { dx: 1, dy: 0, angle: 0 },
  { dx: -1, dy: 0, angle: Math.PI },
];

function isDoorOrStairTile(tile) {
  return (
    tile === 'door_open' ||
    tile === 'door_closed' ||
    tile === 'door_locked' ||
    tile === 'shutter_closed' ||
    tile === 'stairs_up' ||
    tile === 'stairs_down'
  );
}

function isNearDoorOrStair(floor, tx, ty, radius = 1) {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const t = floor.tiles[ty + dy]?.[tx + dx];
      if (isDoorOrStairTile(t)) return true;
    }
  }
  return false;
}

function findWallCameraMount(
  floor,
  anchorTx,
  anchorTy,
  usedWallKeys,
  exterior,
  reserved,
  allowNearDoor
) {
  let best = null;
  let bestDist = Infinity;

  for (let y = 1; y < floor.height - 1; y++) {
    for (let x = 1; x < floor.width - 1; x++) {
      if (!isWallTile(floor.tiles[y][x])) continue;
      const key = `${x},${y}`;
      if (usedWallKeys.has(key)) continue;

      let chosenDir = null;
      for (const dir of CARDINAL_DIRS) {
        const nx = x + dir.dx;
        const ny = y + dir.dy;
        const nTile = floor.tiles[ny]?.[nx];
        if (!isInteriorFloorTile(nTile) || exterior.has(`${nx},${ny}`)) continue;
        if (reserved.has(`${nx},${ny}`)) continue;
        if (!allowNearDoor && isNearDoorOrStair(floor, nx, ny, 1)) continue;
        // Require at least 2 open tiles ahead so the camera looks across a room, not into a closet wall
        const aheadTile = floor.tiles[ny + dir.dy]?.[nx + dir.dx];
        if (
          !allowNearDoor &&
          (!isInteriorFloorTile(aheadTile) ||
            reserved.has(`${nx + dir.dx},${ny + dir.dy}`))
        ) continue;
        chosenDir = dir;
        break;
      }

      if (!chosenDir) continue;
      const d = Math.hypot(x - anchorTx, y - anchorTy);
      if (d < bestDist) {
        bestDist = d;
        best = { tx: x, ty: y, dir: chosenDir };
      }
    }
  }
  return best;
}

function findSafeFloorHazardTile(
  floor,
  anchorTx,
  anchorTy,
  usedFloorKeys,
  exterior,
  reserved
) {
  for (let r = 0; r <= 4; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = anchorTx + dx;
        const ty = anchorTy + dy;
        const key = `${tx},${ty}`;
        if (usedFloorKeys.has(key)) continue;
        if (reserved.has(key)) continue;
        const tile = floor.tiles[ty]?.[tx];
        if (!isInteriorFloorTile(tile) || exterior.has(key)) continue;
        if (!hasDoorwayClearance(floor, tx, ty)) continue;
        return { tx, ty };
      }
    }
  }
  return null;
}

export function placeFloorHazards({
  floor,
  layout,
  sec,
  tier,
  isGround,
  rng,
  reserved = new Set(),
  hazardDelta = 0,
}) {
  const floorPrefix = `f${floor.index + 1}`;
  const exterior = computeExteriorFloodFill(floor.tiles);
  const usedWallKeys = new Set();
  const usedFloorKeys = new Set();

  const baseHazardCount = tier
    ? isGround
      ? tier.hazardCountGround
      : tier.hazardCountUpper
    : isGround
      ? sec + 1
      : sec + 2;
  const desiredHazards = Math.max(1, baseHazardCount + hazardDelta);

  const hazardPool = [...layout.hazardAnchors];
  if (hazardPool.length < desiredHazards && layout.bonusSafes && layout.bonusSafes[0]) {
    hazardPool.push({
      tx: layout.bonusSafes[0].tx,
      ty: layout.bonusSafes[0].ty,
      kind: 'motion_sensor',
    });
  }
  while (
    hazardPool.length < desiredHazards &&
    layout.hazardAnchors.length > 0
  ) {
    const source = layout.hazardAnchors[hazardPool.length % layout.hazardAnchors.length];
    hazardPool.push({
      ...source,
      kind: hazardPool.length % 2 === 0 ? 'motion_sensor' : 'pressure_plate',
    });
  }

  for (let i = 0; i < Math.min(hazardPool.length, desiredHazards); i++) {
    const hz = hazardPool[i];
    if (hz.kind === 'camera') {
      const mount =
        findWallCameraMount(
          floor,
          hz.tx,
          hz.ty,
          usedWallKeys,
          exterior,
          reserved,
          false
        );
      if (!mount) continue;
      usedWallKeys.add(`${mount.tx},${mount.ty}`);
      const c = tileCenter(mount.tx, mount.ty);
      const lensX = c.x + mount.dir.dx * (TILE_SIZE / 2 + 2);
      const lensY = c.y + mount.dir.dy * (TILE_SIZE / 2 + 2);
      reserved.add(`${mount.tx + mount.dir.dx},${mount.ty + mount.dir.dy}`);
      reserved.add(`${mount.tx + mount.dir.dx * 2},${mount.ty + mount.dir.dy * 2}`);
      floor.hazards.push({
        id: `${floorPrefix}_cam_${i}`,
        kind: 'camera',
        tx: mount.tx,
        ty: mount.ty,
        x: c.x,
        y: c.y,
        lensX,
        lensY,
        wallDx: mount.dir.dx,
        wallDy: mount.dir.dy,
        active: true,
        disabledTimer: 0,
        phase: rng() * Math.PI * 2,
        angle: mount.dir.angle,
        baseAngle: mount.dir.angle,
        sweepArc: 0.56,
        range: GAME_CONFIG.security.cameraBaseRangePx + sec * 8,
        spotProgress: 0,
        triggerCooldown: 0,
      });
      continue;
    }

    const pos = findSafeFloorHazardTile(
      floor,
      hz.tx,
      hz.ty,
      usedFloorKeys,
      exterior,
      reserved
    );
    if (!pos) continue;
    usedFloorKeys.add(`${pos.tx},${pos.ty}`);
    reserved.add(`${pos.tx},${pos.ty}`);
    const c = tileCenter(pos.tx, pos.ty);

    if (hz.kind === 'laser') {
      floor.hazards.push({
        id: `${floorPrefix}_laser_${i}`,
        kind: 'laser',
        tx: pos.tx,
        ty: pos.ty,
        x: c.x,
        y: c.y,
        active: true,
        disabledTimer: 0,
        phase: rng() * 3,
        orient: hz.orient || 'h',
        beamLengthPx: 48,
        triggerCooldown: 0,
      });
    } else if (hz.kind === 'motion_sensor') {
      floor.hazards.push({
        id: `${floorPrefix}_motion_${i}`,
        kind: 'motion_sensor',
        tx: pos.tx,
        ty: pos.ty,
        x: c.x,
        y: c.y,
        active: true,
        disabledTimer: 0,
        phase: rng() * 4,
        radiusPx: GAME_CONFIG.security.motionSensorRadiusDefault + sec * 3,
        triggerCooldown: 0,
      });
    } else if (hz.kind === 'pressure_plate') {
      floor.hazards.push({
        id: `${floorPrefix}_plate_${i}`,
        kind: 'pressure_plate',
        tx: pos.tx,
        ty: pos.ty,
        x: c.x,
        y: c.y,
        active: true,
        disabledTimer: 0,
        phase: 0,
        triggerCooldown: 0,
      });
    } else if (hz.kind === 'tripwire') {
      floor.hazards.push({
        id: `${floorPrefix}_trip_${i}`,
        kind: 'tripwire',
        tx: pos.tx,
        ty: pos.ty,
        x: c.x,
        y: c.y,
        active: true,
        disabledTimer: 0,
        phase: 0,
        triggerCooldown: 0,
      });
    }
  }
}

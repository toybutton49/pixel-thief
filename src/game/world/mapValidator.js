import { GAME_CONFIG } from '../data/gameConfig.js';
import { getAssetRule } from '../data/assetRules.js';
import { TILE_SIZE } from '../data/gameData.js';
import { isHidingSpotKind } from '../mechanics/rules.js';
import { findPathAStar, isTileWalkableForAI } from './astar.js';
import { isInteriorFloorTile } from './floorBuilder.js';
import {
  cameraViewIsObstructed,
  validateDoorwayClearance,
  validateSingleDoorOpenings,
} from './mapValidationRules.js';
import { isWallTile } from '../data/tileMaterials.js';

/**
 * Pure Procedural Mission Map Rule & Structural Containment Validator.
 * Uses an exterior border flood-fill to mathematically guarantee that all safes,
 * objectives, loot, hiding spots, vents, hazards, and patrols are sealed inside
 * structure walls, while spawn and getaway extraction remain safe outside.
 */

function isPerimeterBarrier(tile) {
  return (
    isWallTile(tile) ||
    tile === 'door_open' ||
    tile === 'door_closed' ||
    tile === 'door_locked'
  );
}

export function computeExteriorFloodFill(tiles) {
  const height = tiles.length;
  const width = tiles[0] ? tiles[0].length : 0;
  const exterior = new Set();
  const queue = [];

  const enqueue = (tx, ty) => {
    if (tx < 0 || ty < 0 || tx >= width || ty >= height) return;
    const key = `${tx},${ty}`;
    if (exterior.has(key)) return;
    if (isPerimeterBarrier(tiles[ty][tx])) return;
    exterior.add(key);
    queue.push({ tx, ty });
  };

  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    enqueue(cur.tx + 1, cur.ty);
    enqueue(cur.tx - 1, cur.ty);
    enqueue(cur.tx, cur.ty + 1);
    enqueue(cur.tx, cur.ty - 1);
  }

  return exterior;
}

export function validateMissionMap(map) {
  const violations = [];

  if (!map || !Array.isArray(map.floors) || map.floors.length < 2) {
    violations.push('Map must contain at least 2 floors.');
    return { valid: false, violations };
  }

  const groundFloor = map.floors[map.extractionFloorIndex ?? 0];
  if (!groundFloor) {
    violations.push('Map is missing the extraction floor.');
    return { valid: false, violations };
  }

  const spawnTile = groundFloor.tiles[map.spawn.ty]?.[map.spawn.tx];
  if (spawnTile !== 'street' && spawnTile !== 'extraction') {
    violations.push(
      `Spawn tile (${map.spawn.tx},${map.spawn.ty}) must be exterior street, got ${String(spawnTile)}.`
    );
  }
  for (const ex of map.extractionZone) {
    const t = groundFloor.tiles[ex.ty]?.[ex.tx];
    if (t !== 'extraction') {
      violations.push(
        `Extraction tile (${ex.tx},${ex.ty}) must be extraction, got ${String(t)}.`
      );
    }
  }

  let foundPrimary = false;
  let foundSide = false;

  for (const floor of map.floors) {
    const exterior = computeExteriorFloodFill(floor.tiles);
    const occupiedInteractables = new Set();
    const stairCoords = new Set(floor.stairs.map((s) => `${s.tx},${s.ty}`));
    const blockingProps = new Set(
      floor.props.filter((p) => p.blocksMovement).map((p) => `${p.tx},${p.ty}`)
    );
    const occupiedProps = new Set(floor.props.map((p) => `${p.tx},${p.ty}`));
    const propsById = new Map(floor.props.map((p) => [p.id, p]));
    for (const prop of floor.props) {
      const rule = getAssetRule(prop.kind);
      const expectedBlocking = prop.exterior ? false : rule.blocksMovement;
      if (prop.blocksMovement !== expectedBlocking || prop.breakable !== rule.breakable) {
        violations.push(
          `Floor ${floor.code} prop "${prop.kind}" at (${prop.tx},${prop.ty}) does not match its normalized asset rules.`
        );
      }
      if (prop.exterior) {
        if (floor.tiles[prop.ty]?.[prop.tx] !== 'sidewalk') {
          violations.push(
            `Floor ${floor.code} exterior ${prop.kind} at (${prop.tx},${prop.ty}) must be placed on the sidewalk, not the road.`
          );
        }
        if (rule.placement === 'wall_adjacent' && !prop.exterior) {
          const besideWall = [
            floor.tiles[prop.ty - 1]?.[prop.tx],
            floor.tiles[prop.ty + 1]?.[prop.tx],
            floor.tiles[prop.ty]?.[prop.tx - 1],
            floor.tiles[prop.ty]?.[prop.tx + 1],
          ].some(isWallTile);
          if (!besideWall) {
            violations.push(
              `Floor ${floor.code} prop "${prop.kind}" must be placed against a wall.`
            );
          }
        }
      }
    }

    // 1. Sealed structure perimeter check: zero interior floor tiles may leak to exterior flood-fill
    let leakedTile = null;
    for (let y = 0; y < floor.height && !leakedTile; y++) {
      for (let x = 0; x < floor.width; x++) {
        if (isInteriorFloorTile(floor.tiles[y][x]) && exterior.has(`${x},${y}`)) {
          leakedTile = { tx: x, ty: y };
          break;
        }
      }
    }
    if (leakedTile) {
      violations.push(
        `Floor ${floor.code} perimeter wall breach detected at (${leakedTile.tx},${leakedTile.ty}): interior floor leaks outside structure walls.`
      );
    }

    // 1b. Every staircase must sit behind exactly 1 door with solid walls on the other 3 sides
    for (const st of floor.stairs) {
      let doorSides = 0;
      let wallSides = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nt = floor.tiles[st.ty + dy]?.[st.tx + dx];
        if (nt === 'door_closed' || nt === 'door_open') doorSides++;
        else if (isWallTile(nt)) wallSides++;
      }
      if (doorSides !== 1 || wallSides !== 3) {
        violations.push(
          `Floor ${floor.code} stair (${st.tx},${st.ty}) must be enclosed by 3 walls and 1 door (got ${wallSides} walls, ${doorSides} doors).`
        );
      }
    }

    violations.push(
      ...validateSingleDoorOpenings(floor),
      ...validateDoorwayClearance(floor)
    );

    let hidingSpotCount = 0;

    for (const item of floor.interactables) {
      const tile = floor.tiles[item.ty]?.[item.tx];
      const key = `${item.tx},${item.ty}`;
      const assetRule = getAssetRule(item.kind);
      const isWallMounted = assetRule.placement === 'wall';
      const attachedProp = item.attachedToPropId ? propsById.get(item.attachedToPropId) : null;
      const mountHasApproach = isWallMounted && [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) =>
        isInteriorFloorTile(floor.tiles[item.ty + dy]?.[item.tx + dx]) &&
        !exterior.has(`${item.tx + dx},${item.ty + dy}`)
      );
      if (
        (isWallMounted && (!isWallTile(tile) || !mountHasApproach)) ||
        (!isWallMounted && (!isInteriorFloorTile(tile) || exterior.has(key)))
      ) {
        violations.push(
          `Floor ${floor.code} interactable "${item.label}" (${item.kind}) at (${item.tx},${item.ty}) is on a non-interior or invalid "${assetRule.placement}" placement tile "${String(tile)}".`
        );
      }
      if (assetRule.placement === 'desk' && !attachedProp) {
        violations.push(
          `Floor ${floor.code} ${item.kind} must be attached to a desk prop.`
        );
      }
      if (attachedProp && attachedProp.kind !== 'desk') {
        violations.push(
          `Floor ${floor.code} ${item.kind} is attached to non-desk asset "${attachedProp.kind}".`
        );
      }
      if (occupiedInteractables.has(key)) {
        violations.push(
          `Floor ${floor.code} has overlapping interactables at (${item.tx},${item.ty}).`
        );
      }
      occupiedInteractables.add(key);

      if (stairCoords.has(key)) {
        violations.push(
          `Floor ${floor.code} interactable "${item.label}" overlaps a staircase at (${item.tx},${item.ty}).`
        );
      }
      if (blockingProps.has(key) && !attachedProp) {
        violations.push(
          `Floor ${floor.code} interactable "${item.label}" overlaps a blocking prop at (${item.tx},${item.ty}).`
        );
      }
      if (occupiedProps.has(key) && (!attachedProp || attachedProp.tx !== item.tx || attachedProp.ty !== item.ty)) {
        violations.push(
          `Floor ${floor.code} interactable "${item.label}" overlaps a world prop at (${item.tx},${item.ty}).`
        );
      }

      if (isHidingSpotKind(item.kind)) {
        hidingSpotCount++;
      }
      if (item.kind === 'hiding_curtain') {
        const besideWall = [
          floor.tiles[item.ty - 1]?.[item.tx],
          floor.tiles[item.ty + 1]?.[item.tx],
          floor.tiles[item.ty]?.[item.tx - 1],
          floor.tiles[item.ty]?.[item.tx + 1],
        ].some(isWallTile);
        if (!besideWall) {
          violations.push(
            `Floor ${floor.code} curtain "${item.label}" must sit against a wall.`
          );
        }
      }
      if (item.kind === 'vent_grate') {
        const destTile = floor.tiles[item.targetTy]?.[item.targetTx];
        const destKey = `${item.targetTx},${item.targetTy}`;
        if (!isInteriorFloorTile(destTile) || exterior.has(destKey)) {
          violations.push(
            `Floor ${floor.code} vent grate "${item.id}" leads outside enclosed interior (${item.targetTx},${item.targetTy}).`
          );
        }
      }
      if (item.isPrimary) foundPrimary = true;
      if (item.isSideObjective) foundSide = true;
    }

    for (const cash of floor.cashPickups) {
      const tx = Math.floor(cash.x / TILE_SIZE);
      const ty = Math.floor(cash.y / TILE_SIZE);
      const tile = floor.tiles[ty]?.[tx];
      if (!isInteriorFloorTile(tile) || exterior.has(`${tx},${ty}`)) {
        violations.push(
          `Floor ${floor.code} cash pickup ${cash.id} at (${tx},${ty}) is outside enclosed structure walls ("${String(tile)}").`
        );
      }
    }

    for (const kc of floor.keycardPickups) {
      const tx = Math.floor(kc.x / TILE_SIZE);
      const ty = Math.floor(kc.y / TILE_SIZE);
      const tile = floor.tiles[ty]?.[tx];
      if (!isInteriorFloorTile(tile) || exterior.has(`${tx},${ty}`)) {
        violations.push(
          `Floor ${floor.code} keycard ${kc.id} at (${tx},${ty}) is outside enclosed structure walls ("${String(tile)}").`
        );
      }
    }

    const vaultKeys = floor.vaultKeyPickups || [];
    for (const vk of vaultKeys) {
      const tx = Math.floor(vk.x / TILE_SIZE);
      const ty = Math.floor(vk.y / TILE_SIZE);
      const tile = floor.tiles[ty]?.[tx];
      if (!isInteriorFloorTile(tile) || exterior.has(`${tx},${ty}`)) {
        violations.push(
          `Floor ${floor.code} vault key ${vk.keyId} at (${tx},${ty}) is outside enclosed structure walls ("${String(tile)}").`
        );
      }
    }

    if (hidingSpotCount < GAME_CONFIG.map.minHidingSpotsPerFloor) {
      violations.push(
        `Floor ${floor.code} has only ${hidingSpotCount} hiding spots (minimum ${GAME_CONFIG.map.minHidingSpotsPerFloor} required).`
      );
    }

    for (const enemy of floor.enemies) {
      for (const wp of enemy.patrolPoints) {
        const tile = floor.tiles[wp.ty]?.[wp.tx];
        const wpKey = `${wp.tx},${wp.ty}`;
        if (!tile || !isTileWalkableForAI(tile) || tile === 'street' || tile === 'extraction' || exterior.has(wpKey)) {
          violations.push(
            `Floor ${floor.code} enemy "${enemy.name}" has unenclosed or invalid patrol waypoint (${wp.tx},${wp.ty}) on "${String(tile)}".`
          );
        }
      }
    }

    for (const hz of floor.hazards) {
      const tile = floor.tiles[hz.ty]?.[hz.tx];
      if (hz.kind === 'camera') {
        const adjInterior = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([dx, dy]) => {
          const nx = hz.tx + dx;
          const ny = hz.ty + dy;
          return isInteriorFloorTile(floor.tiles[ny]?.[nx]) && !exterior.has(`${nx},${ny}`);
        });
        if (!isWallTile(tile) || !adjInterior) {
          violations.push(
            `Floor ${floor.code} camera (${hz.id}) at (${hz.tx},${hz.ty}) must be mounted on a solid wall tile adjacent to enclosed interior ("${String(tile)}").`
          );
        }
        if (cameraViewIsObstructed(hz, occupiedProps, occupiedInteractables)) {
          violations.push(
            `Floor ${floor.code} camera (${hz.id}) has an asset blocking its view.`
          );
        }
      } else if (!isInteriorFloorTile(tile) || exterior.has(`${hz.tx},${hz.ty}`)) {
        violations.push(
          `Floor ${floor.code} hazard ${hz.kind} (${hz.id}) at (${hz.tx},${hz.ty}) is outside enclosed structure walls ("${String(tile)}").`
        );
      }
    }
  }

  const totalVaultKeys = map.floors.reduce(
    (sum, fl) => sum + ((fl.vaultKeyPickups && fl.vaultKeyPickups.length) || 0),
    0
  );
  if (totalVaultKeys !== 4) {
    violations.push(`Mission must contain exactly 4 Vault Keys, found ${totalVaultKeys}.`);
  }

  if (!foundPrimary) {
    violations.push('Mission map is missing a primary objective.');
  }
  if (!foundSide) {
    violations.push('Mission map is missing a side objective.');
  }

  if (Array.isArray(map.objectivePlan)) {
    const itemIds = new Set(
      map.floors.flatMap((floor) => floor.interactables.map((item) => item.id))
    );
    const primaryStages = map.objectivePlan
      .filter((objective) => objective.isPrimary)
      .map((objective) => objective.stage);
    const securityGoals = map.objectivePlan.filter(
      (objective) => objective.group === 'optional_security' && objective.targetCount > 0
    );
    if (primaryStages.join(',') !== '1,2,3') {
      violations.push('Mission objective plan must stage keys, primary target, then extraction.');
    }
    if (!map.objectivePlan.some((objective) => objective.id === 'optional_target')) {
      violations.push('Mission objective plan is missing its named optional target.');
    }
    if (securityGoals.length < 2 || securityGoals.length > 3) {
      violations.push(
        `Mission objective plan must contain 2-3 supported location/security goals, found ${securityGoals.length}.`
      );
    }
    for (const objective of map.objectivePlan) {
      for (const targetId of objective.targetIds || []) {
        if (!itemIds.has(targetId)) {
          violations.push(
            `Objective "${objective.id}" references missing generated interactable "${targetId}".`
          );
        }
      }
    }
  }

  const extractTarget = map.extractionZone[0];
  if (
    extractTarget &&
    findPathAStar(groundFloor.tiles, map.spawn, extractTarget, false).length === 0
  ) {
    violations.push('1F spawn cannot reach extraction zone.');
  }

  const entryPoints = new Map([[0, { tx: map.spawn.tx, ty: map.spawn.ty }]]);
  for (let floorIndex = 0; floorIndex < map.floors.length - 1; floorIndex++) {
    const lower = map.floors[floorIndex];
    const upper = map.floors[floorIndex + 1];
    const mainConnection = lower.stairs.find(
      (stair) =>
        stair.route === 'main' && stair.targetFloor === upper.index
    );
    const serviceConnection = lower.stairs.find(
      (stair) =>
        stair.route === 'service' && stair.targetFloor === upper.index
    );
    if (!mainConnection || !serviceConnection) {
      violations.push(
        `${lower.code} is missing complete stairs to ${upper.code}.`
      );
      continue;
    }
    const reciprocal = upper.stairs.find(
      (stair) =>
        stair.connectionId === mainConnection.connectionId &&
        stair.targetFloor === lower.index
    );
    if (!reciprocal) {
      violations.push(
        `${lower.code}/${upper.code} main stair connection is not reciprocal.`
      );
      continue;
    }
    const upperEntry = {
      tx:
        mainConnection.targetLandingTx ??
        mainConnection.targetTx,
      ty:
        mainConnection.targetLandingTy ??
        mainConnection.targetTy,
    };
    entryPoints.set(upper.index, upperEntry);
    const lowerEntry = entryPoints.get(lower.index);
    if (
      lowerEntry &&
      findPathAStar(
        lower.tiles,
        lowerEntry,
        { tx: mainConnection.tx, ty: mainConnection.ty },
        true
      ).length === 0
    ) {
      violations.push(
        `${lower.code} entry cannot reach the main stairs to ${upper.code}.`
      );
    }
  }

  for (const floor of map.floors) {
    const entry = entryPoints.get(floor.index);
    if (!entry) {
      violations.push(`${floor.code} has no reachable vertical entry point.`);
      continue;
    }
    const requiredItems = floor.interactables.filter(
      (item) => item.isPrimary || item.isSideObjective
    );
    for (const item of requiredItems) {
      if (
        findPathAStar(
          floor.tiles,
          entry,
          { tx: item.tx, ty: item.ty },
          true
        ).length === 0
      ) {
        violations.push(
          `${floor.code} entry has no A* path to ${item.isPrimary ? 'primary' : 'side'} target ${item.label}.`
        );
      }
    }
    for (const key of floor.vaultKeyPickups || []) {
      const position = {
        tx: Math.floor(key.x / TILE_SIZE),
        ty: Math.floor(key.y / TILE_SIZE),
      };
      if (findPathAStar(floor.tiles, entry, position, true).length === 0) {
        violations.push(
          `${floor.code} entry has no A* path to Vault Key ${key.keyId}.`
        );
      }
    }
  }

  return {
    valid: violations.length === 0,
    violations,
  };
}

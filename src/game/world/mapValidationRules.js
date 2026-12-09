import { GAME_CONFIG } from '../data/gameConfig.js';
import { getAssetRule } from '../data/assetRules.js';
import { hasDoorwayClearance } from './placementRules.js';

function isDoorTile(tile) {
  return tile === 'door_closed' || tile === 'door_open' || tile === 'door_locked';
}

export function validateSingleDoorOpenings(floor) {
  const violations = [];
  for (let ty = 0; ty < floor.height; ty++) {
    for (let tx = 0; tx < floor.width; tx++) {
      if (!isDoorTile(floor.tiles[ty]?.[tx])) continue;
      if (
        isDoorTile(floor.tiles[ty]?.[tx - 1]) ||
        isDoorTile(floor.tiles[ty - 1]?.[tx])
      ) {
        violations.push(`Floor ${floor.code} has doubled doors at (${tx},${ty}).`);
      }

    }
  }
  return violations;
}

export function validateDoorwayClearance(floor) {
  const violations = [];
  const check = (tx, ty, label) => {
    if (!hasDoorwayClearance(floor, tx, ty)) {
      violations.push(
        `Floor ${floor.code} ${label} at (${tx},${ty}) blocks a doorway or stair approach.`
      );
    }
  };
  floor.props
    .filter((prop) => !prop.exterior)
    .forEach((prop) => check(prop.tx, prop.ty, `prop "${prop.kind}"`));
  floor.interactables
    .filter((item) => getAssetRule(item.kind).placement !== 'wall')
    .forEach((item) => check(item.tx, item.ty, `interactable "${item.label}"`));
  floor.hazards
    .filter((hazard) => hazard.kind !== 'camera')
    .forEach((hazard) => check(hazard.tx, hazard.ty, `hazard ${hazard.kind}`));
  for (const field of ['cashPickups', 'keycardPickups', 'vaultKeyPickups']) {
    for (const pickup of floor[field] || []) {
      check(
        Math.floor(pickup.x / GAME_CONFIG.tileSize),
        Math.floor(pickup.y / GAME_CONFIG.tileSize),
        `${field.replaceAll('Pickups', '')} pickup`
      );
    }
  }
  return violations;
}

export function cameraViewIsObstructed(
  camera,
  occupiedProps,
  occupiedInteractables
) {
  for (let distance = 1; distance <= 2; distance++) {
    const key = [
      camera.tx + camera.wallDx * distance,
      camera.ty + camera.wallDy * distance,
    ].join(',');
    if (occupiedProps.has(key) || occupiedInteractables.has(key)) return true;
  }
  return false;
}

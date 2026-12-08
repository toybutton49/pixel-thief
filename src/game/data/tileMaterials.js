const FLOOR_MATERIALS = new Set([
  'floor_wood',
  'floor_tile',
  'floor_marble',
  'floor_carpet',
  'floor_vault',
  'shadow_cover',
  'creaky_floor',
]);

const WALL_MATERIALS = new Set([
  'wall',
  'wall_brick',
  'wall_smooth',
]);

export function isInteriorFloorTile(tile) {
  return FLOOR_MATERIALS.has(tile);
}

export function isWallTile(tile) {
  return WALL_MATERIALS.has(tile);
}

export function isWalkableInteriorTile(tile) {
  return FLOOR_MATERIALS.has(tile);
}

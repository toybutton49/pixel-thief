import {
  isInteriorFloorTile,
  isWallTile,
} from '../data/tileMaterials.js';

const SPECIAL_FLOORS = new Set([
  'floor_vault',
  'shadow_cover',
  'creaky_floor',
]);

const DISTRICT_FLOORS = {
  suburbs: ['floor_wood', 'floor_tile', 'floor_carpet'],
  financial: ['floor_marble', 'floor_tile', 'floor_carpet'],
  citadel: ['floor_tile', 'floor_marble', 'floor_vault'],
};

function roomFloorRegions(floor) {
  const regions = [];
  const seen = new Set();
  for (let ty = 0; ty < floor.height; ty++) {
    for (let tx = 0; tx < floor.width; tx++) {
      const startKey = `${tx},${ty}`;
      if (seen.has(startKey) || !isInteriorFloorTile(floor.tiles[ty]?.[tx])) {
        continue;
      }
      const queue = [{ tx, ty }];
      const region = [];
      seen.add(startKey);
      let head = 0;
      while (head < queue.length) {
        const current = queue[head++];
        region.push(current);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = current.tx + dx;
          const ny = current.ty + dy;
          const key = `${nx},${ny}`;
          if (seen.has(key) || !isInteriorFloorTile(floor.tiles[ny]?.[nx])) {
            continue;
          }
          seen.add(key);
          queue.push({ tx: nx, ty: ny });
        }
      }
      regions.push(region);
    }
  }
  return regions;
}

function materializeWall(wall, floor, tx, ty) {
  const touchesExterior = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(
    ([dx, dy]) => {
      const next = floor.tiles[ty + dy]?.[tx + dx];
      return (
        next === undefined ||
        next === 'void' ||
        next === 'street' ||
        next === 'sidewalk' ||
        next === 'extraction'
      );
    }
  );
  return wall === 'wall_brick' || wall === 'wall_smooth'
    ? wall
    : touchesExterior
      ? 'wall_brick'
      : 'wall_smooth';
}

export function applyArchitecturalMaterials(floor, district) {
  const palette = DISTRICT_FLOORS[district] || DISTRICT_FLOORS.suburbs;
  const regions = roomFloorRegions(floor);
  floor.materialRegions = regions.map((region, index) => {
    const hasVaultFloor = region.some(
      ({ tx, ty }) => floor.tiles[ty][tx] === 'floor_vault'
    );
    const material = hasVaultFloor
      ? 'floor_vault'
      : palette[(index + floor.index * 2) % palette.length];
    for (const { tx, ty } of region) {
      if (!SPECIAL_FLOORS.has(floor.tiles[ty][tx])) {
        floor.tiles[ty][tx] = material;
      }
    }
    return {
      id: `${floor.code}_material_${index}`,
      material,
      tileCount: region.length,
    };
  });

  for (let ty = 0; ty < floor.height; ty++) {
    for (let tx = 0; tx < floor.width; tx++) {
      const tile = floor.tiles[ty][tx];
      if (isWallTile(tile)) {
        floor.tiles[ty][tx] = materializeWall(tile, floor, tx, ty);
      }
    }
  }
  return floor;
}

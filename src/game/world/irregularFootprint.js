import { isWallTile } from '../data/tileMaterials.js';

const PROFILES = ['northwest_notch', 'northeast_notch', 'east_bay', 'courtyard'];

function wallBounds(tiles) {
  let minX = tiles[0]?.length || 0;
  let maxX = 0;
  let minY = tiles.length;
  let maxY = 0;
  for (let ty = 0; ty < tiles.length; ty++) {
    for (let tx = 0; tx < tiles[ty].length; tx++) {
      if (!isWallTile(tiles[ty][tx])) continue;
      minX = Math.min(minX, tx);
      maxX = Math.max(maxX, tx);
      minY = Math.min(minY, ty);
      maxY = Math.max(maxY, ty);
    }
  }
  return { minX, maxX, minY, maxY };
}

function fill(tiles, x1, y1, x2, y2, tile) {
  for (let ty = y1; ty <= y2; ty++) {
    for (let tx = x1; tx <= x2; tx++) {
      if (tiles[ty]?.[tx] !== undefined) tiles[ty][tx] = tile;
    }
  }
}

function cutCorner(tiles, bounds, right, rng) {
  const width = 3 + Math.floor(rng() * 2);
  const height = 3 + Math.floor(rng() * 2);
  const x1 = right ? bounds.maxX - width + 1 : bounds.minX;
  const x2 = x1 + width - 1;
  const y1 = bounds.minY;
  const y2 = y1 + height - 1;
  fill(tiles, x1, y1, x2, y2, 'void');
  fill(
    tiles,
    right ? x1 - 1 : x2 + 1,
    y1,
    right ? x1 - 1 : x2 + 1,
    y2,
    'wall'
  );
  fill(tiles, x1, y2 + 1, x2, y2 + 1, 'wall');
}

function cutEastBay(tiles, bounds, rng) {
  const width = 3 + Math.floor(rng() * 2);
  const height = 4 + Math.floor(rng() * 3);
  const y1 = Math.max(
    bounds.minY + 4,
    Math.floor((bounds.minY + bounds.maxY - height) / 2)
  );
  const x1 = bounds.maxX - width + 1;
  const y2 = Math.min(bounds.maxY - 3, y1 + height - 1);
  fill(tiles, x1, y1, bounds.maxX, y2, 'void');
  fill(tiles, x1 - 1, y1, x1 - 1, y2, 'wall');
  fill(tiles, x1, y1 - 1, bounds.maxX, y1 - 1, 'wall');
  fill(tiles, x1, y2 + 1, bounds.maxX, y2 + 1, 'wall');
}

function cutCourtyard(tiles, bounds, rng) {
  const width = 3 + Math.floor(rng() * 2);
  const height = 3 + Math.floor(rng() * 2);
  const x1 = Math.floor((bounds.minX + bounds.maxX - width) / 2);
  const y1 = Math.max(
    bounds.minY + 4,
    Math.floor((bounds.minY + bounds.maxY - height) / 2)
  );
  const x2 = x1 + width - 1;
  const y2 = y1 + height - 1;
  fill(tiles, x1, y1, x2, y2, 'void');
  fill(tiles, x1 - 1, y1 - 1, x1 - 1, y2 + 1, 'wall');
  fill(tiles, x2 + 1, y1 - 1, x2 + 1, y2 + 1, 'wall');
  fill(tiles, x1, y1 - 1, x2, y1 - 1, 'wall');
  fill(tiles, x1, y2 + 1, x2, y2 + 1, 'wall');
}

export function selectFootprintProfile(seed) {
  return PROFILES[Math.abs(seed) % PROFILES.length];
}

export function applyIrregularFootprint(floor, profile, rng) {
  const bounds = wallBounds(floor.tiles);
  if (profile === 'northwest_notch') cutCorner(floor.tiles, bounds, false, rng);
  else if (profile === 'northeast_notch') cutCorner(floor.tiles, bounds, true, rng);
  else if (profile === 'east_bay') cutEastBay(floor.tiles, bounds, rng);
  else cutCourtyard(floor.tiles, bounds, rng);
  return profile;
}

export function hasIrregularFootprint(floor) {
  const bounds = wallBounds(floor.tiles);
  for (let ty = bounds.minY; ty <= bounds.maxY; ty++) {
    for (let tx = bounds.minX; tx <= bounds.maxX; tx++) {
      if (floor.tiles[ty]?.[tx] === 'void') return true;
    }
  }
  return false;
}

import { fillTiles } from './floorBuilder.js';

export function paintExteriorStreet(tiles) {
  const width = tiles[0]?.length || 0;
  const height = tiles.length;
  const sidewalkY = height - 4;
  fillTiles(tiles, 0, sidewalkY, width - 1, sidewalkY, 'sidewalk');
  fillTiles(tiles, 0, sidewalkY + 1, width - 1, height - 1, 'street');
  fillTiles(
    tiles,
    2,
    sidewalkY + 1,
    5,
    Math.min(height - 1, sidewalkY + 2),
    'extraction'
  );
}

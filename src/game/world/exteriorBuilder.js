import { fillTiles } from './floorBuilder.js';

export function paintExteriorStreet(tiles) {
  fillTiles(tiles, 0, 18, 29, 18, 'sidewalk');
  fillTiles(tiles, 0, 19, 29, 21, 'street');
  fillTiles(tiles, 2, 19, 5, 20, 'extraction');
}

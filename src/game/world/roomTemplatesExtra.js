import {
  carveRoom,
  drawWallBox,
  fillTiles,
  setTileSafe,
} from './floorBuilder.js';

/**
 * Additional procedural building archetypes (#7 Clocktower Gallery and #8 Velvet Speakeasy).
 * Keeps roomTemplates.js well under the 500-line ceiling while expanding Robintown variety.
 */

function paintExteriorStreet(tiles) {
  fillTiles(tiles, 0, 18, 29, 21, 'street');
  fillTiles(tiles, 2, 19, 5, 20, 'extraction');
}

export function buildClocktowerGallery(tiles, isGround, base, accent, rng) {
  carveRoom(tiles, 3, 3, 26, 17, base, true);

  // Grand central exhibition rotunda with marble skylight inlay
  fillTiles(tiles, 10, 5, 19, 14, 'floor_marble');
  fillTiles(tiles, 12, 7, 17, 12, accent);

  // Flanking wing walls forming east/west art galleries + north clockworks hall
  fillTiles(tiles, 9, 3, 9, 17, 'wall');
  fillTiles(tiles, 20, 3, 20, 17, 'wall');
  fillTiles(tiles, 9, 6, 20, 6, 'wall');

  setTileSafe(tiles, 9, 10, 'door_open');
  setTileSafe(tiles, 9, 15, 'door_closed');
  setTileSafe(tiles, 20, 10, isGround ? 'door_closed' : 'door_locked');
  setTileSafe(tiles, 20, 15, 'door_open');
  setTileSafe(tiles, 14, 6, isGround ? 'door_closed' : 'door_locked');
  setTileSafe(tiles, 15, 6, 'door_open');

  if (isGround) {
    paintExteriorStreet(tiles);
    setTileSafe(tiles, 14, 17, 'door_open');
    setTileSafe(tiles, 15, 17, 'door_open');
    setTileSafe(tiles, 24, 17, 'door_locked');
  }

  fillTiles(tiles, 4, 12, 5, 13, 'shadow_cover');
  fillTiles(tiles, 24, 7, 25, 8, 'shadow_cover');
  if (rng() > 0.3) {
    setTileSafe(tiles, 11, 13, 'creaky_floor');
    setTileSafe(tiles, 18, 8, 'creaky_floor');
  }

  return {
    stairMain: { tx: 5, ty: 5 },
    stairService: { tx: 24, ty: 15 },
    primaryAnchor: { tx: 15, ty: 4 },
    sideAnchor: { tx: 23, ty: 5 },
    bonusSafes: [{ tx: 6, ty: 14 }, { tx: 23, ty: 11 }],
    panels: {
      fuse: { tx: 4, ty: 15 },
      alarm: { tx: 11, ty: 4 },
      cctv: { tx: 22, ty: 14 },
    },
    ventPair: [{ tx: 7, ty: 8 }, { tx: 22, ty: 8 }],
    medkitSpot: { tx: 4, ty: 9 },
    hidingSpots: [
      { tx: 4, ty: 11, kind: 'hiding_cabinet', label: 'Curator Closet' },
      { tx: 11, ty: 15, kind: 'hiding_curtain', label: 'Gallery Drape' },
      { tx: 18, ty: 15, kind: 'hiding_desk', label: 'Docent Podium' },
      { tx: 25, ty: 11, kind: 'hiding_cabinet', label: 'East Archive Locker' },
    ],
    patrolLoops: [
      [{ tx: 11, ty: 8 }, { tx: 18, ty: 8 }, { tx: 18, ty: 14 }, { tx: 11, ty: 14 }],
      [{ tx: 5, ty: 7 }, { tx: 7, ty: 7 }, { tx: 7, ty: 15 }, { tx: 5, ty: 15 }],
      [{ tx: 22, ty: 6 }, { tx: 24, ty: 6 }, { tx: 24, ty: 13 }, { tx: 22, ty: 13 }],
    ],
    hazardAnchors: [
      { tx: 15, ty: 7, kind: 'camera', angle: Math.PI / 2 },
      { tx: 14, ty: 12, kind: 'laser', orient: 'h' },
      { tx: 18, ty: 11, kind: 'motion_sensor' },
      { tx: 7, ty: 10, kind: 'pressure_plate' },
      { tx: 22, ty: 10, kind: 'tripwire' },
    ],
    cashSpots: [
      { tx: 6, ty: 11 }, { tx: 13, ty: 10 }, { tx: 17, ty: 10 },
      { tx: 23, ty: 9 }, { tx: 18, ty: 4 },
    ],
    keycardSpot: { tx: 12, ty: 15 },
    decorProps: [
      { tx: 14, ty: 10, kind: 'fountain' },
      { tx: 11, ty: 7, kind: 'statue' },
      { tx: 18, ty: 7, kind: 'statue' },
      { tx: 6, ty: 6, kind: 'display_case' },
      { tx: 24, ty: 6, kind: 'display_case' },
      { tx: 4, ty: 4, kind: 'bookshelf' },
      { tx: 25, ty: 4, kind: 'plant' },
      { tx: 12, ty: 16, kind: 'plant' },
    ],
  };
}

export function buildSpeakeasyClub(tiles, isGround, base, accent, rng) {
  carveRoom(tiles, 3, 3, 26, 17, base, true);

  // Front velvet lounge carpet + secret backroom vault office
  fillTiles(tiles, 5, 11, 24, 16, accent);
  drawWallBox(tiles, 3, 3, 14, 9);
  fillTiles(tiles, 4, 4, 13, 8, 'floor_vault');
  fillTiles(tiles, 14, 3, 14, 10, 'wall');
  fillTiles(tiles, 14, 10, 26, 10, 'wall');

  setTileSafe(tiles, 8, 9, isGround ? 'door_locked' : 'door_locked');
  setTileSafe(tiles, 14, 6, 'door_closed');
  setTileSafe(tiles, 19, 10, 'door_open');
  setTileSafe(tiles, 24, 10, 'door_closed');

  if (isGround) {
    paintExteriorStreet(tiles);
    setTileSafe(tiles, 11, 17, 'door_open');
    setTileSafe(tiles, 21, 17, 'door_closed');
  }

  fillTiles(tiles, 4, 13, 5, 15, 'shadow_cover');
  fillTiles(tiles, 24, 5, 25, 6, 'shadow_cover');
  if (rng() > 0.3) {
    setTileSafe(tiles, 15, 12, 'creaky_floor');
    setTileSafe(tiles, 18, 6, 'creaky_floor');
  }

  return {
    stairMain: { tx: 24, ty: 15 },
    stairService: { tx: 16, ty: 4 },
    primaryAnchor: { tx: 6, ty: 5 },
    sideAnchor: { tx: 23, ty: 5 },
    bonusSafes: [{ tx: 11, ty: 5 }, { tx: 5, ty: 11 }],
    panels: {
      fuse: { tx: 4, ty: 16 },
      alarm: { tx: 17, ty: 8 },
      cctv: { tx: 22, ty: 14 },
    },
    ventPair: [{ tx: 5, ty: 12 }, { tx: 5, ty: 7 }],
    medkitSpot: { tx: 25, ty: 12 },
    hidingSpots: [
      { tx: 7, ty: 15, kind: 'hiding_curtain', label: 'Stage Velvet Drape' },
      { tx: 15, ty: 14, kind: 'hiding_desk', label: 'Mahogany Bar' },
      { tx: 21, ty: 8, kind: 'hiding_cabinet', label: 'Cellar Liquor Locker' },
      { tx: 12, ty: 7, kind: 'hiding_cabinet', label: 'Boss Armoire' },
    ],
    patrolLoops: [
      [{ tx: 8, ty: 12 }, { tx: 21, ty: 12 }, { tx: 21, ty: 15 }, { tx: 8, ty: 15 }],
      [{ tx: 16, ty: 6 }, { tx: 23, ty: 6 }, { tx: 23, ty: 8 }, { tx: 16, ty: 8 }],
      [{ tx: 5, ty: 6 }, { tx: 12, ty: 6 }, { tx: 12, ty: 8 }, { tx: 5, ty: 8 }],
    ],
    hazardAnchors: [
      { tx: 13, ty: 11, kind: 'camera', angle: Math.PI / 2 },
      { tx: 16, ty: 7, kind: 'laser', orient: 'v' },
      { tx: 10, ty: 7, kind: 'motion_sensor' },
      { tx: 19, ty: 12, kind: 'pressure_plate' },
      { tx: 23, ty: 7, kind: 'tripwire' },
    ],
    cashSpots: [
      { tx: 10, ty: 14 }, { tx: 18, ty: 14 }, { tx: 20, ty: 6 },
      { tx: 9, ty: 5 }, { tx: 17, ty: 5 },
    ],
    keycardSpot: { tx: 20, ty: 14 },
    decorProps: [
      { tx: 12, ty: 11, kind: 'fireplace' },
      { tx: 8, ty: 13, kind: 'dining_table' },
      { tx: 17, ty: 13, kind: 'dining_table' },
      { tx: 4, ty: 4, kind: 'crate_stack' },
      { tx: 25, ty: 4, kind: 'bookshelf' },
      { tx: 10, ty: 16, kind: 'sofa' },
      { tx: 22, ty: 11, kind: 'plant' },
      { tx: 15, ty: 11, kind: 'plant' },
    ],
  };
}

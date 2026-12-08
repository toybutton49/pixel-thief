import {
  carveRoom,
  drawWallBox,
  fillTiles,
  setTileSafe,
} from './floorBuilder.js';

/**
 * Additional procedural Robintown venue layouts:
 * High-Street Storefront, Clockwork Pawnshop, and Harbor Cargo Docks.
 */

function paintExteriorStreet(tiles) {
  fillTiles(tiles, 0, 18, 29, 21, 'street');
  fillTiles(tiles, 2, 19, 5, 20, 'extraction');
}

export function buildHighStreetStorefront(tiles, isGround, base, accent, rng) {
  // Wide front retail showroom + rear stockroom + east manager office
  carveRoom(tiles, 3, 3, 26, 17, base, true);
  fillTiles(tiles, 4, 11, 25, 16, 'floor_marble');
  fillTiles(tiles, 10, 12, 19, 15, accent);

  // Rear partition separating showroom from backroom + counting office
  fillTiles(tiles, 3, 10, 26, 10, 'wall');
  fillTiles(tiles, 17, 3, 17, 10, 'wall');
  fillTiles(tiles, 9, 3, 9, 10, 'wall');

  setTileSafe(tiles, 6, 10, 'door_closed');
  setTileSafe(tiles, 13, 10, 'door_open');
  setTileSafe(tiles, 22, 10, isGround ? 'door_closed' : 'door_locked');
  setTileSafe(tiles, 9, 6, 'door_open');
  setTileSafe(tiles, 17, 6, 'door_locked');

  if (isGround) {
    paintExteriorStreet(tiles);
    setTileSafe(tiles, 14, 17, 'door_open');
    setTileSafe(tiles, 15, 17, 'door_open');
    setTileSafe(tiles, 24, 17, 'door_locked');
  }

  fillTiles(tiles, 4, 12, 5, 13, 'shadow_cover');
  fillTiles(tiles, 24, 4, 25, 5, 'shadow_cover');
  if (rng() > 0.35) {
    setTileSafe(tiles, 12, 14, 'creaky_floor');
    setTileSafe(tiles, 13, 6, 'creaky_floor');
  }

  return {
    stairMain: { tx: 5, ty: 5 },
    stairService: { tx: 24, ty: 15 },
    primaryAnchor: { tx: 21, ty: 5 },
    sideAnchor: { tx: 13, ty: 5 },
    bonusSafes: [{ tx: 6, ty: 14 }, { tx: 19, ty: 13 }],
    panels: {
      fuse: { tx: 4, ty: 8 },
      alarm: { tx: 15, ty: 8 },
      cctv: { tx: 20, ty: 8 },
    },
    ventPair: [{ tx: 7, ty: 15 }, { tx: 19, ty: 4 }],
    medkitSpot: { tx: 11, ty: 4 },
    hidingSpots: [
      { tx: 4, ty: 15, kind: 'hiding_curtain', label: 'Fitting Room Curtain' },
      { tx: 15, ty: 12, kind: 'hiding_desk', label: 'Jewelry Counter' },
      { tx: 11, ty: 8, kind: 'hiding_cabinet', label: 'Stockroom Locker' },
      { tx: 25, ty: 8, kind: 'hiding_cabinet', label: 'Manager Wardrobe' },
    ],
    patrolLoops: [
      [{ tx: 7, ty: 12 }, { tx: 22, ty: 12 }, { tx: 22, ty: 15 }, { tx: 7, ty: 15 }],
      [{ tx: 11, ty: 5 }, { tx: 15, ty: 5 }, { tx: 15, ty: 8 }, { tx: 11, ty: 8 }],
      [{ tx: 19, ty: 5 }, { tx: 24, ty: 5 }, { tx: 24, ty: 8 }, { tx: 19, ty: 8 }],
    ],
    hazardAnchors: [
      { tx: 14, ty: 11, kind: 'camera', angle: Math.PI / 2 },
      { tx: 17, ty: 8, kind: 'laser', orient: 'h' },
      { tx: 11, ty: 13, kind: 'motion_sensor' },
      { tx: 20, ty: 13, kind: 'pressure_plate' },
      { tx: 13, ty: 7, kind: 'tripwire' },
    ],
    cashSpots: [
      { tx: 8, ty: 13 }, { tx: 17, ty: 14 }, { tx: 21, ty: 12 },
      { tx: 12, ty: 7 }, { tx: 22, ty: 6 },
    ],
    keycardSpot: { tx: 14, ty: 8 },
    decorProps: [
      { tx: 8, ty: 11, kind: 'display_case' },
      { tx: 12, ty: 11, kind: 'display_case' },
      { tx: 18, ty: 11, kind: 'display_case' },
      { tx: 22, ty: 11, kind: 'display_case' },
      { tx: 4, ty: 4, kind: 'crate_stack' },
      { tx: 25, ty: 12, kind: 'plant' },
      { tx: 18, ty: 4, kind: 'desk' },
    ],
  };
}

export function buildPawnExchange(tiles, isGround, base, accent, rng) {
  // Compact L-shaped storefront + fenced appraisal room + fortified corner vault
  carveRoom(tiles, 4, 3, 25, 17, base, true);
  fillTiles(tiles, 5, 11, 18, 16, accent);
  drawWallBox(tiles, 4, 3, 13, 9);
  fillTiles(tiles, 5, 4, 12, 8, 'floor_vault');

  fillTiles(tiles, 18, 3, 18, 17, 'wall');
  fillTiles(tiles, 13, 9, 25, 9, 'wall');

  setTileSafe(tiles, 9, 9, 'door_locked');
  setTileSafe(tiles, 13, 6, isGround ? 'door_closed' : 'door_locked');
  setTileSafe(tiles, 18, 13, 'door_open');
  setTileSafe(tiles, 18, 6, 'door_closed');
  setTileSafe(tiles, 21, 9, 'door_open');

  if (isGround) {
    paintExteriorStreet(tiles);
    setTileSafe(tiles, 10, 17, 'door_open');
    setTileSafe(tiles, 22, 17, 'door_closed');
  }

  fillTiles(tiles, 5, 14, 6, 15, 'shadow_cover');
  fillTiles(tiles, 23, 11, 24, 12, 'shadow_cover');
  if (rng() > 0.3) {
    setTileSafe(tiles, 14, 12, 'creaky_floor');
    setTileSafe(tiles, 15, 5, 'creaky_floor');
  }

  return {
    stairMain: { tx: 23, ty: 15 },
    stairService: { tx: 15, ty: 4 },
    primaryAnchor: { tx: 7, ty: 5 },
    sideAnchor: { tx: 22, ty: 5 },
    bonusSafes: [{ tx: 11, ty: 6 }, { tx: 20, ty: 14 }],
    panels: {
      fuse: { tx: 5, ty: 11 },
      alarm: { tx: 15, ty: 7 },
      cctv: { tx: 20, ty: 11 },
    },
    ventPair: [{ tx: 6, ty: 12 }, { tx: 6, ty: 7 }],
    medkitSpot: { tx: 24, ty: 7 },
    hidingSpots: [
      { tx: 8, ty: 15, kind: 'hiding_desk', label: 'Pawn Counter' },
      { tx: 16, ty: 15, kind: 'hiding_curtain', label: 'Backroom Drape' },
      { tx: 24, ty: 4, kind: 'hiding_cabinet', label: 'Appraiser Locker' },
      { tx: 11, ty: 7, kind: 'hiding_cabinet', label: 'Vault Rack' },
    ],
    patrolLoops: [
      [{ tx: 8, ty: 11 }, { tx: 16, ty: 11 }, { tx: 16, ty: 15 }, { tx: 8, ty: 15 }],
      [{ tx: 20, ty: 11 }, { tx: 23, ty: 11 }, { tx: 23, ty: 14 }, { tx: 20, ty: 14 }],
      [{ tx: 15, ty: 5 }, { tx: 23, ty: 5 }, { tx: 23, ty: 7 }, { tx: 15, ty: 7 }],
    ],
    hazardAnchors: [
      { tx: 12, ty: 11, kind: 'camera', angle: Math.PI / 2 },
      { tx: 15, ty: 6, kind: 'laser', orient: 'v' },
      { tx: 21, ty: 12, kind: 'motion_sensor' },
      { tx: 10, ty: 13, kind: 'pressure_plate' },
      { tx: 21, ty: 6, kind: 'tripwire' },
    ],
    cashSpots: [
      { tx: 7, ty: 12 }, { tx: 14, ty: 14 }, { tx: 21, ty: 13 },
      { tx: 16, ty: 6 }, { tx: 9, ty: 6 },
    ],
    keycardSpot: { tx: 15, ty: 13 },
    decorProps: [
      { tx: 11, ty: 11, kind: 'display_case' },
      { tx: 14, ty: 11, kind: 'display_case' },
      { tx: 5, ty: 4, kind: 'crate_stack' },
      { tx: 24, ty: 14, kind: 'crate_stack' },
      { tx: 19, ty: 4, kind: 'bookshelf' },
      { tx: 12, ty: 15, kind: 'plant' },
    ],
  };
}

export function buildHarborDocks(tiles, isGround, base, accent, rng) {
  // Long industrial dockside cargo warehouse with 3 shipping bays & customs mezzanine
  carveRoom(tiles, 2, 4, 27, 17, 'floor_vault', true);
  fillTiles(tiles, 4, 12, 25, 16, base);
  fillTiles(tiles, 19, 5, 26, 10, accent);

  // Cargo bay dividers + northeast customs vault office
  fillTiles(tiles, 10, 4, 10, 12, 'wall');
  fillTiles(tiles, 18, 4, 18, 12, 'wall');
  fillTiles(tiles, 18, 11, 27, 11, 'wall');
  fillTiles(tiles, 2, 11, 6, 11, 'wall');

  setTileSafe(tiles, 10, 8, 'door_open');
  setTileSafe(tiles, 18, 7, isGround ? 'door_closed' : 'door_locked');
  setTileSafe(tiles, 22, 11, isGround ? 'door_open' : 'door_locked');
  setTileSafe(tiles, 4, 11, 'door_closed');

  if (isGround) {
    paintExteriorStreet(tiles);
    setTileSafe(tiles, 8, 17, 'door_open');
    setTileSafe(tiles, 14, 17, 'door_open');
    setTileSafe(tiles, 23, 17, 'door_locked');
  }

  fillTiles(tiles, 3, 6, 4, 8, 'shadow_cover');
  fillTiles(tiles, 12, 5, 13, 6, 'shadow_cover');
  fillTiles(tiles, 25, 13, 26, 14, 'shadow_cover');
  if (rng() > 0.3) {
    setTileSafe(tiles, 14, 13, 'creaky_floor');
    setTileSafe(tiles, 8, 9, 'creaky_floor');
  }

  return {
    stairMain: { tx: 4, ty: 15 },
    stairService: { tx: 25, ty: 6 },
    primaryAnchor: { tx: 22, ty: 7 },
    sideAnchor: { tx: 6, ty: 6 },
    bonusSafes: [{ tx: 14, ty: 6 }, { tx: 21, ty: 14 }],
    panels: {
      fuse: { tx: 3, ty: 13 },
      alarm: { tx: 12, ty: 10 },
      cctv: { tx: 20, ty: 9 },
    },
    ventPair: [{ tx: 8, ty: 14 }, { tx: 20, ty: 5 }],
    medkitSpot: { tx: 16, ty: 15 },
    hidingSpots: [
      { tx: 3, ty: 9, kind: 'hiding_cabinet', label: 'Shipping Locker' },
      { tx: 12, ty: 15, kind: 'hiding_desk', label: 'Dockmaster Desk' },
      { tx: 17, ty: 9, kind: 'hiding_curtain', label: 'Cargo Tarp' },
      { tx: 26, ty: 9, kind: 'hiding_cabinet', label: 'Customs Cabinet' },
    ],
    patrolLoops: [
      [{ tx: 6, ty: 13 }, { tx: 22, ty: 13 }, { tx: 22, ty: 15 }, { tx: 6, ty: 15 }],
      [{ tx: 5, ty: 6 }, { tx: 8, ty: 6 }, { tx: 8, ty: 10 }, { tx: 5, ty: 10 }],
      [{ tx: 12, ty: 7 }, { tx: 16, ty: 7 }, { tx: 16, ty: 11 }, { tx: 12, ty: 11 }],
    ],
    hazardAnchors: [
      { tx: 14, ty: 12, kind: 'camera', angle: Math.PI / 2 },
      { tx: 10, ty: 10, kind: 'laser', orient: 'h' },
      { tx: 15, ty: 8, kind: 'motion_sensor' },
      { tx: 21, ty: 13, kind: 'pressure_plate' },
      { tx: 7, ty: 8, kind: 'tripwire' },
    ],
    cashSpots: [
      { tx: 7, ty: 14 }, { tx: 16, ty: 13 }, { tx: 23, ty: 14 },
      { tx: 7, ty: 5 }, { tx: 15, ty: 5 },
    ],
    keycardSpot: { tx: 13, ty: 14 },
    decorProps: [
      { tx: 3, ty: 5, kind: 'crate_stack' },
      { tx: 8, ty: 5, kind: 'crate_stack' },
      { tx: 11, ty: 5, kind: 'crate_stack' },
      { tx: 16, ty: 5, kind: 'crate_stack' },
      { tx: 19, ty: 12, kind: 'crate_stack' },
      { tx: 26, ty: 5, kind: 'desk' },
      { tx: 11, ty: 14, kind: 'lamp' },
    ],
  };
}

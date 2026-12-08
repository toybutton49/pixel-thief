import { GAME_CONFIG } from '../data/gameConfig.js';
import {
  accentFloorForDistrict,
  baseFloorForDistrict,
  carveRoom,
  drawWallBox,
  fillTiles,
  setTileSafe,
} from './floorBuilder.js';
import { buildBspProceduralFloor } from './proceduralArchitect.js';
import { scaleTemplateTilesAndLayout } from './templateScaler.js';
import { buildClocktowerGallery, buildSpeakeasyClub } from './roomTemplatesExtra.js';
import {
  buildHarborDocks,
  buildHighStreetStorefront,
  buildPawnExchange,
} from './venueLayouts.js';
import { paintExteriorStreet } from './exteriorBuilder.js';

/**
 * Robintown building layout dispatcher: 8 crafted architectural archetypes plus
 * 4 seed-partitioned BSP procedural architects on a 30x22 grid.
 * Each archetype defines unique silhouettes, room divisions, doorways, stair links,
 * patrol loops, hiding nooks, security mounts, and objective anchors.
 */

function buildCourtyardWings(tiles, isGround, base, accent, rng) {
  carveRoom(tiles, 3, 3, 26, 17, base, true);
  fillTiles(tiles, 13, 6, 16, 15, accent);

  fillTiles(tiles, 10, 3, 10, 17, 'wall');
  fillTiles(tiles, 19, 3, 19, 17, 'wall');
  fillTiles(tiles, 3, 10, 10, 10, 'wall');
  fillTiles(tiles, 19, 10, 26, 10, 'wall');

  setTileSafe(tiles, 10, 6, 'door_closed');
  setTileSafe(tiles, 10, 13, 'door_open');
  setTileSafe(tiles, 19, 6, isGround ? 'door_closed' : 'door_locked');
  setTileSafe(tiles, 19, 13, 'door_open');
  setTileSafe(tiles, 6, 10, isGround ? 'door_open' : 'door_locked');
  setTileSafe(tiles, 23, 10, 'door_closed');

  if (isGround) {
    paintExteriorStreet(tiles);
    setTileSafe(tiles, 14, 17, 'door_open');
    setTileSafe(tiles, 15, 17, 'door_open');
    setTileSafe(tiles, 6, 17, 'door_locked');
  }

  fillTiles(tiles, 4, 8, 5, 9, 'shadow_cover');
  fillTiles(tiles, 24, 11, 25, 12, 'shadow_cover');
  if (rng() > 0.35) {
    setTileSafe(tiles, 12, 11, 'creaky_floor');
    setTileSafe(tiles, 17, 8, 'creaky_floor');
  }

  return {
    stairMain: { tx: 14, ty: 5 },
    stairService: { tx: 24, ty: 15 },
    primaryAnchor: { tx: 6, ty: 5 },
    sideAnchor: { tx: 23, ty: 5 },
    bonusSafes: [{ tx: 23, ty: 14 }, { tx: 6, ty: 14 }],
    panels: {
      fuse: { tx: 4, ty: 15 },
      alarm: { tx: 12, ty: 5 },
      cctv: { tx: 17, ty: 15 },
    },
    hidingSpots: [
      { tx: 4, ty: 12, kind: 'hiding_cabinet', label: 'Oak Wardrobe' },
      { tx: 11, ty: 15, kind: 'hiding_curtain', label: 'Velvet Drape' },
      { tx: 21, ty: 11, kind: 'hiding_desk', label: 'Reception Desk' },
      { tx: 8, ty: 5, kind: 'hiding_cabinet', label: 'Study Closet' },
    ],
    patrolLoops: [
      [{ tx: 12, ty: 7 }, { tx: 17, ty: 7 }, { tx: 17, ty: 15 }, { tx: 12, ty: 15 }],
      [{ tx: 5, ty: 12 }, { tx: 8, ty: 12 }, { tx: 8, ty: 15 }, { tx: 5, ty: 15 }],
      [{ tx: 21, ty: 6 }, { tx: 24, ty: 6 }, { tx: 24, ty: 8 }, { tx: 21, ty: 8 }],
    ],
    hazardAnchors: [
      { tx: 15, ty: 7, kind: 'camera', angle: Math.PI / 2 },
      { tx: 10, ty: 8, kind: 'laser', orient: 'h' },
      { tx: 22, ty: 12, kind: 'motion_sensor' },
      { tx: 15, ty: 12, kind: 'pressure_plate' },
      { tx: 8, ty: 7, kind: 'tripwire' },
    ],
    cashSpots: [
      { tx: 5, ty: 14 }, { tx: 16, ty: 13 }, { tx: 22, ty: 15 },
      { tx: 8, ty: 7 }, { tx: 21, ty: 7 },
    ],
    keycardSpot: { tx: 22, ty: 12 },
    decorProps: [
      { tx: 11, ty: 11, kind: 'plant' }, { tx: 18, ty: 11, kind: 'plant' },
      { tx: 4, ty: 4, kind: 'bookshelf' }, { tx: 25, ty: 4, kind: 'bookshelf' },
      { tx: 7, ty: 12, kind: 'sofa' }, { tx: 24, ty: 12, kind: 'desk' },
    ],
  };
}

function buildSplitCorridor(tiles, isGround, base, accent, rng) {
  carveRoom(tiles, 3, 3, 26, 17, base, true);
  fillTiles(tiles, 5, 13, 24, 16, accent);

  drawWallBox(tiles, 10, 6, 19, 12);
  fillTiles(tiles, 11, 7, 18, 11, base === 'floor_wood' ? 'floor_marble' : 'floor_vault');
  fillTiles(tiles, 3, 12, 10, 12, 'wall');
  fillTiles(tiles, 19, 12, 26, 12, 'wall');

  setTileSafe(tiles, 7, 12, 'door_open');
  setTileSafe(tiles, 22, 12, 'door_closed');
  setTileSafe(tiles, 10, 9, isGround ? 'door_closed' : 'door_locked');
  setTileSafe(tiles, 19, 9, 'door_closed');
  setTileSafe(tiles, 14, 6, isGround ? 'door_open' : 'door_locked');

  if (isGround) {
    paintExteriorStreet(tiles);
    setTileSafe(tiles, 8, 17, 'door_open');
    setTileSafe(tiles, 21, 17, 'door_closed');
  }

  fillTiles(tiles, 4, 7, 5, 8, 'shadow_cover');
  fillTiles(tiles, 24, 7, 25, 8, 'shadow_cover');
  if (rng() > 0.3) {
    setTileSafe(tiles, 14, 4, 'creaky_floor');
    setTileSafe(tiles, 7, 9, 'creaky_floor');
  }

  return {
    stairMain: { tx: 5, ty: 5 },
    stairService: { tx: 24, ty: 5 },
    primaryAnchor: { tx: 14, ty: 9 },
    sideAnchor: { tx: 23, ty: 14 },
    bonusSafes: [{ tx: 17, ty: 8 }, { tx: 5, ty: 15 }],
    panels: {
      fuse: { tx: 4, ty: 14 },
      alarm: { tx: 12, ty: 4 },
      cctv: { tx: 18, ty: 14 },
    },
    hidingSpots: [
      { tx: 4, ty: 10, kind: 'hiding_cabinet', label: 'Hall Locker' },
      { tx: 13, ty: 15, kind: 'hiding_desk', label: 'Teller Counter' },
      { tx: 25, ty: 10, kind: 'hiding_curtain', label: 'Alcove Curtain' },
      { tx: 12, ty: 10, kind: 'hiding_cabinet', label: 'Vault Cabinet' },
    ],
    patrolLoops: [
      [{ tx: 7, ty: 5 }, { tx: 22, ty: 5 }, { tx: 22, ty: 10 }, { tx: 22, ty: 5 }],
      [{ tx: 6, ty: 14 }, { tx: 16, ty: 14 }, { tx: 22, ty: 14 }, { tx: 12, ty: 14 }],
      [{ tx: 12, ty: 8 }, { tx: 17, ty: 8 }, { tx: 17, ty: 10 }, { tx: 12, ty: 10 }],
    ],
    hazardAnchors: [
      { tx: 15, ty: 14, kind: 'camera', angle: Math.PI },
      { tx: 7, ty: 8, kind: 'laser', orient: 'v' },
      { tx: 16, ty: 5, kind: 'motion_sensor' },
      { tx: 22, ty: 8, kind: 'pressure_plate' },
      { tx: 13, ty: 10, kind: 'tripwire' },
    ],
    cashSpots: [
      { tx: 9, ty: 14 }, { tx: 20, ty: 14 }, { tx: 8, ty: 5 },
      { tx: 21, ty: 10 }, { tx: 16, ty: 10 },
    ],
    keycardSpot: { tx: 8, ty: 14 },
    decorProps: [
      { tx: 4, ty: 16, kind: 'plant' }, { tx: 25, ty: 16, kind: 'plant' },
      { tx: 11, ty: 13, kind: 'desk' }, { tx: 18, ty: 13, kind: 'desk' },
      { tx: 9, ty: 4, kind: 'bookshelf' }, { tx: 20, ty: 4, kind: 'bookshelf' },
    ],
  };
}

function buildVaultRing(tiles, isGround, base, accent, rng) {
  carveRoom(tiles, 3, 3, 26, 17, base, true);
  fillTiles(tiles, 5, 5, 24, 15, accent);
  fillTiles(tiles, 7, 6, 22, 14, base);

  drawWallBox(tiles, 10, 7, 19, 13);
  fillTiles(tiles, 11, 8, 18, 12, 'floor_vault');
  setTileSafe(tiles, 14, 13, 'door_locked');
  setTileSafe(tiles, 15, 7, isGround ? 'door_closed' : 'door_locked');

  fillTiles(tiles, 8, 3, 8, 6, 'wall');
  setTileSafe(tiles, 8, 5, 'door_open');
  fillTiles(tiles, 21, 14, 21, 17, 'wall');
  setTileSafe(tiles, 21, 15, 'door_closed');

  if (isGround) {
    paintExteriorStreet(tiles);
    setTileSafe(tiles, 14, 17, 'door_open');
    setTileSafe(tiles, 24, 17, 'door_locked');
  }

  fillTiles(tiles, 4, 9, 5, 11, 'shadow_cover');
  fillTiles(tiles, 24, 9, 25, 11, 'shadow_cover');
  if (rng() > 0.3) {
    setTileSafe(tiles, 12, 15, 'creaky_floor');
    setTileSafe(tiles, 22, 7, 'creaky_floor');
  }

  return {
    stairMain: { tx: 5, ty: 15 },
    stairService: { tx: 24, ty: 5 },
    primaryAnchor: { tx: 14, ty: 10 },
    sideAnchor: { tx: 5, ty: 5 },
    bonusSafes: [{ tx: 17, ty: 9 }, { tx: 24, ty: 15 }],
    panels: {
      fuse: { tx: 4, ty: 12 },
      alarm: { tx: 12, ty: 5 },
      cctv: { tx: 23, ty: 13 },
    },
    hidingSpots: [
      { tx: 4, ty: 8, kind: 'hiding_cabinet', label: 'Security Locker' },
      { tx: 17, ty: 15, kind: 'hiding_desk', label: 'Guard Booth' },
      { tx: 25, ty: 8, kind: 'hiding_curtain', label: 'Pillar Drape' },
      { tx: 11, ty: 11, kind: 'hiding_cabinet', label: 'Safe Locker' },
    ],
    patrolLoops: [
      [{ tx: 7, ty: 5 }, { tx: 22, ty: 5 }, { tx: 22, ty: 15 }, { tx: 7, ty: 15 }],
      [{ tx: 22, ty: 14 }, { tx: 22, ty: 6 }, { tx: 12, ty: 6 }, { tx: 22, ty: 6 }],
      [{ tx: 12, ty: 9 }, { tx: 17, ty: 9 }, { tx: 17, ty: 11 }, { tx: 12, ty: 11 }],
    ],
    hazardAnchors: [
      { tx: 19, ty: 5, kind: 'camera', angle: Math.PI * 0.75 },
      { tx: 8, ty: 10, kind: 'laser', orient: 'h' },
      { tx: 15, ty: 15, kind: 'motion_sensor' },
      { tx: 14, ty: 8, kind: 'pressure_plate' },
      { tx: 22, ty: 10, kind: 'tripwire' },
    ],
    cashSpots: [
      { tx: 9, ty: 15 }, { tx: 19, ty: 15 }, { tx: 6, ty: 7 },
      { tx: 23, ty: 7 }, { tx: 16, ty: 11 },
    ],
    keycardSpot: { tx: 7, ty: 5 },
    decorProps: [
      { tx: 11, ty: 4, kind: 'plant' }, { tx: 18, ty: 4, kind: 'plant' },
      { tx: 4, ty: 4, kind: 'bookshelf' }, { tx: 25, ty: 4, kind: 'desk' },
      { tx: 10, ty: 16, kind: 'sofa' }, { tx: 19, ty: 16, kind: 'plant' },
    ],
  };
}

function buildLWingManor(tiles, isGround, base, accent, rng) {
  carveRoom(tiles, 3, 3, 17, 17, base, true);
  carveRoom(tiles, 16, 10, 26, 17, accent, true);
  fillTiles(tiles, 16, 11, 17, 16, base);

  fillTiles(tiles, 3, 9, 17, 9, 'wall');
  setTileSafe(tiles, 7, 9, isGround ? 'door_open' : 'door_locked');
  setTileSafe(tiles, 14, 9, 'door_closed');

  fillTiles(tiles, 10, 3, 10, 9, 'wall');
  setTileSafe(tiles, 10, 6, 'door_closed');

  if (isGround) {
    paintExteriorStreet(tiles);
    setTileSafe(tiles, 9, 17, 'door_open');
    setTileSafe(tiles, 21, 17, 'door_locked');
  }

  fillTiles(tiles, 4, 13, 5, 14, 'shadow_cover');
  fillTiles(tiles, 24, 11, 25, 12, 'shadow_cover');
  if (rng() > 0.3) {
    setTileSafe(tiles, 12, 13, 'creaky_floor');
    setTileSafe(tiles, 13, 6, 'creaky_floor');
  }

  return {
    stairMain: { tx: 5, ty: 11 },
    stairService: { tx: 24, ty: 13 },
    primaryAnchor: { tx: 6, ty: 5 },
    sideAnchor: { tx: 23, ty: 15 },
    bonusSafes: [{ tx: 15, ty: 5 }, { tx: 19, ty: 12 }],
    panels: {
      fuse: { tx: 4, ty: 15 },
      alarm: { tx: 12, ty: 11 },
      cctv: { tx: 20, ty: 15 },
    },
    hidingSpots: [
      { tx: 4, ty: 7, kind: 'hiding_cabinet', label: 'Library Wardrobe' },
      { tx: 15, ty: 15, kind: 'hiding_desk', label: 'Study Desk' },
      { tx: 25, ty: 15, kind: 'hiding_curtain', label: 'Conservatory Drape' },
      { tx: 15, ty: 7, kind: 'hiding_cabinet', label: 'East Armoire' },
    ],
    patrolLoops: [
      [{ tx: 7, ty: 12 }, { tx: 16, ty: 12 }, { tx: 22, ty: 12 }, { tx: 16, ty: 15 }],
      [{ tx: 6, ty: 7 }, { tx: 9, ty: 7 }, { tx: 9, ty: 5 }, { tx: 6, ty: 5 }],
      [{ tx: 12, ty: 5 }, { tx: 15, ty: 5 }, { tx: 15, ty: 7 }, { tx: 12, ty: 7 }],
    ],
    hazardAnchors: [
      { tx: 16, ty: 11, kind: 'camera', angle: Math.PI * 0.75 },
      { tx: 11, ty: 13, kind: 'laser', orient: 'v' },
      { tx: 20, ty: 13, kind: 'motion_sensor' },
      { tx: 8, ty: 11, kind: 'pressure_plate' },
      { tx: 13, ty: 7, kind: 'tripwire' },
    ],
    cashSpots: [
      { tx: 8, ty: 14 }, { tx: 18, ty: 14 }, { tx: 22, ty: 14 },
      { tx: 8, ty: 6 }, { tx: 13, ty: 5 },
    ],
    keycardSpot: { tx: 18, ty: 12 },
    decorProps: [
      { tx: 4, ty: 4, kind: 'bookshelf' }, { tx: 16, ty: 4, kind: 'bookshelf' },
      { tx: 11, ty: 15, kind: 'sofa' }, { tx: 17, ty: 16, kind: 'plant' },
      { tx: 25, ty: 11, kind: 'plant' }, { tx: 19, ty: 11, kind: 'desk' },
    ],
  };
}

function buildTwinAtrium(tiles, isGround, base, accent, rng) {
  carveRoom(tiles, 3, 3, 12, 17, base, true);
  carveRoom(tiles, 17, 3, 26, 17, base, true);
  carveRoom(tiles, 12, 7, 17, 11, accent, true);
  carveRoom(tiles, 12, 13, 17, 17, accent, true);

  fillTiles(tiles, 12, 8, 12, 10, base);
  fillTiles(tiles, 17, 8, 17, 10, base);
  setTileSafe(tiles, 12, 15, 'door_open');
  setTileSafe(tiles, 17, 15, isGround ? 'door_closed' : 'door_locked');
  setTileSafe(tiles, 14, 9, isGround ? 'door_open' : 'door_closed');

  if (isGround) {
    paintExteriorStreet(tiles);
    setTileSafe(tiles, 7, 17, 'door_open');
    setTileSafe(tiles, 22, 17, 'door_locked');
  }

  fillTiles(tiles, 4, 11, 5, 12, 'shadow_cover');
  fillTiles(tiles, 24, 11, 25, 12, 'shadow_cover');
  if (rng() > 0.3) {
    setTileSafe(tiles, 14, 8, 'creaky_floor');
    setTileSafe(tiles, 15, 15, 'creaky_floor');
  }

  return {
    stairMain: { tx: 6, ty: 5 },
    stairService: { tx: 23, ty: 15 },
    primaryAnchor: { tx: 23, ty: 5 },
    sideAnchor: { tx: 6, ty: 15 },
    bonusSafes: [{ tx: 20, ty: 14 }, { tx: 9, ty: 6 }],
    panels: {
      fuse: { tx: 4, ty: 14 },
      alarm: { tx: 15, ty: 14 },
      cctv: { tx: 24, ty: 9 },
    },
    hidingSpots: [
      { tx: 4, ty: 9, kind: 'hiding_cabinet', label: 'West Locker' },
      { tx: 14, ty: 10, kind: 'hiding_curtain', label: 'Bridge Curtain' },
      { tx: 25, ty: 13, kind: 'hiding_desk', label: 'East Desk' },
      { tx: 19, ty: 6, kind: 'hiding_cabinet', label: 'Atrium Closet' },
    ],
    patrolLoops: [
      [{ tx: 6, ty: 8 }, { tx: 10, ty: 8 }, { tx: 10, ty: 14 }, { tx: 6, ty: 14 }],
      [{ tx: 19, ty: 6 }, { tx: 24, ty: 6 }, { tx: 24, ty: 13 }, { tx: 19, ty: 13 }],
      [{ tx: 11, ty: 9 }, { tx: 18, ty: 9 }, { tx: 18, ty: 15 }, { tx: 11, ty: 15 }],
    ],
    hazardAnchors: [
      { tx: 14, ty: 8, kind: 'camera', angle: Math.PI / 2 },
      { tx: 15, ty: 9, kind: 'laser', orient: 'v' },
      { tx: 21, ty: 9, kind: 'motion_sensor' },
      { tx: 8, ty: 12, kind: 'pressure_plate' },
      { tx: 21, ty: 12, kind: 'tripwire' },
    ],
    cashSpots: [
      { tx: 8, ty: 14 }, { tx: 14, ty: 15 }, { tx: 21, ty: 15 },
      { tx: 9, ty: 5 }, { tx: 20, ty: 7 },
    ],
    keycardSpot: { tx: 10, ty: 11 },
    decorProps: [
      { tx: 4, ty: 4, kind: 'plant' }, { tx: 25, ty: 4, kind: 'plant' },
      { tx: 11, ty: 4, kind: 'bookshelf' }, { tx: 18, ty: 4, kind: 'bookshelf' },
      { tx: 4, ty: 16, kind: 'sofa' }, { tx: 25, ty: 16, kind: 'desk' },
    ],
  };
}

function buildMazeArchive(tiles, isGround, base, accent, rng) {
  carveRoom(tiles, 3, 3, 26, 17, base, true);
  fillTiles(tiles, 11, 4, 18, 9, accent);

  fillTiles(tiles, 10, 3, 10, 17, 'wall');
  fillTiles(tiles, 19, 3, 19, 17, 'wall');
  fillTiles(tiles, 3, 10, 26, 10, 'wall');

  setTileSafe(tiles, 10, 14, 'door_open');
  setTileSafe(tiles, 19, 13, 'door_closed');
  setTileSafe(tiles, 6, 10, 'door_closed');
  setTileSafe(tiles, 15, 10, isGround ? 'door_closed' : 'door_locked');
  setTileSafe(tiles, 23, 10, 'door_open');
  setTileSafe(tiles, 10, 6, 'door_open');
  setTileSafe(tiles, 19, 6, 'door_locked');

  if (isGround) {
    paintExteriorStreet(tiles);
    setTileSafe(tiles, 14, 17, 'door_open');
    setTileSafe(tiles, 5, 17, 'door_locked');
  }

  fillTiles(tiles, 4, 8, 5, 9, 'shadow_cover');
  fillTiles(tiles, 12, 8, 13, 9, 'shadow_cover');
  fillTiles(tiles, 24, 11, 25, 12, 'shadow_cover');
  if (rng() > 0.3) {
    setTileSafe(tiles, 14, 12, 'creaky_floor');
    setTileSafe(tiles, 15, 6, 'creaky_floor');
  }

  return {
    stairMain: { tx: 5, ty: 15 },
    stairService: { tx: 24, ty: 15 },
    primaryAnchor: { tx: 23, ty: 5 },
    sideAnchor: { tx: 6, ty: 5 },
    bonusSafes: [{ tx: 15, ty: 5 }, { tx: 22, ty: 12 }],
    panels: {
      fuse: { tx: 4, ty: 12 },
      alarm: { tx: 12, ty: 15 },
      cctv: { tx: 17, ty: 8 },
    },
    hidingSpots: [
      { tx: 8, ty: 15, kind: 'hiding_cabinet', label: 'Archive Cabinet' },
      { tx: 17, ty: 14, kind: 'hiding_desk', label: 'Catalog Desk' },
      { tx: 21, ty: 15, kind: 'hiding_curtain', label: 'Stack Curtain' },
      { tx: 12, ty: 5, kind: 'hiding_cabinet', label: 'Vault File Unit' },
    ],
    patrolLoops: [
      [{ tx: 12, ty: 12 }, { tx: 17, ty: 12 }, { tx: 17, ty: 15 }, { tx: 12, ty: 15 }],
      [{ tx: 5, ty: 6 }, { tx: 8, ty: 6 }, { tx: 8, ty: 8 }, { tx: 5, ty: 8 }],
      [{ tx: 21, ty: 7 }, { tx: 24, ty: 7 }, { tx: 24, ty: 13 }, { tx: 21, ty: 13 }],
    ],
    hazardAnchors: [
      { tx: 14, ty: 11, kind: 'camera', angle: Math.PI / 2 },
      { tx: 15, ty: 8, kind: 'laser', orient: 'h' },
      { tx: 8, ty: 12, kind: 'motion_sensor' },
      { tx: 22, ty: 8, kind: 'pressure_plate' },
      { tx: 13, ty: 6, kind: 'tripwire' },
    ],
    cashSpots: [
      { tx: 7, ty: 13 }, { tx: 16, ty: 13 }, { tx: 23, ty: 13 },
      { tx: 8, ty: 5 }, { tx: 17, ty: 6 },
    ],
    keycardSpot: { tx: 16, ty: 12 },
    decorProps: [
      { tx: 4, ty: 4, kind: 'bookshelf' }, { tx: 11, ty: 4, kind: 'bookshelf' },
      { tx: 25, ty: 4, kind: 'bookshelf' }, { tx: 11, ty: 11, kind: 'plant' },
      { tx: 18, ty: 11, kind: 'plant' }, { tx: 25, ty: 16, kind: 'desk' },
    ],
  };
}

export function buildArchetypeFloorLayout(archetypeId, tiles, isGround, district, rng, options = {}) {
  const base = baseFloorForDistrict(district);
  const accent = accentFloorForDistrict(district);

  if (archetypeId && archetypeId.startsWith('bsp_')) {
    return buildBspProceduralFloor({
      archetypeId,
      tiles,
      isGround,
      base,
      accent,
      rng,
      lockedDoorsRatio: options.lockedDoorsRatio ?? 0.35,
      footprint: options.footprint || null,
    });
  }
  const legacyTiles = Array.from(
    { length: GAME_CONFIG.map.legacyHeight },
    () => Array(GAME_CONFIG.map.legacyWidth).fill('void')
  );
  let layout;
  if (archetypeId === 'split_corridor') layout = buildSplitCorridor(legacyTiles, isGround, base, accent, rng);
  else if (archetypeId === 'vault_ring') layout = buildVaultRing(legacyTiles, isGround, base, accent, rng);
  else if (archetypeId === 'l_wing_manor') layout = buildLWingManor(legacyTiles, isGround, base, accent, rng);
  else if (archetypeId === 'twin_atrium') layout = buildTwinAtrium(legacyTiles, isGround, base, accent, rng);
  else if (archetypeId === 'maze_archive') layout = buildMazeArchive(legacyTiles, isGround, base, accent, rng);
  else if (archetypeId === 'clocktower_gallery') layout = buildClocktowerGallery(legacyTiles, isGround, base, accent, rng);
  else if (archetypeId === 'speakeasy_club') layout = buildSpeakeasyClub(legacyTiles, isGround, base, accent, rng);
  else if (archetypeId === 'highstreet_storefront') layout = buildHighStreetStorefront(legacyTiles, isGround, base, accent, rng);
  else if (archetypeId === 'pawn_exchange') layout = buildPawnExchange(legacyTiles, isGround, base, accent, rng);
  else if (archetypeId === 'harbor_docks') layout = buildHarborDocks(legacyTiles, isGround, base, accent, rng);
  else layout = buildCourtyardWings(legacyTiles, isGround, base, accent, rng);
  return scaleTemplateTilesAndLayout(legacyTiles, tiles, layout);
}

import { GAME_CONFIG } from '../data/gameConfig.js';
import { TILE_SIZE } from '../data/gameData.js';

/**
 * Procedural RNG, floor grid carving helpers, NPC factory, and pickup builders.
 */

export function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function tileCenter(tx, ty) {
  return {
    x: tx * TILE_SIZE + TILE_SIZE / 2,
    y: ty * TILE_SIZE + TILE_SIZE / 2,
  };
}

export function isInteriorFloorTile(tile) {
  return (
    tile === 'floor_wood' ||
    tile === 'floor_marble' ||
    tile === 'floor_carpet' ||
    tile === 'floor_vault' ||
    tile === 'shadow_cover' ||
    tile === 'creaky_floor'
  );
}

function createBlankTiles(width, height, fill = 'wall') {
  return Array.from({ length: height }, () =>
    Array.from({ length: width }, () => fill)
  );
}

export function fillTiles(tiles, x1, y1, x2, y2, tileType) {
  const height = tiles.length;
  const width = tiles[0] ? tiles[0].length : 0;
  for (let y = y1; y <= y2; y++) {
    for (let x = x1; x <= x2; x++) {
      if (y >= 0 && y < height && x >= 0 && x < width) {
        tiles[y][x] = tileType;
      }
    }
  }
}

export function drawWallBox(tiles, x1, y1, x2, y2) {
  fillTiles(tiles, x1, y1, x2, y1, 'wall');
  fillTiles(tiles, x1, y2, x2, y2, 'wall');
  fillTiles(tiles, x1, y1, x1, y2, 'wall');
  fillTiles(tiles, x2, y1, x2, y2, 'wall');
}

export function carveRoom(tiles, x1, y1, x2, y2, floorTile, borderWall = true) {
  if (borderWall) {
    drawWallBox(tiles, x1, y1, x2, y2);
    fillTiles(tiles, x1 + 1, y1 + 1, x2 - 1, y2 - 1, floorTile);
  } else {
    fillTiles(tiles, x1, y1, x2, y2, floorTile);
  }
}

export function setTileSafe(tiles, tx, ty, tileType) {
  if (ty >= 0 && ty < tiles.length && tx >= 0 && tx < (tiles[0] ? tiles[0].length : 0)) {
    tiles[ty][tx] = tileType;
  }
}

export function baseFloorForDistrict(district) {
  if (district === 'suburbs') return 'floor_wood';
  if (district === 'financial') return 'floor_marble';
  return 'floor_vault';
}

export function accentFloorForDistrict(district) {
  if (district === 'suburbs') return 'floor_carpet';
  if (district === 'financial') return 'floor_carpet';
  return 'floor_marble';
}

export function buildCashPickup(id, tx, ty, value, kind) {
  const c = tileCenter(tx, ty);
  return { id, x: c.x, y: c.y, value, kind, collected: false };
}

export function makeEnemy(id, archetype, name, patrolPoints, facing = 0) {
  const start = patrolPoints[0] || { tx: 10, ty: 8 };
  const pos = tileCenter(start.tx, start.ty);
  const s = GAME_CONFIG.enemies[archetype] || GAME_CONFIG.enemies.guard;
  return {
    id,
    archetype,
    name,
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    facing,
    hp: s.hp,
    maxHp: s.hp,
    speed: s.speed,
    visionRange: s.range,
    visionHalfAngle: s.halfAngle,
    alertState: 'unaware',
    suspicion: 0,
    aggro: 0,
    reportingTargetId: null,
    reportedCrimePos: null,
    hasReportedCrime: false,
    patrolPoints,
    patrolIndex: 0,
    path: [],
    pathRecalcTimer: 0,
    investigateTarget: null,
    investigateTimer: 0,
    stunTimer: 0,
    koTimer: 0,
    isDown: false,
    hitFlashTimer: 0,
    attackWindup: 0,
    attackCooldown: 0,
    attackTelegraphTarget: null,
    walkCycle: 0,
    waitTimer: 0.8,
    scanSweepDir: 1,
  };
}

export function createEmptyFloor(index, code, name, width, height) {
  return {
    index,
    code,
    name,
    width,
    height,
    tiles: createBlankTiles(width, height, 'void'),
    props: [],
    cashPickups: [],
    keycardPickups: [],
    vaultKeyPickups: [],
    stairs: [],
    interactables: [],
    hazards: [],
    enemies: [],
    bloodDecals: [],
    doorAnims: {},
    alarmsDisabled: false,
    blackoutTimer: 0,
  };
}

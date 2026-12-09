import { TILE_SIZE } from '../data/gameData.js';
import { findPathAStar } from '../world/astar.js';

/**
 * Random interior NPC roaming destination picker and animated door proximity helper.
 * Ensures guards wander unpredictably across rooms and never camp in doorways.
 */

export function isSafeRoamTile(tiles, tx, ty) {
  const t = tiles[ty]?.[tx];
  if (
    t !== 'floor_wood' &&
    t !== 'floor_marble' &&
    t !== 'floor_tile' &&
    t !== 'floor_carpet' &&
    t !== 'floor_vault' &&
    t !== 'shadow_cover' &&
    t !== 'creaky_floor'
  ) {
    return false;
  }
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nt = tiles[ty + dy]?.[tx + dx];
      if (
        nt === 'door_open' ||
        nt === 'door_closed' ||
        nt === 'door_locked' ||
        nt === 'stairs_up' ||
        nt === 'stairs_down'
      ) {
        return false;
      }
    }
  }
  return true;
}

function pickRandomRoamGoal(tiles, startTile) {
  const height = tiles.length;
  const width = tiles[0] ? tiles[0].length : 0;
  for (let attempt = 0; attempt < 24; attempt++) {
    const tx = 2 + Math.floor(Math.random() * Math.max(1, width - 4));
    const ty = 2 + Math.floor(Math.random() * Math.max(1, height - 6));
    if (Math.hypot(tx - startTile.tx, ty - startTile.ty) < 4) continue;
    if (!isSafeRoamTile(tiles, tx, ty)) continue;
    const path = findPathAStar(tiles, startTile, { tx, ty }, false);
    if (path.length >= 3) {
      path.shift();
      return { goal: { tx, ty }, path };
    }
  }
  return null;
}

export function findNearestOfficer(enemies, witness) {
  let best = null;
  let bestDist = Infinity;
  for (const enemy of enemies) {
    if (
      enemy.id === witness.id ||
      enemy.isDown ||
      !['guard', 'cop', 'enforcer'].includes(enemy.archetype)
    ) continue;
    const distance = Math.hypot(enemy.x - witness.x, enemy.y - witness.y);
    if (distance < bestDist) {
      bestDist = distance;
      best = enemy;
    }
  }
  return best;
}

export function alertNearestOfficer(enemies, x, y, sourcePosition) {
  const officer = findNearestOfficer(enemies, {
    id: 'security_reporter',
    x: sourcePosition.x,
    y: sourcePosition.y,
  });
  if (!officer) return null;
  officer.investigateTarget = { x, y };
  officer.investigateTimer = Math.max(officer.investigateTimer || 0, 10);
  officer.lastKnownCrimePos = { x, y };
  officer.suspicion = Math.max(officer.suspicion || 0, 1);
  officer.aggro = Math.max(officer.aggro || 0, 0.55);
  if (officer.alertState === 'unaware' || officer.alertState === 'suspicious') {
    officer.alertState = 'alerted';
  }
  officer.pathRecalcTimer = 0;
  return officer;
}

export function pickSeparatedRoamGoal(floor, navigationTiles, startTile, enemy) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const picked = pickRandomRoamGoal(navigationTiles, startTile);
    if (!picked) return null;
    const crowded = floor.enemies.some(
      (other) =>
        other.id !== enemy.id &&
        other.roamGoal &&
        Math.hypot(other.roamGoal.tx - picked.goal.tx, other.roamGoal.ty - picked.goal.ty) < 4
    );
    if (!crowded) return picked;
  }
  return pickRandomRoamGoal(navigationTiles, startTile);
}

export function triggerNearbyDoorForActor(floor, tx, ty, playSoundFn) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      openDoorTile(floor, tx + dx, ty + dy, playSoundFn);
    }
  }
}

export function updateFloorDoorAnimations(floor, player, dt, playSoundFn) {
  if (!floor || !floor.doorAnims) return;
  for (const key of Object.keys(floor.doorAnims)) {
    const anim = floor.doorAnims[key];
    const parts = key.split(',');
    const tx = Number(parts[0]);
    const ty = Number(parts[1]);
    const tile = floor.tiles[ty]?.[tx];
    if (tile !== 'door_open' && tile !== 'door_closed') {
      delete floor.doorAnims[key];
      continue;
    }

    const cx = tx * TILE_SIZE + 16;
    const cy = ty * TILE_SIZE + 16;
    const nearRadius = TILE_SIZE * 0.82;
    const playerNear =
      !player.isHiddenInCabinet &&
      Math.hypot(player.x - cx, player.y - cy) <= nearRadius;
    const npcNear = floor.enemies.some(
      (e) => !e.isDown && !e.isConcealed && Math.hypot(e.x - cx, e.y - cy) <= nearRadius
    );

    if (playerNear || npcNear) {
      if (anim.target === 0 && playSoundFn) playSoundFn(true, cx, cy);
      anim.target = 1;
      anim.closeTimer = 0.28;
      floor.tiles[ty][tx] = 'door_open';
    } else if (anim.target === 1 && anim.autoClose !== false) {
      anim.closeTimer -= dt;
      if (anim.closeTimer <= 0) {
        anim.target = 0;
        if (playSoundFn) playSoundFn(false, cx, cy);
      }
    }

    const step = dt * 5.2;
    if (anim.progress < anim.target) {
      anim.progress = Math.min(anim.target, anim.progress + step);
    } else if (anim.progress > anim.target) {
      anim.progress = Math.max(anim.target, anim.progress - step);
    }

    if (anim.target === 0 && anim.progress <= 0.12) {
      floor.tiles[ty][tx] = 'door_closed';
    }
  }
}

export function triggerDoorsAtPlayerPosition(floor, x, y, radius, playSoundFn) {
  let opened = false;
  const corners = [
    [x - radius, y - radius],
    [x + radius, y - radius],
    [x - radius, y + radius],
    [x + radius, y + radius],
  ];
  const visited = new Set();
  for (const [cx, cy] of corners) {
    const tx = Math.floor(cx / TILE_SIZE);
    const ty = Math.floor(cy / TILE_SIZE);
    const key = `${tx},${ty}`;
    if (visited.has(key)) continue;
    visited.add(key);
    opened = openDoorTile(floor, tx, ty, playSoundFn) || opened;
  }
  return opened;
}

function openDoorTile(floor, tx, ty, playSoundFn) {
  const tile = floor.tiles[ty]?.[tx];
  if (tile !== 'door_closed' && tile !== 'door_open') return false;
  const key = `${tx},${ty}`;
  if (!floor.doorAnims) floor.doorAnims = {};
  const prev = floor.doorAnims[key];
  const wasClosed = tile === 'door_closed' && (!prev || prev.target === 0);
  if (!prev) {
    floor.doorAnims[key] = {
      progress: tile === 'door_open' ? 1 : 0,
      target: 1,
      closeTimer: 0.28,
      autoClose: true,
    };
  } else {
    prev.target = 1;
    prev.closeTimer = 0.28;
    prev.autoClose = true;
  }
  floor.tiles[ty][tx] = 'door_open';
  if (wasClosed && playSoundFn) playSoundFn(true, tx * TILE_SIZE + 16, ty * TILE_SIZE + 16);
  return wasClosed;
}

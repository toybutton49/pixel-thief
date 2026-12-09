import { GAME_CONFIG } from '../data/gameConfig.js';
import { TILE_SIZE } from '../data/gameData.js';
import { normalizeAngle } from '../mechanics/rules.js';
import {
  findPathAStar,
  isFloorTileBlocked,
  isTileWalkableForAI,
} from '../world/astar.js';
import {
  isSafeRoamTile,
  pickSeparatedRoamGoal,
  triggerNearbyDoorForActor,
} from './npcRoam.js';

export function stepEnemyMovement(floor, enemy, goalTile, moveSpeed, dt) {
  enemy.path ||= [];
  let navigationTiles = floor.navigationTiles || buildNavigationTiles(floor);
  floor.navigationTiles = navigationTiles;

  const startTile = {
    tx: Math.floor(enemy.x / TILE_SIZE),
    ty: Math.floor(enemy.y / TILE_SIZE),
  };
  const isFreeRoam = !enemy.investigateTarget && enemy.alertState !== 'reporting';

  if (isFreeRoam && !enemy.roamGoal) {
    const picked = pickSeparatedRoamGoal(floor, navigationTiles, startTile, enemy);
    if (picked) {
      enemy.roamGoal = picked.goal;
      enemy.path = picked.path;
      enemy.pathRecalcTimer = 0.6;
    }
  }

  enemy.pathRecalcTimer -= dt;
  const activeGoal = isFreeRoam && enemy.roamGoal ? enemy.roamGoal : goalTile;
  const activeGoalKey = `${activeGoal.tx},${activeGoal.ty}`;
  const shouldRecalculate =
    enemy.path.length === 0 ||
    activeGoalKey !== enemy.pathGoalKey ||
    (!isFreeRoam && enemy.pathRecalcTimer <= 0);
  if (shouldRecalculate) {
    navigationTiles = buildNavigationTiles(floor);
    floor.navigationTiles = navigationTiles;
    enemy.pathRecalcTimer = isFreeRoam
      ? GAME_CONFIG.navigation.npcPatrolPathRefreshSec
      : GAME_CONFIG.navigation.npcPursuitPathRefreshSec;
    enemy.pathGoalKey = activeGoalKey;
    const computed = findPathAStar(
      navigationTiles,
      startTile,
      activeGoal,
      false,
      false
    );
    if (computed.length > 0) {
      computed.shift();
      enemy.path = computed;
    } else if (isFreeRoam) {
      const picked = pickSeparatedRoamGoal(
        floor,
        navigationTiles,
        startTile,
        enemy
      );
      if (picked) {
        enemy.roamGoal = picked.goal;
        enemy.path = picked.path;
      } else {
        enemy.path = [];
      }
    } else {
      enemy.path = [];
    }
  }

  if (enemy.path.length > 0) {
    moveAlongPath(floor, enemy, moveSpeed, dt);
  } else if (isFreeRoam) {
    chooseNextRoamAction(floor, navigationTiles, startTile, enemy, dt);
  } else {
    enemy.vx = 0;
    enemy.vy = 0;
  }
}

function buildNavigationTiles(floor) {
  const navigationTiles = floor.tiles.map((row) => [...row]);
  for (let ty = 0; ty < navigationTiles.length; ty++) {
    for (let tx = 0; tx < navigationTiles[ty].length; tx++) {
      if (isFloorTileBlocked(floor, tx, ty)) {
        navigationTiles[ty][tx] = 'wall';
      }
    }
  }
  return navigationTiles;
}

function moveAlongPath(floor, enemy, moveSpeed, dt) {
  const nextTile = enemy.path[0];
  triggerNearbyDoorForActor(floor, nextTile.tx, nextTile.ty, null);
  const tx = nextTile.tx * TILE_SIZE + TILE_SIZE / 2;
  const ty = nextTile.ty * TILE_SIZE + TILE_SIZE / 2;
  const dx = tx - enemy.x;
  const dy = ty - enemy.y;
  const distance = Math.hypot(dx, dy);
  if (distance < GAME_CONFIG.navigation.npcPathNodeReachPx) {
    enemy.path.shift();
    if (enemy.path.length === 0) {
      enemy.roamGoal = null;
      enemy.pathGoalKey = null;
    }
    return;
  }

  const targetVx = (dx / distance) * moveSpeed;
  const targetVy = (dy / distance) * moveSpeed;
  const smoothing = Math.min(1, dt * GAME_CONFIG.navigation.npcVelocitySmoothing);
  enemy.vx += (targetVx - enemy.vx) * smoothing;
  enemy.vy += (targetVy - enemy.vy) * smoothing;
  const nextX = enemy.x + enemy.vx * dt;
  const nextY = enemy.y + enemy.vy * dt;
  const nextTx = Math.floor(nextX / TILE_SIZE);
  const nextTy = Math.floor(nextY / TILE_SIZE);
  const nextTileKind = floor.tiles[nextTy]?.[nextTx];
  if (
    !isTileWalkableForAI(nextTileKind) ||
    isFloorTileBlocked(floor, nextTx, nextTy)
  ) {
    enemy.vx = 0;
    enemy.vy = 0;
    enemy.pathRecalcTimer = 0;
    return;
  }
  enemy.x = nextX;
  enemy.y = nextY;

  const lookTile =
    distance < GAME_CONFIG.navigation.npcPathLookaheadPx && enemy.path[1]
      ? enemy.path[1]
      : nextTile;
  const lookX = lookTile.tx * TILE_SIZE + TILE_SIZE / 2 - enemy.x;
  const lookY = lookTile.ty * TILE_SIZE + TILE_SIZE / 2 - enemy.y;
  const desiredAngle = Math.atan2(lookY, lookX);
  enemy.facing += normalizeAngle(desiredAngle - enemy.facing) *
    Math.min(1, dt * GAME_CONFIG.navigation.npcFacingTurnRate);
  enemy.walkCycle += moveSpeed * dt * 0.08;
}

function chooseNextRoamAction(floor, navigationTiles, startTile, enemy, dt) {
  enemy.vx = 0;
  enemy.vy = 0;
  if (!isSafeRoamTile(floor.tiles, startTile.tx, startTile.ty)) {
    enemy.waitTimer = 0;
  } else {
    enemy.waitTimer -= dt;
    enemy.facing = normalizeAngle(
      enemy.facing +
        enemy.scanSweepDir * GAME_CONFIG.navigation.npcIdleScanRate * dt
    );
  }

  if (enemy.waitTimer > 0) return;
  enemy.waitTimer = 1.2 + Math.random() * 2.4;
  enemy.scanSweepDir = Math.random() > 0.5 ? 1 : -1;
  const picked = pickSeparatedRoamGoal(
    floor,
    navigationTiles,
    startTile,
    enemy
  );
  if (picked) {
    enemy.roamGoal = picked.goal;
    enemy.path = picked.path;
  } else if (enemy.patrolPoints.length > 1) {
    enemy.patrolIndex = (enemy.patrolIndex + 1) % enemy.patrolPoints.length;
    enemy.roamGoal = enemy.patrolPoints[enemy.patrolIndex];
  }
}

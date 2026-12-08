import { gameEventBus } from '../core/eventBus.js';
import { GAME_CONFIG } from '../data/gameConfig.js';
import { TILE_SIZE } from '../data/gameData.js';
import {
  ARREST_DURATION_SEC,
  calculateEnemyMoveSpeed,
  hasLineOfSight,
  isPointInVisionCone,
  normalizeAngle,
  stepArrestProgress,
  stepCopAggroSlider,
} from '../mechanics/rules.js';
import { findPathAStar } from '../world/astar.js';
import { isFloorTileBlocked } from '../world/astar.js';
import { soundEngine } from './audio.js';
import {
  findNearestOfficer,
  isSafeRoamTile,
  pickSeparatedRoamGoal,
  triggerNearbyDoorForActor,
} from './npcRoam.js';

export function updateEnemiesSystem(hooks, dt) {
  const floor = hooks.getCurrentFloor();
  const player = hooks.getPlayer();
  const mods = hooks.getSkillMods();
  const madmanMods = hooks.getMadmanMods();
  const notorietyTier = hooks.getNotorietyTier();
  const inBlackout = floor.blackoutTimer > 0;
  const lethalAuthorized = hooks.isLethalAuthorized ? hooks.isLethalAuthorized() : false;
  let activeAttackers = 0;
  let arrestingOfficer = null;

  for (const enemy of floor.enemies) {
    enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
    enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);

    if (enemy.isDown) {
      if (enemy.koTimer > 0) enemy.koTimer = Math.max(0, enemy.koTimer - dt);
      continue;
    }

    if (enemy.stunTimer > 0) {
      enemy.stunTimer -= dt;
      enemy.attackWindup = 0;
      enemy.attackTelegraphTarget = null;
      continue;
    }

    const blackoutMult = inBlackout ? GAME_CONFIG.stealth.blackoutVisionMult : 1.0;
    const crouchRangeMult = player.isCrouching ? GAME_CONFIG.stealth.crouchVisionMult : 1.0;
    const fullyHidden = player.isHiddenInCabinet && !player.hiddenCompromised;
    const effectiveRange = fullyHidden
      ? 0
      : player.inSmoke
        ? GAME_CONFIG.stealth.smokeVisionRangePx
        : player.inShadow
          ? enemy.visionRange * GAME_CONFIG.stealth.shadowVisionMult * blackoutMult * mods.enemyNoticeDistMult
          : enemy.visionRange * blackoutMult * crouchRangeMult * mods.enemyNoticeDistMult;

    const seesPlayer =
      effectiveRange > 0 &&
      isPointInVisionCone(
        { x: enemy.x, y: enemy.y },
        enemy.facing,
        effectiveRange,
        enemy.visionHalfAngle,
        { x: player.x, y: player.y },
        floor.tiles
      );

    if (
      player.isHiddenInCabinet &&
      player.hiddenCompromised &&
      enemy.archetype !== 'clerk' &&
      Math.hypot(player.x - enemy.x, player.y - enemy.y) <= 38
    ) {
      hooks.flushPlayerFromCover(enemy.name);
    }

    if (enemy.archetype === 'clerk') {
      updateBankerWitness(hooks, floor.enemies, enemy, seesPlayer, dt);
      continue;
    }

    if (seesPlayer) {
      const rateBase = player.inShadow ? 0.45 : player.isCrouching ? 0.78 : 0.96;
      const gunVisibilityMult = player.weaponState === 'pistol' ? 1.25 : 1.0;
      const rate = rateBase * gunVisibilityMult * madmanMods.detectSpeedMult;
      enemy.suspicion = Math.min(1, enemy.suspicion + rate * dt);
      enemy.investigateTarget = { x: player.x, y: player.y };
      enemy.investigateTimer = 6.0;

      if (enemy.suspicion >= 0.35 && enemy.alertState === 'unaware') {
        enemy.alertState = 'suspicious';
        hooks.recordUniqueAlert(enemy.id, 'suspicious');
      }

      if (enemy.suspicion >= 1.0) {
        const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);
        const wasBelowAlert = enemy.alertState !== 'alerted' && enemy.alertState !== 'combat';
        if (wasBelowAlert) {
          enemy.alertState = 'alerted';
          enemy.aggro = Math.max(enemy.aggro, madmanMods.startingAggro + 0.08);
          hooks.addFloatText(enemy.x, enemy.y - 24, 'HOLD IT!', '#F59E0B');
          gameEventBus.emit('guard_alerted', {
            enemyId: enemy.id,
            archetype: enemy.archetype,
            state: 'alerted',
          });
        }

        enemy.aggro = stepCopAggroSlider({
          currentAggro: enemy.aggro,
          archetype: enemy.archetype,
          seesPlayer: true,
          playerGunDrawn: player.weaponState === 'pistol',
          playerArmedAndLoud: player.recentLoudActionTimer > 0,
          playerSprinting: player.movementState === 'running',
          distPx: distToPlayer,
          ghostMods: madmanMods,
          skillMods: mods,
          dt,
        });

        if (enemy.aggro >= 1.0 && enemy.alertState !== 'combat') {
          enemy.alertState = 'combat';
          hooks.recordUniqueAlert(enemy.id, 'combat');
          soundEngine.playAlarm();
          hooks.addFloatText(enemy.x, enemy.y - 24, lethalAuthorized ? 'OPENING FIRE!' : 'FREEZE! ARRESTING!', lethalAuthorized ? '#EF4444' : '#F59E0B');
          gameEventBus.emit('guard_alerted', { enemyId: enemy.id, archetype: enemy.archetype, state: 'combat' });
          hooks.addNotoriety(GAME_CONFIG.security.notorietyCombatDelta, `Pursued by ${enemy.name}`);
          if (enemy.archetype === 'cop') hooks.emitNoise(enemy.x, enemy.y, 'alarm', '#EF4444');
        }
      }
    } else {
      enemy.attackWindup = 0;
      enemy.attackTelegraphTarget = null;
      enemy.suspicion = Math.max(0, enemy.suspicion - dt * 0.36);
      enemy.aggro = stepCopAggroSlider({
        currentAggro: enemy.aggro,
        archetype: enemy.archetype,
        seesPlayer: false,
        playerGunDrawn: false,
        playerArmedAndLoud: false,
        playerSprinting: false,
        distPx: 999,
        ghostMods: madmanMods,
        skillMods: mods,
        dt,
      });

      if (enemy.investigateTimer > 0) {
        enemy.investigateTimer -= dt;
      } else if (enemy.aggro <= 0.05 && enemy.alertState !== 'unaware') {
        enemy.alertState = 'unaware';
        enemy.investigateTarget = null;
      } else if (enemy.alertState === 'combat' && enemy.aggro < 0.65) {
        enemy.alertState = 'alerted';
      }
    }

    if (enemy.alertState === 'unaware') {
      for (const decal of floor.bloodDecals) {
        if (decal.noticedByIds.includes(enemy.id)) continue;
        const distBlood = Math.hypot(decal.x - enemy.x, decal.y - enemy.y);
        if (
          distBlood <= GAME_CONFIG.stealth.bloodSpotRangePx &&
          hasLineOfSight(floor.tiles, { x: enemy.x, y: enemy.y }, { x: decal.x, y: decal.y })
        ) {
          decal.noticedByIds.push(enemy.id);
          enemy.alertState = 'suspicious';
          hooks.recordUniqueAlert(enemy.id, 'suspicious');
          enemy.suspicion = Math.max(enemy.suspicion, 0.55);
          enemy.aggro = Math.max(enemy.aggro, 0.2);
          enemy.investigateTarget = { x: decal.x, y: decal.y };
          enemy.investigateTimer = 6.0;
          hooks.addFloatText(enemy.x, enemy.y - 22, 'BLOOD!', '#EF4444');
          hooks.addNotoriety(GAME_CONFIG.security.notorietyBloodDelta, `${enemy.name} spotted blood`);
          break;
        }
      }
    }

    const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    const attackRange = enemy.archetype === 'cop' ? 148 : enemy.archetype === 'enforcer' ? 74 : 42;
    const clearShot = seesPlayer && hasLineOfSight(floor.tiles, { x: enemy.x, y: enemy.y }, { x: player.x, y: player.y });
    const pursuingArrest = !lethalAuthorized && (enemy.alertState === 'combat' || enemy.alertState === 'alerted');

    if (pursuingArrest && !player.isHiddenInCabinet) {
      enemy.attackWindup = 0; enemy.attackTelegraphTarget = null;
      if (distToPlayer <= GAME_CONFIG.combat.arrestTouchRadiusPx) {
        arrestingOfficer = enemy;
        enemy.facing = Math.atan2(player.y - enemy.y, player.x - enemy.x);
      } else if (seesPlayer || distToPlayer <= 165) {
        enemy.investigateTarget = { x: player.x, y: player.y };
        enemy.investigateTimer = Math.max(enemy.investigateTimer, 5.0);
      }
    } else if (lethalAuthorized && enemy.alertState === 'combat' && enemy.aggro >= 1.0) {
      if (enemy.attackWindup > 0) {
        if (!clearShot) {
          enemy.attackWindup = 0; enemy.attackTelegraphTarget = null;
        } else {
          enemy.attackWindup -= dt;
          enemy.facing = Math.atan2(player.y - enemy.y, player.x - enemy.x);
          if (enemy.attackWindup <= 0) executeEnemyAttack(hooks, enemy);
          continue;
        }
      }
      if (clearShot && distToPlayer <= attackRange && enemy.attackCooldown <= 0 && activeAttackers < 2) {
        activeAttackers++;
        enemy.attackWindup = enemy.archetype === 'cop' ? 0.85 : enemy.archetype === 'enforcer' ? 0.72 : 0.6;
        enemy.attackTelegraphTarget = { x: player.x, y: player.y };
        continue;
      }
    }

    let goalTile = enemy.roamGoal || enemy.patrolPoints[enemy.patrolIndex] || { tx: Math.floor(enemy.x / TILE_SIZE), ty: Math.floor(enemy.y / TILE_SIZE) };
    if (enemy.investigateTarget) {
      goalTile = { tx: Math.floor(enemy.investigateTarget.x / TILE_SIZE), ty: Math.floor(enemy.investigateTarget.y / TILE_SIZE) };
    }
    const moveSpeed = calculateEnemyMoveSpeed({
      baseSpeed: enemy.speed, archetype: enemy.archetype, alertState: enemy.alertState,
      notorietyTier, ghostEnemySpeedMult: madmanMods.enemySpeedMult,
    });
    if (pursuingArrest && distToPlayer <= GAME_CONFIG.combat.arrestTouchRadiusPx) {
      enemy.vx = 0; enemy.vy = 0;
    } else {
      stepEnemyMovement(floor, enemy, goalTile, moveSpeed, dt);
    }
  }

  player.beingArrestedBy = arrestingOfficer ? arrestingOfficer.name : null;
  player.arrestProgress = stepArrestProgress(player.arrestProgress || 0, Boolean(arrestingOfficer), dt);
  if (arrestingOfficer && player.arrestProgress >= ARREST_DURATION_SEC) {
    hooks.arrestPlayer(arrestingOfficer.name);
  }
}

function updateBankerWitness(hooks, enemies, clerk, seesPlayer, dt) {
  const floor = hooks.getCurrentFloor();
  const player = hooks.getPlayer();
  const madmanMods = hooks.getMadmanMods();

  let sawBloodAt = null;
  if (clerk.alertState === 'unaware') {
    for (const decal of floor.bloodDecals) {
      if (decal.noticedByIds.includes(clerk.id)) continue;
      if (
        Math.hypot(decal.x - clerk.x, decal.y - clerk.y) <= GAME_CONFIG.stealth.bloodSpotRangePx &&
        hasLineOfSight(floor.tiles, { x: clerk.x, y: clerk.y }, { x: decal.x, y: decal.y })
      ) {
        decal.noticedByIds.push(clerk.id);
        sawBloodAt = { x: decal.x, y: decal.y };
        break;
      }
    }
  }

  if (seesPlayer || sawBloodAt) {
    if (sawBloodAt) {
      clerk.suspicion = 1;
      clerk.reportedCrimePos = sawBloodAt;
    } else {
      const rate = 1.4 * madmanMods.detectSpeedMult;
      clerk.suspicion = Math.min(1, clerk.suspicion + rate * dt);
      clerk.reportedCrimePos = { x: player.x, y: player.y };
    }

    if (clerk.suspicion >= 0.35 && clerk.alertState === 'unaware') {
      clerk.alertState = 'suspicious';
      hooks.recordUniqueAlert(clerk.id, 'suspicious');
    }

    if (clerk.suspicion >= 1 && clerk.alertState !== 'reporting') {
      clerk.alertState = 'reporting';
      clerk.hasReportedCrime = false;
      const officer = findNearestOfficer(enemies, clerk);
      clerk.reportingTargetId = officer ? officer.id : null;
      hooks.addFloatText(clerk.x, clerk.y - 24, 'FINDING A COP!', '#F59E0B');
      hooks.setBanner(
        officer
          ? `${clerk.name} spotted you and is running to report to ${officer.name}!`
          : `${clerk.name} is panicking: no officer left on this floor!`,
        3.0
      );
      gameEventBus.emit('guard_alerted', {
        enemyId: clerk.id,
        archetype: 'clerk',
        state: 'reporting',
      });
    }
  } else if (clerk.alertState !== 'reporting') {
    clerk.suspicion = Math.max(0, clerk.suspicion - dt * 0.35);
    if (clerk.suspicion <= 0.05 && clerk.alertState !== 'unaware') {
      clerk.alertState = 'unaware';
    }
  }

  if (clerk.alertState === 'reporting') {
    const targetOfficer =
      enemies.find((e) => e.id === clerk.reportingTargetId && !e.isDown) ||
      findNearestOfficer(enemies, clerk);
    clerk.reportingTargetId = targetOfficer ? targetOfficer.id : null;

    if (targetOfficer) {
      const distToOfficer = Math.hypot(targetOfficer.x - clerk.x, targetOfficer.y - clerk.y);
      if (distToOfficer <= 34) {
        clerk.alertState = 'unaware';
        clerk.suspicion = 0;
        clerk.hasReportedCrime = true;
        clerk.reportingTargetId = null;

        const crimePos = clerk.reportedCrimePos || { x: player.x, y: player.y };
        targetOfficer.investigateTarget = crimePos;
        targetOfficer.lastKnownCrimePos = crimePos;
        targetOfficer.investigateTimer = 10.0;
        targetOfficer.suspicion = 1.0;
        targetOfficer.aggro = Math.min(1, Math.max(targetOfficer.aggro, 0.55));
        if (targetOfficer.alertState === 'unaware' || targetOfficer.alertState === 'suspicious') {
          targetOfficer.alertState = 'alerted';
        }

        hooks.getTelemetry().witnessReports++;
        soundEngine.playAlarm();
        hooks.spawnParticles(targetOfficer.x, targetOfficer.y - 10, 12, '#F59E0B', 80, 3);
        hooks.addFloatText(clerk.x, clerk.y - 24, 'REPORTED!', '#EF4444');
        hooks.addFloatText(targetOfficer.x, targetOfficer.y - 26, 'LAST SEEN!', '#F59E0B');
        hooks.addNotoriety(
          GAME_CONFIG.security.notorietyWitnessDelta,
          `${clerk.name} reported crime to ${targetOfficer.name}`
        );
        hooks.setBanner(
          `${clerk.name} reported the last seen location to ${targetOfficer.name}! (+${GAME_CONFIG.security.notorietyWitnessDelta}% Heat)`,
          3.2
        );
        gameEventBus.emit('witness_reported', {
          witnessId: clerk.id,
          officerId: targetOfficer.id,
          floorIndex: hooks.getFloorIndex(),
        });
        return;
      }

      const goal = {
        tx: Math.floor(targetOfficer.x / TILE_SIZE),
        ty: Math.floor(targetOfficer.y / TILE_SIZE),
      };
      stepEnemyMovement(floor, clerk, goal, clerk.speed * 1.32, dt);
      return;
    }

    clerk.waitTimer -= dt;
    if (clerk.waitTimer <= 0) {
      clerk.waitTimer = 1.8;
      hooks.addFloatText(clerk.x, clerk.y - 20, 'NO COPS!', '#FBBF24');
    }
    return;
  }

  const goalTile = clerk.roamGoal || clerk.patrolPoints[clerk.patrolIndex] || {
    tx: Math.floor(clerk.x / TILE_SIZE),
    ty: Math.floor(clerk.y / TILE_SIZE),
  };
  stepEnemyMovement(floor, clerk, goalTile, clerk.speed, dt);
}

function stepEnemyMovement(floor, enemy, goalTile, moveSpeed, dt) {
  const tiles = floor.tiles;
  let navigationTiles = floor.navigationTiles;
  if (!navigationTiles) {
    navigationTiles = tiles.map((row) => [...row]);
    for (let ty = 0; ty < navigationTiles.length; ty++) {
      for (let tx = 0; tx < navigationTiles[ty].length; tx++) {
        if (isFloorTileBlocked(floor, tx, ty)) navigationTiles[ty][tx] = 'wall';
      }
    }
    floor.navigationTiles = navigationTiles;
  }
  const startTile = { tx: Math.floor(enemy.x / TILE_SIZE), ty: Math.floor(enemy.y / TILE_SIZE) };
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
    enemy.pathRecalcTimer = isFreeRoam ? 1.2 : 0.72;
    enemy.pathGoalKey = activeGoalKey;
    const computed = findPathAStar(navigationTiles, startTile, activeGoal, false);
    if (computed.length > 0) {
      computed.shift();
      enemy.path = computed;
    } else if (isFreeRoam) {
      const picked = pickSeparatedRoamGoal(floor, navigationTiles, startTile, enemy);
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
    const nextTile = enemy.path[0];
    triggerNearbyDoorForActor(floor, nextTile.tx, nextTile.ty, null);
    const tx = nextTile.tx * TILE_SIZE + TILE_SIZE / 2;
    const ty = nextTile.ty * TILE_SIZE + TILE_SIZE / 2;
    const dx = tx - enemy.x;
    const dy = ty - enemy.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) {
      enemy.path.shift();
      if (enemy.path.length === 0) {
        enemy.roamGoal = null;
        enemy.pathGoalKey = null;
      }
    } else {
      enemy.vx = (dx / dist) * moveSpeed;
      enemy.vy = (dy / dist) * moveSpeed;
      enemy.x += enemy.vx * dt;
      enemy.y += enemy.vy * dt;
      const lookTile = dist < 14 && enemy.path[1] ? enemy.path[1] : nextTile;
      const ldx = lookTile.tx * TILE_SIZE + TILE_SIZE / 2 - enemy.x;
      const ldy = lookTile.ty * TILE_SIZE + TILE_SIZE / 2 - enemy.y;
      const desiredAngle = Math.atan2(ldy, ldx);
      enemy.facing += normalizeAngle(desiredAngle - enemy.facing) * Math.min(1, dt * 9);
      enemy.walkCycle += moveSpeed * dt * 0.08;
    }
  } else if (isFreeRoam) {
    enemy.vx = 0;
    enemy.vy = 0;
    // Never linger in a doorway; immediately pick a fresh random destination
    if (!isSafeRoamTile(tiles, startTile.tx, startTile.ty)) {
      enemy.waitTimer = 0;
    } else {
      enemy.waitTimer -= dt;
      enemy.facing = normalizeAngle(enemy.facing + enemy.scanSweepDir * 1.05 * dt);
    }
    if (enemy.waitTimer <= 0) {
      enemy.waitTimer = 1.2 + Math.random() * 2.4;
      enemy.scanSweepDir = Math.random() > 0.5 ? 1 : -1;
      const picked = pickSeparatedRoamGoal(floor, navigationTiles, startTile, enemy);
      if (picked) {
        enemy.roamGoal = picked.goal;
        enemy.path = picked.path;
      } else if (enemy.patrolPoints.length > 1) {
        enemy.patrolIndex = (enemy.patrolIndex + 1) % enemy.patrolPoints.length;
        enemy.roamGoal = enemy.patrolPoints[enemy.patrolIndex];
      }
    }

  } else {
    enemy.vx = 0;
    enemy.vy = 0;
  }
}

function executeEnemyAttack(hooks, enemy) {
  const player = hooks.getPlayer();
  enemy.attackCooldown = enemy.archetype === 'cop' ? 2.2 : enemy.archetype === 'enforcer' ? 1.85 : 1.5;
  enemy.attackTelegraphTarget = null;
  if (enemy.archetype === 'cop') {
    const a = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    const speed = GAME_CONFIG.combat.enemyCopShotSpeed;
    hooks.getProjectiles().push({
      id: `shot_${Date.now()}_${Math.random()}`,
      x: enemy.x + Math.cos(a) * 14, y: enemy.y + Math.sin(a) * 14,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      fromPlayer: false, damage: hooks.getEnemyAttackDamage(enemy),
      isSilent: false, stunSec: 0, ttl: 1.0, color: '#F97316',
    });
    hooks.emitNoise(enemy.x, enemy.y, 'gunshot', '#EF4444');
    soundEngine.playGunshot(false);
  } else if (Math.hypot(player.x - enemy.x, player.y - enemy.y) <= (enemy.archetype === 'enforcer' ? 74 : 42)) {
    hooks.damagePlayer(hooks.getEnemyAttackDamage(enemy), enemy.name);
  }
}

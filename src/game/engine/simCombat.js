import { gameEventBus } from '../core/eventBus.js';
import { GAME_CONFIG } from '../data/gameConfig.js';
import { GADGETS, TILE_SIZE } from '../data/gameData.js';
import { hasLineOfSight, normalizeAngle } from '../mechanics/rules.js';
import { isTileOpaque } from '../world/astar.js';
import { soundEngine } from './audio.js';
import { resolveCompletedInteractable } from './simInteract.js';

/**
 * Combat, holstered-start 9mm with manual reload, active gadgets, projectiles,
 * smoke clouds, decoys, blood decals, and player damage.
 */

export function handlePrimaryAttack(engine) {
  const p = engine.player;
  if (p.isHiddenInCabinet || p.attackCooldown > 0) return;

  if (p.weaponState === 'pistol') {
    firePistol(engine);
    return;
  }

  performMeleeStrike(engine);
}

function firePistol(engine) {
  const p = engine.player;
  if (p.reloadTimer > 0) return;
  if (p.pistolAmmoInMag <= 0) {
    soundEngine.playDryFire();
    engine.addFloatText(p.x, p.y - 24, 'EMPTY - PRESS [R] TO RELOAD', '#F59E0B');
    return;
  }

  p.pistolAmmoInMag--;
  p.attackCooldown = GAME_CONFIG.combat.pistolCooldownSec;
  p.muzzleFlashTimer = 0.08;
  p.recentLoudActionTimer = 3.5;

  const suppressed = engine.isSuppressorAttached();
  const baseDmg = suppressed
    ? GAME_CONFIG.combat.pistolDamageSuppressed
    : GAME_CONFIG.combat.pistolDamageLoud;
  const dmg = Math.round(baseDmg * engine.madmanMods.damageMult);
  const speed = GAME_CONFIG.combat.pistolProjectileSpeed;

  engine.projectiles.push({
    id: `p_shot_${Date.now()}_${Math.random()}`,
    x: p.x + Math.cos(p.facing) * 14,
    y: p.y + Math.sin(p.facing) * 14,
    vx: Math.cos(p.facing) * speed,
    vy: Math.sin(p.facing) * speed,
    fromPlayer: true,
    damage: dmg,
    isSilent: suppressed,
    stunSec: 0,
    ttl: 0.9,
    color: suppressed ? '#A78BFA' : '#FEF08A',
  });

  soundEngine.playGunshot(suppressed);
  engine.authorizeLethalForce('fired a firearm');
  engine.trauma = Math.min(1, engine.trauma + (suppressed ? 0.14 : 0.32));
  engine.emitNoise(p.x, p.y, suppressed ? 'suppressed_shot' : 'gunshot');
  if (!suppressed) {
    engine.telemetry.loudShotsFired++;
  }
}

function performMeleeStrike(engine) {
  const p = engine.player;
  const floor = engine.getCurrentFloor();
  const isKnife = p.weaponState === 'knife';
  p.attackCooldown = GAME_CONFIG.combat.knifeCooldownSec;
  p.strikeSwingTimer = 0.16;
  if (isKnife) {
    soundEngine.playKnifeStab();
  } else {
    soundEngine.playPunch();
  }

  let hitAny = false;
  for (const enemy of floor.enemies) {
    if (enemy.isDown) continue;
    const dist = Math.hypot(enemy.x - p.x, enemy.y - p.y);
    const angleToEnemy = Math.atan2(enemy.y - p.y, enemy.x - p.x);
    const inAttackArc =
      Math.abs(normalizeAngle(angleToEnemy - p.facing)) <=
      GAME_CONFIG.combat.meleeArcRad;
    if (
      dist <= GAME_CONFIG.combat.knifeRangePx &&
      inAttackArc &&
      hasLineOfSight(floor.tiles, p, enemy)
    ) {
      hitAny = true;
      if (isKnife) {
        engine.authorizeLethalForce('drew a blade on patrol');
        const unaware = enemy.alertState === 'unaware' || enemy.alertState === 'suspicious';
        const enemyToPlayerAngle = angleToEnemy + Math.PI;
        const behindTarget =
          Math.cos(enemyToPlayerAngle - enemy.facing) <
          -GAME_CONFIG.combat.backstabFacingDot;
        let baseDmg = unaware
          ? GAME_CONFIG.combat.knifeDamageUnaware
          : GAME_CONFIG.combat.knifeDamageAlerted;
        if (unaware && behindTarget) {
          baseDmg += GAME_CONFIG.combat.knifeBackstabBonus;
          engine.addFloatText(enemy.x, enemy.y - 36, 'BACKSTAB!', '#FDE047');
        }
        const dmg = Math.round(baseDmg * engine.madmanMods.damageMult);
        damageEnemy(engine, enemy, dmg, true, 0);
      } else {
        // Punching NEVER authorizes lethal force; it stuns briefly and triggers an arrest attempt
        damageEnemy(
          engine,
          enemy,
          GAME_CONFIG.combat.unarmedShoveDamage,
          false,
          GAME_CONFIG.combat.unarmedStunSec
        );
        if (!enemy.isDown && enemy.archetype !== 'clerk') {
          engine.addFloatText(enemy.x, enemy.y - 36, 'ASSAULT - ARRESTING!', '#F59E0B');
        }
      }
      break;
    }
  }

  // Even a knife swing within sight of an officer counts as attempting to stab
  if (isKnife && !hitAny) {
    const witnessedKnife = floor.enemies.some(
      (e) => !e.isDown && e.archetype !== 'clerk' && Math.hypot(e.x - p.x, e.y - p.y) <= 130
    );
    if (witnessedKnife) {
      engine.authorizeLethalForce('attempted to stab an officer');
    }
  }

  if (!hitAny) {
    const breakable = floor.props.find(
      (prop) =>
        prop.breakable &&
        !prop.broken &&
        Math.hypot(prop.tx * TILE_SIZE + 16 - p.x, prop.ty * TILE_SIZE + 16 - p.y) <= 32
    );
    if (breakable) {
      breakable.broken = true;
      floor.navigationTiles = null;
      soundEngine.playGlassBreak();
      engine.emitNoise(
        breakable.tx * TILE_SIZE + 16,
        breakable.ty * TILE_SIZE + 16,
        'glass',
        '#67E8F9'
      );
      engine.spawnParticles(
        breakable.tx * TILE_SIZE + 16,
        breakable.ty * TILE_SIZE + 16,
        18,
        '#BAE6FD',
        115,
        2.5
      );
      engine.addFloatText(
        breakable.tx * TILE_SIZE + 16,
        breakable.ty * TILE_SIZE - 4,
        'GLASS SHATTERED',
        '#67E8F9'
      );
      engine.setBanner('Breaking glass carries across the room. Patrols heard that.', 2.8);
    } else {
      engine.emitNoise(p.x, p.y, 'melee_whiff');
    }
  }
}

function damageEnemy(engine, enemy, damage, causesBlood, stunSec) {
  const floor = engine.getCurrentFloor();
  enemy.hp -= damage;
  enemy.hitFlashTimer = 0.14;

  if (stunSec > 0) {
    enemy.stunTimer = Math.max(enemy.stunTimer, stunSec);
    engine.addFloatText(enemy.x, enemy.y - 24, 'STUNNED', '#38BDF8');
  }

  if (causesBlood) {
    engine.telemetry.bloodSpilled++;
    floor.bloodDecals.push({
      x: enemy.x + (Math.random() - 0.5) * 10,
      y: enemy.y + (Math.random() - 0.5) * 10,
      radius: 7 + Math.random() * 5,
      angle: Math.random() * Math.PI * 2,
      noticedByIds: [enemy.id],
    });
    engine.spawnParticles(enemy.x, enemy.y, 8, '#DC2626', 85, 3);
  }

  if (enemy.hp <= 0) {
    enemy.isDown = true;
    enemy.alertState = 'unaware';
    enemy.attackWindup = 0;
    enemy.koTimer = 0;
    engine.telemetry.enemiesNeutralized++;
    engine.addFloatText(enemy.x, enemy.y - 26, 'DOWN!', '#EF4444');
    if (enemy.carriesKeycard) {
      enemy.carriesKeycard = false;
      floor.keycardPickups.push({
        id: `drop_kc_${enemy.id}`,
        x: enemy.x,
        y: enemy.y,
        label: 'Guard Brass Keycard',
        collected: false,
      });
      engine.addFloatText(enemy.x, enemy.y - 40, 'KEYCARD DROPPED!', '#38BDF8');
    }
    gameEventBus.emit('enemy_neutralized', { enemyId: enemy.id, archetype: enemy.archetype });
  } else {
    enemy.alertState = engine.lethalAuthorized ? 'combat' : 'alerted';
    enemy.suspicion = 1;
    enemy.aggro = 1;
    enemy.investigateTarget = { x: engine.player.x, y: engine.player.y };
    enemy.investigateTimer = 8;
    engine.addFloatText(enemy.x, enemy.y - 24, `-${damage}`, '#F87171');
  }
}

export function useSelectedGadget(engine) {
  const p = engine.player;
  if (p.isHiddenInCabinet || p.gadgetCooldown > 0) return;
  const item = engine.equippedLoadout[engine.selectedSlotIndex];
  if (!item) return;

  if (item === 'combat_knife' || item === 'pistol_9mm') {
    engine.setBanner('Choose a gadget slot with 2-4 before using [Q].', 1.8);
    return;
  }

  if (item === 'lockpick') {
    engine.handlePrimaryInteract();
    return;
  }

  const count = engine.gadgetCounts[item] || 0;
  if (count <= 0) {
    soundEngine.playDryFire();
    engine.addFloatText(p.x, p.y - 24, 'OUT OF CHARGES', '#F59E0B');
    return;
  }

  const def = GADGETS[item];
  engine.gadgetCounts[item] = count - 1;
  p.gadgetCooldown = def ? def.cooldownSec : 0.8;

  if (item === 'decoy') {
    const dx = p.x + Math.cos(p.facing) * 42;
    const dy = p.y + Math.sin(p.facing) * 42;
    engine.decoys.push({
      x: dx,
      y: dy,
      ttl: GAME_CONFIG.combat.decoyDurationSec,
      pulseTimer: 0.1,
    });
    soundEngine.playGadget('decoy');
    engine.addFloatText(dx, dy - 14, 'DECOY DEPLOYED', '#38BDF8');
  } else if (item === 'smoke_canister') {
    engine.smokes.push({
      x: p.x + Math.cos(p.facing) * 26,
      y: p.y + Math.sin(p.facing) * 26,
      radius: GAME_CONFIG.combat.smokeRadiusPx,
      ttl: GAME_CONFIG.combat.smokeDurationSec,
    });
    soundEngine.playGadget('smoke');
    engine.emitNoise(p.x, p.y, 'lock_slip', '#94A3B8');
    engine.addFloatText(p.x, p.y - 24, 'SMOKE COVER', '#CBD5E1');
  } else if (item === 'emp_jammer') {
    const floor = engine.getCurrentFloor();
    const radius = GAME_CONFIG.combat.empRadiusPx;
    const disableSec = GAME_CONFIG.combat.empBaseDisableSec + engine.skillMods.empDurationBonus;
    let affected = 0;
    for (const hz of floor.hazards) {
      const dist = Math.hypot(hz.tx * TILE_SIZE + 16 - p.x, hz.ty * TILE_SIZE + 16 - p.y);
      if (dist <= radius) {
        hz.active = false;
        hz.disabledTimer = Math.max(hz.disabledTimer, disableSec);
        affected++;
      }
    }
    for (const e of floor.enemies) {
      if (e.isDown) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) <= radius) {
        e.stunTimer = Math.max(e.stunTimer, GAME_CONFIG.combat.empEnemyStunSec);
        affected++;
      }
    }
    if (affected > 0) engine.telemetry.securityDevicesDisabled++;
    soundEngine.playGadget('emp');
    engine.emitNoise(p.x, p.y, 'suppressed_shot', '#60A5FA');
    engine.spawnParticles(p.x, p.y, 18, '#60A5FA', 120, 3);
    engine.addFloatText(p.x, p.y - 24, `EMP PULSE (${affected})`, '#60A5FA');
  } else if (item === 'silenced_dart') {
    const speed = GAME_CONFIG.combat.dartProjectileSpeed;
    engine.projectiles.push({
      id: `dart_${Date.now()}`,
      x: p.x + Math.cos(p.facing) * 14,
      y: p.y + Math.sin(p.facing) * 14,
      vx: Math.cos(p.facing) * speed,
      vy: Math.sin(p.facing) * speed,
      fromPlayer: true,
      damage: 0,
      isSilent: true,
      isDart: true,
      stunSec: GAME_CONFIG.combat.dartKoSec,
      ttl: 0.9,
      color: '#34D399',
    });
    soundEngine.playGadget('dart');
    engine.emitNoise(p.x, p.y, 'dart');
  } else if (item === 'breach_charge') {
    executeBreachCharge(engine);
  }
}

function executeBreachCharge(engine) {
  const p = engine.player;
  const floor = engine.getCurrentFloor();
  const radius = GAME_CONFIG.combat.breachRadiusPx;
  let breached = 0;

  for (let ty = 0; ty < floor.height; ty++) {
    for (let tx = 0; tx < floor.width; tx++) {
      if (floor.tiles[ty][tx] === 'door_locked' || floor.tiles[ty][tx] === 'shutter_closed') {
        const d = Math.hypot(tx * TILE_SIZE + 16 - p.x, ty * TILE_SIZE + 16 - p.y);
        if (d <= radius) {
          floor.tiles[ty][tx] = 'door_open';
          floor.navigationTiles = null;
          breached++;
        }
      }
    }
  }
  for (const item of floor.interactables) {
    if (item.completed) continue;
    if (item.kind === 'safe' || item.kind === 'painting_safe' || item.kind === 'loot_case') {
      const d = Math.hypot(item.tx * TILE_SIZE + 16 - p.x, item.ty * TILE_SIZE + 16 - p.y);
      if (d <= radius) {
        resolveCompletedInteractable(engine, item);
        breached++;
      }
    }
  }

  soundEngine.playGadget('breach');
  engine.authorizeLethalForce('detonated explosives');
  p.recentLoudActionTimer = 4.5;
  engine.trauma = Math.min(1, engine.trauma + 0.55);
  engine.emitNoise(p.x, p.y, 'breach');
  engine.spawnParticles(p.x, p.y, 24, '#F97316', 140, 4);
  engine.addNotoriety(16, 'Detonated breach charge');
  engine.addFloatText(p.x, p.y - 24, breached > 0 ? 'BREACHED!' : 'BOOM!', '#F87171');
}

export function updateProjectilesAndGadgets(engine, dt) {
  const floor = engine.getCurrentFloor();
  const p = engine.player;
  if (engine.projectiles.length > GAME_CONFIG.performance.maxProjectiles) {
    engine.projectiles.splice(
      0,
      engine.projectiles.length - GAME_CONFIG.performance.maxProjectiles
    );
  }

  for (let i = engine.decoys.length - 1; i >= 0; i--) {
    const d = engine.decoys[i];
    d.ttl -= dt;
    d.pulseTimer -= dt;
    if (d.pulseTimer <= 0) {
      d.pulseTimer = GAME_CONFIG.combat.decoyPulseIntervalSec;
      engine.emitNoise(d.x, d.y, 'decoy');
      soundEngine.playGadget('decoy');
    }
    if (d.ttl <= 0) engine.decoys.splice(i, 1);
  }

  for (let i = engine.smokes.length - 1; i >= 0; i--) {
    engine.smokes[i].ttl -= dt;
    if (engine.smokes[i].ttl <= 0) engine.smokes.splice(i, 1);
  }

  for (let i = engine.projectiles.length - 1; i >= 0; i--) {
    const pr = engine.projectiles[i];
    pr.ttl -= dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;

    const tx = Math.floor(pr.x / TILE_SIZE);
    const ty = Math.floor(pr.y / TILE_SIZE);
    const tile = floor.tiles[ty]?.[tx];
    if (!tile || isTileOpaque(tile) || pr.ttl <= 0) {
      engine.spawnParticles(pr.x, pr.y, 4, pr.color, 55, 2);
      engine.projectiles.splice(i, 1);
      continue;
    }

    if (pr.fromPlayer) {
      let hit = false;
      for (const e of floor.enemies) {
        if (e.isDown) continue;
        if (Math.hypot(e.x - pr.x, e.y - pr.y) <= 14) {
          if (pr.isDart) {
            e.isDown = true;
            e.koTimer = pr.stunSec;
            e.temporaryKnockout = true;
            e.alertState = 'unaware';
            engine.telemetry.enemiesNeutralized++;
            engine.addFloatText(e.x, e.y - 24, 'SLEEP KO', '#34D399');
          } else {
            damageEnemy(engine, e, pr.damage, true, 0);
          }
          hit = true;
          break;
        }
      }
      if (hit) engine.projectiles.splice(i, 1);
    } else if (!p.isHiddenInCabinet && Math.hypot(p.x - pr.x, p.y - pr.y) <= 13) {
      engine.damagePlayer(pr.damage, 'Robintown Patrol');
      engine.projectiles.splice(i, 1);
    }
  }
}

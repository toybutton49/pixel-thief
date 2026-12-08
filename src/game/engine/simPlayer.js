import { gameEventBus } from '../core/eventBus.js';
import { GAME_CONFIG } from '../data/gameConfig.js';
import { TILE_SIZE } from '../data/gameData.js';
import { REQUIRED_VAULT_KEYS } from '../data/vaultKeys.js';
import {
  findWitnessToHidingEntry,
  hasLineOfSight,
  isHidingSpotKind,
} from '../mechanics/rules.js';
import {
  isFloorTileBlocked,
  isTileOpaque,
  isTileWalkableForPlayer,
} from '../world/astar.js';
import { soundEngine } from './audio.js';
import {
  triggerDoorsAtPlayerPosition,
  updateFloorDoorAnimations,
} from './npcRoam.js';

/**
 * Player movement, circle-tile collision, footsteps/sound waves, nearby queries,
 * and hiding spot entry/exit/flush mechanics.
 */

export function createInitialPlayer(spawnX, spawnY, maxHp, pistolAmmoInMag, pistolAmmoReserve) {
  return {
    x: spawnX,
    y: spawnY,
    vx: 0,
    vy: 0,
    facing: -Math.PI / 2,
    hp: maxHp,
    maxHp,
    stamina: GAME_CONFIG.player.baseStamina,
    maxStamina: GAME_CONFIG.player.baseStamina,
    isCrouching: false,
    movementState: 'standing',
    weaponState: 'unarmed',
    pistolAmmoInMag,
    pistolAmmoReserve,
    reloadTimer: 0,
    attackCooldown: 0,
    gadgetCooldown: 0,
    strikeSwingTimer: 0,
    muzzleFlashTimer: 0,
    hitFlash: 0,
    invulnTimer: 0,
    recentLoudActionTimer: 0,
    slowTimeRemaining: 0,
    slowTimeCooldown: 0,
    inShadow: false,
    inSmoke: false,
    isHiddenInCabinet: false,
    hiddenCabinetId: null,
    hiddenCabinetKind: null,
    hiddenCompromised: false,
    preHidePos: null,
    walkDist: 0,
    footstepTimer: 0,
    creakCooldown: 0,
    scaleX: 1,
    scaleY: 1,
    hasKeycard: false,
    collectedVaultKeys: [],
    stairCooldown: 0,
    arrestProgress: 0,
    beingArrestedBy: null,
  };
}

function isPositionWalkable(floor, x, y) {
  const r = GAME_CONFIG.player.collisionRadius;
  const corners = [
    [x - r, y - r],
    [x + r, y - r],
    [x - r, y + r],
    [x + r, y + r],
  ];
  for (const [cx, cy] of corners) {
    const tx = Math.floor(cx / TILE_SIZE);
    const ty = Math.floor(cy / TILE_SIZE);
    if (ty < 0 || ty >= floor.height || tx < 0 || tx >= floor.width) return false;
    const tile = floor.tiles[ty][tx];
    if (!isTileWalkableForPlayer(tile)) return false;
    if (isFloorTileBlocked(floor, tx, ty)) return false;
  }
  return true;
}

export function updatePlayerMovement(engine, moveX, moveY, holdingRun, dt) {
  const p = engine.player;
  const floor = engine.getCurrentFloor();
  const mods = engine.skillMods;

  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.gadgetCooldown = Math.max(0, p.gadgetCooldown - dt);
  p.strikeSwingTimer = Math.max(0, p.strikeSwingTimer - dt);
  p.muzzleFlashTimer = Math.max(0, p.muzzleFlashTimer - dt);
  p.hitFlash = Math.max(0, p.hitFlash - dt);
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.recentLoudActionTimer = Math.max(0, p.recentLoudActionTimer - dt);
  p.creakCooldown = Math.max(0, p.creakCooldown - dt);
  p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 12);
  p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 12);

  if (p.reloadTimer > 0) {
    p.reloadTimer = Math.max(0, p.reloadTimer - dt);
    if (p.reloadTimer === 0) {
      const magCap = GAME_CONFIG.economy.pistolMagSize;
      const needed = magCap - p.pistolAmmoInMag;
      const loaded = Math.min(needed, p.pistolAmmoReserve);
      p.pistolAmmoInMag += loaded;
      p.pistolAmmoReserve -= loaded;
      engine.addFloatText(p.x, p.y - 24, `RELOADED (${p.pistolAmmoInMag}/${p.pistolAmmoReserve})`, '#34D399');
    }
  }

  if (p.isHiddenInCabinet) {
    p.vx = 0;
    p.vy = 0;
    p.movementState = 'crouching';
    p.stamina = Math.min(p.maxStamina, p.stamina + GAME_CONFIG.player.staminaRegenPerSec * dt);
    return;
  }

  const len = Math.hypot(moveX, moveY);
  const nx = len > 0.01 ? moveX / len : 0;
  const ny = len > 0.01 ? moveY / len : 0;
  const isMoving = len > 0.01;

  let isRunning = false;
  if (isMoving && holdingRun && p.stamina > 2) {
    p.isCrouching = false;
    isRunning = true;
    p.stamina = Math.max(0, p.stamina - GAME_CONFIG.player.staminaDrainPerSec * dt);
  } else {
    p.stamina = Math.min(p.maxStamina, p.stamina + GAME_CONFIG.player.staminaRegenPerSec * dt);
  }

  let speed = GAME_CONFIG.player.walkSpeed;
  if (isRunning) {
    speed = GAME_CONFIG.player.runSpeed;
    p.movementState = 'running';
  } else if (p.isCrouching) {
    speed = GAME_CONFIG.player.crouchSpeed;
    p.movementState = 'crouching';
  } else if (isMoving) {
    p.movementState = 'walking';
  } else {
    p.movementState = 'standing';
  }
  speed *= mods.moveSpeedMult;
  if (p.beingArrestedBy) {
    speed *= GAME_CONFIG.combat.arrestSlowMult;
  }

  p.vx = nx * speed;
  p.vy = ny * speed;

  const nextX = p.x + p.vx * dt;
  const nextY = p.y + p.vy * dt;
  triggerDoorsAtPlayerPosition(
    floor,
    nextX,
    p.y,
    GAME_CONFIG.player.collisionRadius,
    (opening) => soundEngine.playDoor(opening)
  );
  if (isPositionWalkable(floor, nextX, p.y)) {
    p.x = nextX;
  } else {
    p.vx = 0;
  }
  triggerDoorsAtPlayerPosition(
    floor,
    p.x,
    nextY,
    GAME_CONFIG.player.collisionRadius,
    (opening) => soundEngine.playDoor(opening)
  );
  if (isPositionWalkable(floor, p.x, nextY)) {
    p.y = nextY;
  } else {
    p.vy = 0;
  }

  if (isMoving) {
    p.walkDist += Math.hypot(p.vx * dt, p.vy * dt);
    p.facing = Math.atan2(ny, nx);
    p.footstepTimer -= dt;
    if (p.footstepTimer <= 0) {
      p.footstepTimer = isRunning
        ? GAME_CONFIG.player.footstepIntervalRun
        : p.isCrouching
          ? GAME_CONFIG.player.footstepIntervalCrouch
          : GAME_CONFIG.player.footstepIntervalWalk;
      const source = isRunning ? 'sprint' : p.isCrouching ? 'sneak' : 'walk';
      engine.emitNoise(p.x, p.y, source);
      soundEngine.playFootstep(isRunning);
    }
  } else {
    p.footstepTimer = 0.08;
  }

  const ptx = Math.floor(p.x / TILE_SIZE);
  const pty = Math.floor(p.y / TILE_SIZE);
  const tile = floor.tiles[pty]?.[ptx];
  p.inShadow = tile === 'shadow_cover';
  p.inSmoke = engine.smokes.some((s) => Math.hypot(s.x - p.x, s.y - p.y) <= s.radius);

  if (tile === 'creaky_floor' && isMoving && !p.isCrouching && p.creakCooldown <= 0) {
    p.creakCooldown = 1.4;
    soundEngine.playCreak();
    engine.emitNoise(p.x, p.y, 'creak');
    engine.addFloatText(p.x, p.y - 22, 'CREAK!', '#F59E0B');
  }

  p.stairCooldown = Math.max(0, (p.stairCooldown || 0) - dt);

  updateFloorDoorAnimations(floor, p, dt, (opening) => soundEngine.playDoor(opening));

  // Walk-over auto-pickup for Vault Keys, Cash, and Door Keycards
  for (const vk of floor.vaultKeyPickups || []) {
    if (vk.collected) continue;
    if (Math.hypot(vk.x - p.x, vk.y - p.y) <= 22) {
      vk.collected = true;
      if (!p.collectedVaultKeys.includes(vk.keyId)) {
        p.collectedVaultKeys.push(vk.keyId);
      }
      const count = p.collectedVaultKeys.length;
      soundEngine.playLoot();
      engine.spawnParticles(vk.x, vk.y, 16, vk.color, 85, 3);
      engine.addFloatText(vk.x, vk.y - 18, `${vk.shortName.toUpperCase()} (${count}/${REQUIRED_VAULT_KEYS})`, vk.color);
      gameEventBus.emit('vault_key_found', { keyId: vk.keyId, count });
      if (count >= REQUIRED_VAULT_KEYS) {
        engine.setBanner('ALL 4 VAULT KEYS FOUND! Find and unlock the Primary Safe!', 3.8);
      } else {
        engine.setBanner(`Found ${vk.name} (${count}/${REQUIRED_VAULT_KEYS} Vault Keys).`, 2.4);
      }
    }
  }

  for (const cash of floor.cashPickups) {
    if (cash.collected) continue;
    if (Math.hypot(cash.x - p.x, cash.y - p.y) <= 22) {
      cash.collected = true;
      engine.looseCashPicked += cash.value;
      soundEngine.playCoinPickup();
      engine.addFloatText(cash.x, cash.y - 16, `+$${cash.value}`, '#34D399');
      engine.spawnParticles(cash.x, cash.y, 10, '#34D399', 65, 3);
      gameEventBus.emit('loot_picked', { amount: cash.value, kind: cash.kind });
    }
  }

  for (const kc of floor.keycardPickups) {
    if (kc.collected) continue;
    if (Math.hypot(kc.x - p.x, kc.y - p.y) <= 22) {
      kc.collected = true;
      p.hasKeycard = true;
      soundEngine.playLoot();
      engine.addFloatText(kc.x, kc.y - 16, 'KEYCARD ACQUIRED', '#38BDF8');
      engine.setBanner('Security Keycard acquired: unlocks locked doors instantly.', 2.6);
    }
  }

  // Stepping onto a staircase tile immediately loads the connected floor
  if (p.stairCooldown <= 0 && (tile === 'stairs_up' || tile === 'stairs_down')) {
    const st = floor.stairs.find((s) => s.tx === ptx && s.ty === pty);
    if (st) {
      p.stairCooldown = 0.9;
      const landTx = st.targetLandingTx !== undefined ? st.targetLandingTx : st.targetTx;
      const landTy = st.targetLandingTy !== undefined ? st.targetLandingTy : st.targetTy;
      engine.switchFloor(st.targetFloor, landTx, landTy, st.targetDoorTx, st.targetDoorTy);
      return;
    }
  }

  // Extraction is triggered deliberately by pressing [E] at the Getaway Van
}

export function getInteractionRadius(engine) {
  return engine.settings?.interactionAssist === false ? 42 : 54;
}

function hasClearApproach(tiles, from, target) {
  const targetTx = Math.floor(target.x / TILE_SIZE);
  const targetTy = Math.floor(target.y / TILE_SIZE);
  const distance = Math.hypot(target.x - from.x, target.y - from.y);
  const steps = Math.max(2, Math.ceil(distance / 4));
  for (let index = 1; index < steps; index++) {
    const ratio = index / steps;
    const tx = Math.floor((from.x + (target.x - from.x) * ratio) / TILE_SIZE);
    const ty = Math.floor((from.y + (target.y - from.y) * ratio) / TILE_SIZE);
    if (tx === targetTx && ty === targetTy) continue;
    if (isTileOpaque(tiles[ty]?.[tx])) return false;
  }
  return true;
}

export function findNearbyInteractable(floor, player, maxDistance = 42) {
  let best = null;
  let bestDist = maxDistance;
  for (const item of floor.interactables) {
    const isHide = isHidingSpotKind(item.kind);
    if (item.completed && !isHide) continue;
    if (item.kind === 'locked_door') continue;
    const target = {
      x: item.tx * TILE_SIZE + 16,
      y: item.ty * TILE_SIZE + 16,
    };
    if (!hasClearApproach(floor.tiles, player, target)) continue;
    const d = Math.hypot(target.x - player.x, target.y - player.y);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return best;
}

export function findNearbyLockedDoor(floor, player, maxDistance = 44) {
  const ptx = Math.floor(player.x / TILE_SIZE);
  const pty = Math.floor(player.y / TILE_SIZE);
  let best = null;
  let bestDist = maxDistance;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const tx = ptx + dx;
      const ty = pty + dy;
      if (floor.tiles[ty]?.[tx] === 'door_locked') {
        const target = { x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 16 };
        if (!hasClearApproach(floor.tiles, player, target)) continue;
        const d = Math.hypot(target.x - player.x, target.y - player.y);
        if (d < bestDist) {
          bestDist = d;
          best = { tx, ty };
        }
      }
    }
  }
  return best;
}

export function findNearbyDoor(floor, player, maxDistance = 42) {
  const ptx = Math.floor(player.x / TILE_SIZE);
  const pty = Math.floor(player.y / TILE_SIZE);
  let best = null;
  let bestDist = maxDistance;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tx = ptx + dx;
      const ty = pty + dy;
      const tile = floor.tiles[ty]?.[tx];
      if (tile !== 'door_open' && tile !== 'door_closed') continue;
      const target = { x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 16 };
      if (!hasClearApproach(floor.tiles, player, target)) continue;
      const distance = Math.hypot(target.x - player.x, target.y - player.y);
      if (distance < bestDist) {
        bestDist = distance;
        best = { tx, ty, tile };
      }
    }
  }
  return best;
}

export function findNearbyDownedBody(floor, player, maxDistance = 38) {
  let best = null;
  let bestDist = maxDistance;
  for (const enemy of floor.enemies) {
    if (!enemy.isDown || enemy.isConcealed) continue;
    if (!hasLineOfSight(floor.tiles, player, enemy)) continue;
    const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    if (distance < bestDist) {
      bestDist = distance;
      best = enemy;
    }
  }
  return best;
}

export function toggleHidingSpot(engine, item) {
  const p = engine.player;
  const floor = engine.getCurrentFloor();

  if (p.isHiddenInCabinet) {
    p.isHiddenInCabinet = false;
    p.hiddenCabinetId = null;
    p.hiddenCabinetKind = null;
    p.hiddenCompromised = false;
    if (p.preHidePos) {
      p.x = p.preHidePos.x;
      p.y = p.preHidePos.y;
      p.preHidePos = null;
    }
    soundEngine.playHideToggle(false);
    engine.addFloatText(p.x, p.y - 22, 'EXITED COVER', '#38BDF8');
    return;
  }

  if (item.containsBody) {
    soundEngine.playDryFire();
    engine.setBanner('This hiding place already contains a body. Its occupant cannot be removed.', 2.8);
    return;
  }

  const witness = findWitnessToHidingEntry(
    floor.enemies,
    { x: p.x, y: p.y },
    floor.tiles,
    floor.blackoutTimer > 0,
    engine.skillMods.enemyNoticeDistMult
  );
  p.preHidePos = { x: p.x, y: p.y };
  p.isHiddenInCabinet = true;
  p.hiddenCabinetId = item.id;
  p.hiddenCabinetKind = item.kind;
  p.hiddenCompromised = Boolean(witness);
  p.x = item.tx * TILE_SIZE + 16;
  p.y = item.ty * TILE_SIZE + 16;
  soundEngine.playHideToggle(true);

  if (witness) {
    witness.investigateTarget = { x: p.x, y: p.y };
    witness.investigateTimer = 8;
    engine.addFloatText(p.x, p.y - 24, 'COVER SPOTTED!', '#EF4444');
    engine.setBanner(`${witness.name} saw you slip into cover!`, 2.6);
  } else {
    engine.addFloatText(p.x, p.y - 24, 'HIDDEN', '#38BDF8');
  }
}

export function flushPlayerFromCover(engine, officerName) {
  const p = engine.player;
  if (!p.isHiddenInCabinet) return;
  p.isHiddenInCabinet = false;
  p.hiddenCabinetId = null;
  p.hiddenCabinetKind = null;
  p.hiddenCompromised = false;
  if (p.preHidePos) {
    p.x = p.preHidePos.x;
    p.y = p.preHidePos.y;
    p.preHidePos = null;
  }
  soundEngine.playAlarm();
  engine.addFloatText(p.x, p.y - 26, 'FLUSHED OUT!', '#EF4444');
  engine.setBanner(`${officerName} pulled you out of hiding!`, 2.6);
}

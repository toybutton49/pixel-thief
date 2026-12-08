import { gameEventBus } from '../core/eventBus.js';
import { GAME_CONFIG } from '../data/gameConfig.js';
import { TILE_SIZE } from '../data/gameData.js';
import { REQUIRED_VAULT_KEYS } from '../data/vaultKeys.js';
import {
  createTimingChallenge,
  isHidingSpotKind,
  stepTimingAttempt,
} from '../mechanics/rules.js';
import { soundEngine } from './audio.js';
import { toggleRegularDoor } from './doorInteractions.js';
import {
  dropBody,
  pickupBody,
  concealBody,
} from './bodyInteractions.js';
import {
  collectPickup,
} from './pickupInteractions.js';
import { resolvePrimaryInteraction } from './interactionResolver.js';
import { toggleHidingSpot } from './simPlayer.js';

function hasLockpick(engine) {
  return (
    engine.equippedLoadout.includes('lockpick') &&
    (engine.gadgetCounts.lockpick || 0) > 0
  );
}

/**
 * Context interaction prompts, [E] main interact flow, Break the Safe 4-key gating,
 * Lockpick Rig gating, and Precision Timing Lock execution.
 */

export function buildContextPrompt(engine) {
  return resolvePrimaryInteraction(engine)?.label || null;
}

export function handlePrimaryInteract(engine) {
  const floor = engine.getCurrentFloor();
  const p = engine.player;
  const action = resolvePrimaryInteraction(engine);
  if (!action) return;

  if (action.type === 'exit_cover') {
    toggleHidingSpot(engine, null);
    return;
  }

  if (action.type === 'door') {
    toggleRegularDoor(engine, floor, action.target);
    return;
  }

  if (action.type === 'extraction') {
    if (engine.isPrimaryComplete()) {
      engine.startOutroExfil();
    } else {
      soundEngine.playDryFire();
      engine.setBanner('Crack the Primary Safe before boarding the Getaway Van!', 2.6);
    }
    return;
  }

  if (action.type === 'locked_door') {
    const lockedDoor = action.target;
    if (p.hasKeycard) {
      floor.tiles[lockedDoor.ty][lockedDoor.tx] = 'door_open';
      floor.navigationTiles = null;
      soundEngine.playPinClear();
      engine.addFloatText(lockedDoor.tx * TILE_SIZE + 16, lockedDoor.ty * TILE_SIZE, 'KEYCARD UNLOCKED', '#38BDF8');
      return;
    }
    if (!hasLockpick(engine)) {
      soundEngine.playDryFire();
      engine.setBanner('Equip a Lockpick Rig or use a keycard.', 2.6);
      return;
    }
    engine.activeTimingTarget = { type: 'locked_door', tx: lockedDoor.tx, ty: lockedDoor.ty };
    engine.gadgetCounts.lockpick--;
    engine.activeTiming = createTimingChallenge(
      `door_${lockedDoor.tx}_${lockedDoor.ty}`,
      'Pick Locked Door',
      'locked_door',
      engine.map.securityLevel,
      engine.skillMods,
      true,
      engine.intelOwned.has('security_codes'),
      engine.madmanMods.timingZoneBonus
    );
    return;
  }

  if (action.type === 'conceal_carried_body') {
    concealBody(engine, action.target);
    return;
  }
  if (action.type === 'drop_body') {
    dropBody(engine);
    return;
  }
  if (action.type === 'pickup_body') {
    pickupBody(engine, action.target);
    return;
  }
  if (action.type === 'pickup') {
    collectPickup(engine, action.target);
    return;
  }
  if (action.type === 'stair') {
    const stair = action.target;
    if (p.stairCooldown > 0) return;
    const landTx = stair.targetLandingTx ?? stair.targetTx;
    const landTy = stair.targetLandingTy ?? stair.targetTy;
    engine.switchFloor(
      stair.targetFloor,
      landTx,
      landTy,
      stair.targetDoorTx,
      stair.targetDoorTy
    );
    return;
  }

  const item = action.target;

  if (isHidingSpotKind(item.kind)) {
    toggleHidingSpot(engine, item);
    return;
  }

  if (item.kind === 'vent_grate') {
    const destX = item.targetTx * TILE_SIZE + 16;
    const destY = item.targetTy * TILE_SIZE + 16;
    engine.spawnParticles(p.x, p.y, 10, '#94A3B8', 50, 2.5);
    p.x = destX;
    p.y = destY;
    p.isCrouching = true;
    soundEngine.playPinHit();
    engine.emitNoise(destX, destY, 'vent_crawl');
    engine.spawnParticles(destX, destY, 12, '#38BDF8', 65, 2.5);
    engine.addFloatText(destX, destY - 18, 'VENT BYPASS', '#38BDF8');
    engine.setBanner('Slipped through the interior air-vent into the adjacent wing.', 2.2);
    return;
  }

  if (item.kind === 'medkit_station') {
    if (p.hp >= p.maxHp) {
      engine.addFloatText(p.x, p.y - 20, 'HP ALREADY FULL', '#94A3B8');
      return;
    }
    const heal = Math.min(GAME_CONFIG.player.medkitHealAmount, p.maxHp - p.hp);
    p.hp = Math.min(p.maxHp, p.hp + heal);
    item.completed = true;
    soundEngine.playCoinPickup();
    engine.spawnParticles(p.x, p.y, 14, '#34D399', 80, 3);
    engine.addFloatText(p.x, p.y - 22, `+${Math.round(heal)} HP`, '#34D399');
    engine.setBanner(`Patched up at First-Aid Cabinet (+${Math.round(heal)} HP).`, 2.4);
    return;
  }

  if (item.isPrimary && p.collectedVaultKeys.length < REQUIRED_VAULT_KEYS) {
    const missing = REQUIRED_VAULT_KEYS - p.collectedVaultKeys.length;
    soundEngine.playDryFire();
    engine.addFloatText(item.tx * TILE_SIZE + 16, item.ty * TILE_SIZE - 6, `NEED ${missing} MORE KEYS`, '#F59E0B');
    engine.setBanner(
      `Safe locked! Explore to find all 4 Vault Keys (${p.collectedVaultKeys.length}/${REQUIRED_VAULT_KEYS}).`,
      3.0
    );
    return;
  }

  if (item.requiresTool === 'lockpick' && !hasLockpick(engine)) {
    soundEngine.playDryFire();
    engine.setBanner(`Cannot crack ${item.label}: bring a Lockpick Rig!`, 2.6);
    return;
  }

  const usedLockpick = item.requiresTool === 'lockpick';
  if (usedLockpick) engine.gadgetCounts.lockpick--;
  engine.activeTimingTarget = { type: 'interactable', item };
  engine.activeTiming = createTimingChallenge(
    item.id,
    item.label,
    item.kind,
    item.difficulty || engine.map.securityLevel,
    engine.skillMods,
    usedLockpick,
    engine.intelOwned.has('security_codes'),
    engine.madmanMods.timingZoneBonus
  );
}

export function updateActiveTiming(engine, dt) {
  const ch = engine.activeTiming;
  if (!ch) return;
  ch.cursorPos += ch.cursorDir * ch.speed * dt;
  if (ch.cursorPos >= 0.96) {
    ch.cursorPos = 0.96;
    ch.cursorDir = -1;
  } else if (ch.cursorPos <= 0.04) {
    ch.cursorPos = 0.04;
    ch.cursorDir = 1;
  }
  if (ch.feedbackTimer > 0) {
    ch.feedbackTimer = Math.max(0, ch.feedbackTimer - dt);
  }
}

export function triggerTimingHit(engine) {
  const ch = engine.activeTiming;
  if (!ch) return;
  const seedOffset = 0.29 + ((engine.map ? engine.map.seed : 13) % 7) * 0.05;
  const { next, result } = stepTimingAttempt(ch, seedOffset);
  engine.activeTiming = next;

  if (result === 'pin_cleared') {
    soundEngine.playPinHit();
    return;
  }

  if (result === 'miss') {
    soundEngine.playPinMiss();
    return;
  }

  if (result === 'failed') {
    soundEngine.playAlarm();
    engine.triggerAlarm('Lock tumbler slipped: silent alarm tripped!', engine.player.x, engine.player.y);
    engine.addNotoriety(GAME_CONFIG.security.notorietyAlarmDelta, 'Failed precision lock timing');
    engine.activeTiming = null;
    engine.activeTimingTarget = null;
    return;
  }

  // Completed cleanly!
  soundEngine.playPinClear();
  const target = engine.activeTimingTarget;
  engine.activeTiming = null;
  engine.activeTimingTarget = null;
  if (!target) return;

  if (target.type === 'locked_door') {
    const floor = engine.getCurrentFloor();
    floor.tiles[target.ty][target.tx] = 'door_open';
    floor.navigationTiles = null;
    engine.addFloatText(target.tx * TILE_SIZE + 16, target.ty * TILE_SIZE, 'DOOR PICKED', '#34D399');
    return;
  }

  resolveCompletedInteractable(engine, target.item);
}

export function resolveCompletedInteractable(engine, item) {
  if (
    item.isPrimary &&
    engine.player.collectedVaultKeys.length < REQUIRED_VAULT_KEYS
  ) {
    engine.setBanner(
      `Target remains sealed. Recover all ${REQUIRED_VAULT_KEYS} Vault Keys first.`,
      2.8
    );
    return false;
  }
  const floor = engine.getCurrentFloor();
  item.completed = true;
  floor.navigationTiles = null;
  const ix = item.tx * TILE_SIZE + 16;
  const iy = item.ty * TILE_SIZE + 16;

  if (item.kind === 'fuse_box') {
    floor.blackoutTimer = GAME_CONFIG.security.blackoutDurationSec;
    engine.telemetry.securityDevicesDisabled++;
    engine.telemetry.sideActivitiesDone++;
    engine.emitNoise(ix, iy, 'blackout');
    engine.addFloatText(ix, iy - 16, `${floor.code} BLACKOUT!`, '#38BDF8');
    engine.setBanner(`${floor.code} power cut for ${GAME_CONFIG.security.blackoutDurationSec}s: cameras & lasers offline!`, 3.0);
    return;
  }

  if (item.kind === 'alarm_panel' || item.kind === 'alarm_box') {
    floor.alarmsDisabled = true;
    engine.telemetry.alarmsSabotaged = true;
    engine.telemetry.securityDevicesDisabled++;
    engine.telemetry.sideActivitiesDone++;
    engine.addFloatText(ix, iy - 16, 'ALARMS CUT', '#38BDF8');
    engine.setBanner(`${floor.code} alarm junction severed: hazards can no longer trip alarms.`, 3.0);
    return;
  }

  if (item.kind === 'cctv_terminal') {
    for (const hz of floor.hazards) {
      if (hz.kind === 'camera') {
        hz.active = false;
        hz.disabledTimer = 999;
      }
    }
    engine.telemetry.cctvErased = true;
    engine.telemetry.securityDevicesDisabled++;
    engine.telemetry.sideActivitiesDone++;
    engine.addFloatText(ix, iy - 16, 'CCTV WIPED', '#34D399');
    engine.setBanner('CCTV tapes wiped and floor cameras disabled! (+Madman Standing)', 3.0);
    return;
  }

  // Loot / Primary / Side / Bonus Safe
  engine.carriedLoot += item.value;
  if (item.kind === 'safe' || item.kind === 'painting_safe' || item.kind === 'vault_terminal') {
    engine.telemetry.safesCracked++;
  }
  if (!item.isPrimary) {
    engine.telemetry.sideActivitiesDone++;
  }

  soundEngine.playLoot();
  engine.spawnParticles(ix, iy, 16, '#FBBF24', 90, 3);
  engine.addFloatText(ix, iy - 18, `+$${item.value} LOOT`, '#FBBF24');

  if (item.isPrimary) {
    engine.setBanner(`Primary target "${item.label}" secured! Head to the 1F getaway van!`, 4.0);
    gameEventBus.emit('primary_secured', { label: item.label, value: item.value });
  } else if (item.isSideObjective) {
    engine.setBanner(`Bonus objective "${item.label}" secured!`, 3.2);
  }
  return true;
}

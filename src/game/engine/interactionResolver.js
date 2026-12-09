import { GAME_CONFIG } from '../data/gameConfig.js';
import { TILE_SIZE, XBOX_BUTTON_LABELS } from '../data/gameData.js';
import { REQUIRED_VAULT_KEYS } from '../data/vaultKeys.js';
import {
  getHidingSpotPrompt,
  isHidingSpotKind,
} from '../mechanics/rules.js';
import {
  findCarriedBody,
  findNearbyMovableBody,
} from './bodyInteractions.js';
import { isPlayerAtExtractionVan } from './missionCinematics.js';
import { findNearbyManualPickup, pickupPrompt } from './pickupInteractions.js';
import {
  findNearbyInteractable,
  findNearbyLockedDoor,
  getInteractionRadius,
} from './simPlayer.js';

function interactionKey(engine) {
  if (engine.inputScheme === 'gamepad') {
    return XBOX_BUTTON_LABELS[engine.settings.gamepadBindings?.interact ?? 0];
  }
  return (engine.settings.keyBindings?.interact || 'KeyE')
    .replace('Key', '')
    .replace('Digit', '');
}

function interaction(type, label, target, distance, position) {
  return { type, label, target, distance, x: position.x, y: position.y };
}

function hasLockpick(engine) {
  return (
    engine.equippedLoadout.includes('lockpick') &&
    (engine.gadgetCounts.lockpick || 0) > 0
  );
}

function itemLabel(engine, item) {
  const key = interactionKey(engine);
  if (isHidingSpotKind(item.kind)) {
    if (item.containsBody) return 'Occupied: body cannot be removed';
    return `[${key}] ${getHidingSpotPrompt(item.kind, false)}`;
  }
  if (item.kind === 'vent_grate') return `[${key}] Slip Through Vent`;
  if (item.kind === 'fuse_box' && engine.getCurrentFloor().blackoutTimer > 0) {
    return `Power Offline: ${Math.ceil(engine.getCurrentFloor().blackoutTimer)}s`;
  }
  if (item.kind === 'medkit_station') {
    return engine.player.hp >= engine.player.maxHp
      ? 'First-Aid Cabinet (Health Full)'
      : `[${key}] Use First-Aid Cabinet (+${GAME_CONFIG.player.medkitHealAmount})`;
  }
  if (item.isPrimary && engine.player.collectedVaultKeys.length < REQUIRED_VAULT_KEYS) {
    return `Target Sealed: Vault Keys ${engine.player.collectedVaultKeys.length}/${REQUIRED_VAULT_KEYS}`;
  }
  if (item.requiresTool === 'lockpick' && !hasLockpick(engine)) {
    return `${item.label} (Requires Equipped Lockpick)`;
  }
  return `[${key}] ${item.isPrimary ? 'Unlock' : 'Use'} ${item.label}`;
}

export function resolvePrimaryInteraction(engine) {
  const floor = engine.getCurrentFloor();
  const player = engine.player;
  if (!floor || !player) return null;
  const key = interactionKey(engine);
  if (player.isHiddenInCabinet) {
    return interaction(
      'exit_cover',
      `[${key}] ${getHidingSpotPrompt(player.hiddenCabinetKind || 'hiding_cabinet', true)}`,
      null,
      0,
      player
    );
  }
  if (isPlayerAtExtractionVan(engine)) {
    return interaction(
      'extraction',
      engine.isPrimaryComplete()
        ? `[${key}] Board Getaway Van`
        : 'Getaway Van: secure target first',
      null,
      0,
      player
    );
  }

  const radius = getInteractionRadius();
  const candidates = [];
  const carriedBody = findCarriedBody(floor, player);
  const foundItem = findNearbyInteractable(floor, player, radius);
  const item =
    foundItem?.isPrimary && engine.isPrimaryVaultRevealed?.() === false
      ? null
      : foundItem;
  if (carriedBody && isHidingSpotKind(item?.kind) && !item.containsBody) {
    const position = {
      x: item.tx * TILE_SIZE + 16,
      y: item.ty * TILE_SIZE + 16,
    };
    candidates.push(interaction(
      'conceal_carried_body',
      `[${key}] Conceal Carried Body`,
      item,
      Math.hypot(position.x - player.x, position.y - player.y),
      position
    ));
  } else if (carriedBody) {
    candidates.push(interaction(
      'drop_body',
      `[${key}] Drop Body`,
      carriedBody,
      0,
      player
    ));
  }

  const lockedDoor = findNearbyLockedDoor(floor, player, radius);
  if (lockedDoor) {
    const position = {
      x: lockedDoor.tx * TILE_SIZE + 16,
      y: lockedDoor.ty * TILE_SIZE + 16,
    };
    candidates.push(interaction(
      'locked_door',
      player.hasKeycard
        ? `[${key}] Swipe Keycard`
        : hasLockpick(engine)
          ? `[${key}] Pick Locked Door`
          : 'Locked Door: equip Lockpick or find Keycard',
      lockedDoor,
      Math.hypot(position.x - player.x, position.y - player.y),
      position
    ));
  }

  const body = findNearbyMovableBody(floor, player, radius);
  if (body) {
    candidates.push(interaction(
      'pickup_body',
      `[${key}] Move ${body.name}'s Body`,
      body,
      Math.hypot(body.x - player.x, body.y - player.y),
      body
    ));
  }

  const pickup = findNearbyManualPickup(floor, player, radius);
  if (pickup) {
    candidates.push(interaction(
      'pickup',
      `[${key}] ${pickupPrompt(pickup)}`,
      pickup,
      Math.hypot(pickup.x - player.x, pickup.y - player.y),
      pickup
    ));
  }

  if (item) {
    const position = {
      x: item.tx * TILE_SIZE + 16,
      y: item.ty * TILE_SIZE + 16,
    };
    candidates.push(interaction(
      'item',
      itemLabel(engine, item),
      item,
      Math.hypot(position.x - player.x, position.y - player.y),
      position
    ));
  }

  candidates.sort((left, right) => left.distance - right.distance);
  return candidates[0] || null;
}

import { GAME_CONFIG } from '../data/gameConfig.js';
import { REQUIRED_VAULT_KEYS } from '../data/vaultKeys.js';
import { hasLineOfSight } from '../mechanics/rules.js';
import { gameEventBus } from '../core/eventBus.js';
import { soundEngine } from './audio.js';

function pickupEntry(kind, pickup, x, y) {
  return { kind, pickup, x, y };
}

function nearbyPickup(candidates, floor, player, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const candidate of candidates) {
    if (!hasLineOfSight(floor.tiles, player, candidate)) continue;
    const distance = Math.hypot(candidate.x - player.x, candidate.y - player.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = candidate;
    }
  }
  return best;
}

export function findNearbyAutomaticPickup(floor, player, maxDistance = 42) {
  const candidates = [];
  for (const cash of floor.cashPickups || []) {
    if (!cash.collected) candidates.push(pickupEntry('cash', cash, cash.x, cash.y));
  }
  for (const keycard of floor.keycardPickups || []) {
    if (!keycard.collected) {
      candidates.push(pickupEntry('keycard', keycard, keycard.x, keycard.y));
    }
  }
  return nearbyPickup(candidates, floor, player, maxDistance);
}

export function findNearbyManualPickup(floor, player, maxDistance = 42) {
  const candidates = [];
  for (const key of floor.vaultKeyPickups || []) {
    if (!key.collected) candidates.push(pickupEntry('vault_key', key, key.x, key.y));
  }
  return nearbyPickup(candidates, floor, player, maxDistance);
}

export function findNearbyPickup(floor, player, maxDistance = 42) {
  return (
    findNearbyAutomaticPickup(floor, player, maxDistance) ||
    findNearbyManualPickup(floor, player, maxDistance)
  );
}

export function collectPickup(engine, target) {
  if (!target?.pickup || target.pickup.collected) return false;
  const pickup = target.pickup;
  pickup.collected = true;
  if (target.kind === 'cash') {
    engine.looseCashPicked += pickup.value;
    soundEngine.playCoinPickup();
    engine.addFloatText(pickup.x, pickup.y - 16, `+$${pickup.value}`, '#34D399');
    engine.spawnParticles(pickup.x, pickup.y, 10, '#34D399', 65, 3);
    gameEventBus.emit('loot_picked', { amount: pickup.value, kind: pickup.kind });
    return true;
  }
  if (target.kind === 'keycard') {
    engine.player.hasKeycard = true;
    soundEngine.playLoot();
    engine.addFloatText(pickup.x, pickup.y - 16, 'KEYCARD ACQUIRED', '#38BDF8');
    engine.setBanner('Security Keycard acquired: unlocks locked doors instantly.', 2.6);
    return true;
  }
  const key = pickup;
  if (!engine.player.collectedVaultKeys.includes(key.keyId)) {
    engine.player.collectedVaultKeys.push(key.keyId);
  }
  const count = engine.player.collectedVaultKeys.length;
  soundEngine.playLoot();
  engine.spawnParticles(key.x, key.y, 16, key.color, 85, 3);
  engine.addFloatText(
    key.x,
    key.y - 18,
    `${key.shortName.toUpperCase()} (${count}/${REQUIRED_VAULT_KEYS})`,
    key.color
  );
  gameEventBus.emit('vault_key_found', { keyId: key.keyId, count });
  if (count >= REQUIRED_VAULT_KEYS) {
    engine.player.vaultRevealed = true;
    engine.vaultRevealNoticeTimer = GAME_CONFIG.overlays.vaultRevealDurationSec;
    for (const floor of engine.map?.floors || []) {
      for (const item of floor.interactables || []) {
        if (item.isPrimary) item.vaultRevealed = true;
      }
    }
  }
  engine.setBanner(
    count >= REQUIRED_VAULT_KEYS
      ? 'All four Vault Keys recovered. Find the primary target.'
      : `Found ${key.name} (${count}/${REQUIRED_VAULT_KEYS} Vault Keys).`,
    count >= REQUIRED_VAULT_KEYS ? 3.8 : 2.4
  );
  return true;
}

export function pickupPrompt(target) {
  if (target.kind === 'cash') return 'Take Cash';
  if (target.kind === 'keycard') return 'Take Security Keycard';
  return `Pick Up ${target.pickup.shortName}`;
}

import { GAME_CONFIG } from '../data/gameConfig.js';
import {
  collectPickup,
  findNearbyAutomaticPickup,
} from './pickupInteractions.js';
import { findNearbyStair } from './simPlayer.js';

export function updateAutomaticInteractions(engine) {
  const floor = engine.getCurrentFloor();
  const player = engine.player;
  if (!floor || !player || player.isHiddenInCabinet || player.carryingBodyId) return false;

  const pickup = findNearbyAutomaticPickup(
    floor,
    player,
    GAME_CONFIG.navigation.automaticPickupRadiusPx
  );
  if (pickup && collectPickup(engine, pickup)) return true;

  if (player.stairTransitionLatch || player.stairCooldown > 0) return false;

  const stair = findNearbyStair(
    floor,
    player,
    GAME_CONFIG.navigation.automaticStairRadiusPx
  );
  if (!stair) return false;

  engine.switchFloor(
    stair.targetFloor,
    stair.targetTx,
    stair.targetTy,
    stair.targetDoorTx,
    stair.targetDoorTy
  );
  return true;
}

import { TILE_SIZE } from '../data/gameData.js';
import { soundEngine } from './audio.js';
import { updateFogOfWar } from './fogOfWar.js';

export function switchEngineFloor(engine, targetFloor, tx, ty, doorTx, doorTy) {
  if (!engine.map || !engine.map.floors[targetFloor]) return false;
  engine.floorIndex = targetFloor;
  engine.player.x = tx * TILE_SIZE + TILE_SIZE / 2;
  engine.player.y = ty * TILE_SIZE + TILE_SIZE / 2;
  engine.player.vx = 0;
  engine.player.vy = 0;
  engine.player.stairCooldown = 0.9;
  engine.player.stairTransitionLatch = true;
  engine.player.arrestProgress = 0;
  engine.player.beingArrestedBy = null;

  if (doorTx !== undefined && doorTy !== undefined) {
    engine.player.facing = Math.atan2(doorTy - ty, doorTx - tx);
    const floor = engine.getCurrentFloor();
    floor.doorAnims[`${doorTx},${doorTy}`] = {
      progress: 1,
      target: 1,
      closeTimer: 1.6,
    };
    if (floor.tiles[doorTy]?.[doorTx] === 'door_closed') {
      floor.tiles[doorTy][doorTx] = 'door_open';
    }
  }

  engine.camX = engine.player.x;
  engine.camY = engine.player.y;
  engine.decoys = [];
  engine.smokes = [];
  engine.projectiles = [];
  engine.ripples = [];
  const floor = engine.getCurrentFloor();
  engine.setBanner(`Entered ${floor.name}`, 2);
  soundEngine.playDoor(true);
  engine.pushHud();
  updateFogOfWar(engine, true);
  engine.requestMissionCheckpoint();
  return true;
}

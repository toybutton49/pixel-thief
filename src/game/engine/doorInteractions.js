import { TILE_SIZE } from '../data/gameData.js';
import { soundEngine } from './audio.js';

export function toggleRegularDoor(engine, floor, door) {
  const opening = door.tile === 'door_closed';
  if (!opening) {
    const centerX = door.tx * TILE_SIZE + TILE_SIZE / 2;
    const centerY = door.ty * TILE_SIZE + TILE_SIZE / 2;
    if (Math.hypot(engine.player.x - centerX, engine.player.y - centerY) < TILE_SIZE / 2) {
      engine.setBanner('Step clear of the doorway before closing it.', 1.8);
      return false;
    }
  }
  const key = `${door.tx},${door.ty}`;
  if (!floor.doorAnims) floor.doorAnims = {};
  floor.doorAnims[key] = {
    progress: opening ? 0 : 1,
    target: opening ? 1 : 0,
    closeTimer: 0.28,
    autoClose: true,
  };
  floor.tiles[door.ty][door.tx] = opening ? 'door_open' : 'door_closed';
  soundEngine.playDoor(opening);
  engine.addFloatText(
    door.tx * TILE_SIZE + 16,
    door.ty * TILE_SIZE,
    opening ? 'DOOR OPENED' : 'DOOR CLOSED',
    opening ? '#38BDF8' : '#94A3B8'
  );
  return true;
}

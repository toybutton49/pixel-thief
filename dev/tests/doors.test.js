import assert from 'node:assert/strict';
import test from 'node:test';
import {
  triggerDoorsAtPlayerPosition,
  updateFloorDoorAnimations,
} from '../../src/game/engine/npcRoam.js';
import { isTileWalkableForPlayer } from '../../src/game/world/astar.js';

test('Doors auto-open on contact, stay open in use, and close after departure', () => {
  const floor = {
    tiles: [['door_closed', 'door_locked']],
    enemies: [],
    doorAnims: {},
  };
  const player = { x: 16, y: 16, isHiddenInCabinet: false };

  triggerDoorsAtPlayerPosition(floor, 4, 16, 10, null);
  assert.equal(floor.tiles[0][0], 'door_open');
  assert.equal(floor.tiles[0][1], 'door_locked');

  updateFloorDoorAnimations(floor, player, 0.2, null);
  assert.equal(floor.tiles[0][0], 'door_open');

  player.x = 500;
  player.y = 500;
  updateFloorDoorAnimations(floor, player, 0.25, null);
  updateFloorDoorAnimations(floor, player, 0.25, null);
  assert.equal(floor.tiles[0][0], 'door_closed');
  assert.equal(isTileWalkableForPlayer('door_closed'), false);
  assert.equal(isTileWalkableForPlayer('door_open'), true);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_SETTINGS,
  XBOX_BUTTON_LABELS,
} from '../../src/game/data/gameData.js';
import {
  PRIMARY_ACTION_KEY,
  normalizeKeyBindings,
} from '../../src/game/data/controlDefaults.js';

test('Default keyboard and Xbox bindings are complete and conflict-free', () => {
  const keyActions = [
    'moveUp', 'moveDown', 'moveLeft', 'moveRight', 'run', 'interact',
    'crouch', 'attack', 'gadget', 'reload', 'holster', 'slowTime',
    'whistle', 'pause', 'mute', 'map', 'objectives', 'debug',
  ];
  const gamepadActions = [
    'interact', 'crouch', 'attack', 'reload', 'holster', 'gadget',
    'slowTime', 'whistle', 'run', 'map', 'pause', 'objectives',
  ];
  for (const action of keyActions) assert.ok(DEFAULT_SETTINGS.keyBindings[action]);
  for (const action of gamepadActions) {
    assert.ok(DEFAULT_SETTINGS.gamepadBindings[action] !== undefined);
  }
  assert.equal(
    new Set(Object.values(DEFAULT_SETTINGS.keyBindings)).size,
    Object.keys(DEFAULT_SETTINGS.keyBindings).length
  );
  assert.equal(XBOX_BUTTON_LABELS[DEFAULT_SETTINGS.gamepadBindings.interact], 'A');
  assert.equal(XBOX_BUTTON_LABELS[DEFAULT_SETTINGS.gamepadBindings.pause], 'Menu');
});

test('Keyboard action is permanently normalized to E', () => {
  const normalized = normalizeKeyBindings({
    ...DEFAULT_SETTINGS.keyBindings,
    interact: 'KeyF',
    attack: 'KeyE',
  });
  assert.equal(PRIMARY_ACTION_KEY, 'KeyE');
  assert.equal(normalized.interact, 'KeyE');
  assert.equal(normalized.attack, DEFAULT_SETTINGS.keyBindings.attack);
});

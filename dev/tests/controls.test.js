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
import { createInputController } from '../../src/game/engine/simInput.js';
import { HeistSimulationEngine } from '../../src/game/engine/simulation.js';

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

test('Focus loss clears held controls and pauses when configured', () => {
  let cleared = 0;
  let paused = false;
  const engine = {
    settings: { ...DEFAULT_SETTINGS, autoPauseOnFocusLoss: true },
    mode: 'playing',
    activeTiming: null,
    input: { clearHeldInput() { cleared += 1; } },
    setPaused(value) {
      this.input.clearHeldInput();
      paused = value;
      this.mode = value ? 'paused' : 'playing';
    },
  };

  HeistSimulationEngine.prototype.handleFocusLoss.call(engine);
  assert.equal(cleared, 1);
  assert.equal(paused, true);

  engine.settings.autoPauseOnFocusLoss = false;
  engine.mode = 'playing';
  HeistSimulationEngine.prototype.handleFocusLoss.call(engine);
  assert.equal(cleared, 2);
  assert.equal(engine.mode, 'playing');
});

test('Gamepads can set timing pins, cancel challenges, and close the tactical map', () => {
  const originalWindow = globalThis.window;
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancelRaf = globalThis.cancelAnimationFrame;
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false }));
  const windowTarget = new EventTarget();
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0 });
  let timingHits = 0;
  let timingCancels = 0;
  let mapToggles = 0;
  const engine = {
    canvas,
    settings: DEFAULT_SETTINGS,
    mode: 'playing',
    uiInputOnly: false,
    backgroundSuspended: false,
    activeTiming: { title: 'Test Lock' },
    overviewMapOpen: false,
    triggerTimingHit() { timingHits += 1; },
    cancelTiming() { timingCancels += 1; },
    toggleOverviewMap() { mapToggles += 1; this.overviewMapOpen = !this.overviewMapOpen; },
    setInputScheme() {},
    setPaused() {},
  };

  globalThis.window = windowTarget;
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { getGamepads: () => [{ connected: true, axes: [0, 0], buttons }] },
  });
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};

  try {
    const input = createInputController(engine);
    buttons[0].pressed = true;
    input.pollMovementAndGamepad();
    assert.equal(timingHits, 1);

    buttons[0].pressed = false;
    buttons[1].pressed = true;
    input.pollMovementAndGamepad();
    assert.equal(timingCancels, 1);

    engine.activeTiming = null;
    engine.overviewMapOpen = true;
    buttons[1].pressed = false;
    buttons[8].pressed = true;
    input.pollMovementAndGamepad();
    assert.equal(mapToggles, 1);
    assert.equal(engine.overviewMapOpen, false);
    input.destroy();
  } finally {
    globalThis.window = originalWindow;
    if (originalNavigator) {
      Object.defineProperty(globalThis, 'navigator', originalNavigator);
    } else {
      delete globalThis.navigator;
    }
    globalThis.requestAnimationFrame = originalRaf;
    globalThis.cancelAnimationFrame = originalCancelRaf;
  }
});

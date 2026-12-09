import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import {
  DEFAULT_SETTINGS,
  createInitialProgression,
} from '../../src/game/data/gameData.js';

const require = createRequire(import.meta.url);
const { resolveSaveDirectory } = require('../../electron/savePaths.cjs');

class MemoryStorage {
  constructor() {
    this.values = new Map();
    this.failWrites = false;
  }

  getItem(key) {
    return this.values.get(key) || null;
  }

  setItem(key, value) {
    if (this.failWrites) throw new Error('Quota exceeded');
    this.values.set(key, value);
  }

  removeItem(key) {
    this.values.delete(key);
  }
}

test('Career slots persist, overwrite, reload, and reject corrupt data', async () => {
  const storage = new MemoryStorage();
  globalThis.window = { localStorage: storage };
  const saves = await import('../../src/game/data/saveManager.js?career-test=1');
  const progression = createInitialProgression();

  const first = saves.saveToSlot(1, 'First Career', progression, DEFAULT_SETTINGS);
  assert.equal(saves.getLastSaveStatus().ok, true);
  assert.equal(saves.loadFromSlot(1).slot_name, 'First Career');

  const updated = { ...progression, cash: 999 };
  saves.saveToSlot(1, 'Updated Career', updated, DEFAULT_SETTINGS);
  assert.equal(saves.loadFromSlot(1).progression.cash, 999);

  const reloaded = await import('../../src/game/data/saveManager.js?career-test=2');
  assert.equal(reloaded.loadFromSlot(1).slot_name, 'Updated Career');
  assert.equal(reloaded.parseSaveFile('{bad json').ok, false);

  storage.values.set(
    'pixel_thief_robintown_save_slots_v1',
    JSON.stringify({ 1: { format: 'corrupt', progression: null } })
  );
  const corrupted = await import('../../src/game/data/saveManager.js?career-test=3');
  assert.equal(corrupted.listSaveSlots()[0].occupied, false);

  storage.failWrites = true;
  saves.saveToSlot(2, 'Quota Test', progression, DEFAULT_SETTINGS);
  assert.equal(saves.getLastSaveStatus().ok, false);
  const statusMessage = saves.getLastSaveStatus().message.toLowerCase();
  assert.equal(
    statusMessage.includes('export') ||
      statusMessage.includes('storage') ||
      statusMessage.includes('full'),
    true
  );
  assert.equal(saves.listSaveSlots()[1].occupied, true);
  delete globalThis.window;
  assert.equal(first.slot_index, 1);
});

test('Mission checkpoints round-trip and discard malformed storage', async () => {
  const storage = new MemoryStorage();
  globalThis.window = { localStorage: storage };
  const saves = await import('../../src/game/data/saveManager.js?checkpoint-test=1');
  const checkpoint = {
    format: 'pixel_thief_save_v1',
    savedAt: new Date().toISOString(),
    saveKind: 'manual',
    email: {
      id: 'job',
      missionId: 'mission_job',
      seed: 1,
      district: 'suburbs',
    },
    map: {
      floors: [{
        index: 0,
        tiles: [['floor_wood']],
        interactables: [],
        props: [],
        enemies: [],
        hazards: [],
        stairs: [],
        exploredTiles: { '1,1': true },
      }],
    },
    floorIndex: 0,
    player: { x: 16, y: 16, hp: 45, maxHp: 45 },
    settings: {
      ...DEFAULT_SETTINGS,
      controlPrompts: 'gamepad',
    },
  };

  saves.saveMissionCheckpoint(checkpoint);
  assert.equal(saves.loadMissionCheckpoint().saveKind, 'manual');
  assert.equal(
    Object.hasOwn(saves.loadMissionCheckpoint().map.floors[0], 'exploredTiles'),
    false
  );
  assert.equal(saves.loadMissionCheckpoint().settings.controlPrompts, 'gamepad');
  assert.equal(
    Object.hasOwn(saves.loadMissionCheckpoint().settings, 'interactionAssist'),
    false
  );
  storage.values.set('pixel_thief_robintown_checkpoint_v1', '{bad');
  assert.equal(saves.loadMissionCheckpoint(), null);
  delete globalThis.window;
});

test('Malformed save structures are rejected or normalized safely', async () => {
  const storage = new MemoryStorage();
  globalThis.window = { localStorage: storage };
  const saves = await import('../../src/game/data/saveManager.js?validation-test=1');
  const base = createInitialProgression();
  const career = saves.parseSaveFile(
    JSON.stringify({
      format: 'pixel_thief_save_v1',
      slot_index: 1,
      progression: { ...base, cash: 'oops', emails: [{}] },
      settings: {},
    })
  );
  assert.equal(career.ok, true);
  assert.equal(career.data.progression.cash, base.cash);
  assert.equal(career.data.progression.emails.length > 0, true);
  assert.equal(
    ['suburbs', 'financial', 'citadel'].includes(
      career.data.progression.emails[0].district
    ),
    true
  );

  storage.values.set(
    'pixel_thief_robintown_checkpoint_v1',
    JSON.stringify({
      format: 'pixel_thief_save_v1',
      email: {},
      map: {},
      floorIndex: 0,
      player: {},
    })
  );
  assert.equal(saves.loadMissionCheckpoint(), null);
  delete globalThis.window;
});

test('Denied browser storage does not block save module initialization', async () => {
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    get() {
      throw new Error('Storage policy denied');
    },
  });
  const saves = await import('../../src/game/data/saveManager.js?denied-storage-test=1');
  assert.equal(saves.listSaveSlots().every((slot) => !slot.occupied), true);
  assert.equal(saves.getLastSaveStatus().ok, false);
  delete globalThis.window;
});

test('Desktop save bridge is preferred over browser storage', async () => {
  const desktop = new MemoryStorage();
  const browser = new MemoryStorage();
  globalThis.window = {
    pixelThiefDesktopStorage: desktop,
    localStorage: browser,
  };
  const saves = await import('../../src/game/data/saveManager.js?desktop-storage-test=1');
  saves.saveToSlot(1, 'Desktop Career', createInitialProgression(), DEFAULT_SETTINGS);
  assert.ok(desktop.getItem('pixel_thief_robintown_save_slots_v1'));
  assert.equal(browser.getItem('pixel_thief_robintown_save_slots_v1'), null);
  assert.equal(saves.getLastSaveStatus().persistent, true);
  delete globalThis.window;
});

test('Desktop storage receives career and settings migrations', async () => {
  const desktop = new MemoryStorage();
  const browser = new MemoryStorage();
  const progression = { ...createInitialProgression(), cash: 777 };
  browser.setItem(
    'pixel_thief_robintown_progression_v5',
    JSON.stringify(progression)
  );
  browser.setItem(
    'pixel_thief_robintown_settings_v5',
    JSON.stringify({ ...DEFAULT_SETTINGS, musicVolume: 17 })
  );
  globalThis.window = {
    pixelThiefDesktopStorage: desktop,
    localStorage: browser,
  };
  const saves = await import('../../src/game/data/saveManager.js?desktop-state-test=1');

  assert.equal(saves.loadStoredProgression().cash, 777);
  assert.equal(saves.loadStoredSettings().musicVolume, 17);
  assert.ok(desktop.getItem('pixel_thief_robintown_progression_v5'));
  assert.ok(desktop.getItem('pixel_thief_robintown_settings_v5'));

  assert.equal(saves.saveStoredProgression({ ...progression, cash: 888 }), true);
  assert.equal(saves.saveStoredSettings({ ...DEFAULT_SETTINGS, musicVolume: 23 }), true);
  assert.equal(JSON.parse(desktop.getItem('pixel_thief_robintown_progression_v5')).cash, 888);
  assert.equal(JSON.parse(desktop.getItem('pixel_thief_robintown_settings_v5')).musicVolume, 23);
  delete globalThis.window;
});

test('Packaged saves resolve to a dedicated folder in the game root', () => {
  const directory = resolveSaveDirectory({
    isPackaged: true,
    devRoot: 'E:\\unused-dev-root',
    execPath: 'C:\\Games\\PixelThief\\Pixel Thief.exe',
    portableExecutableDir: 'D:\\PixelThief',
  });
  assert.equal(directory, 'D:\\PixelThief\\saves');
  assert.equal(
    resolveSaveDirectory({
      isPackaged: true,
      devRoot: 'E:\\unused-dev-root',
      execPath: 'C:\\Games\\PixelThief\\Pixel Thief.exe',
    }),
    'C:\\Games\\PixelThief\\saves'
  );
});

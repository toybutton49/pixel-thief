import { GAME_CONFIG } from './gameConfig.js';
import {
  createInitialProgression,
  DEFAULT_SETTINGS,
  generateProceduralEmail,
  TOWN_NAME,
} from './gameData.js';
import { normalizeKeyBindings } from './controlDefaults.js';

/**
 * Local 3-Slot Portable JSON Save Manager (no browser database lock-in).
 * Stores 3 session slots in memory and supports exporting/importing clean portable `.json` files
 * using versioned schema `pixel_thief_save_v1`.
 */

const SAVE_FORMAT_VERSION = GAME_CONFIG.saveFormatVersion;

const SLOT_STORAGE_KEY = 'pixel_thief_robintown_save_slots_v1';
const MISSION_STORAGE_KEY = 'pixel_thief_robintown_checkpoint_v1';
const PROGRESSION_STORAGE_KEY = 'pixel_thief_robintown_progression_v5';
const SETTINGS_STORAGE_KEY = 'pixel_thief_robintown_settings_v5';
let lastSaveStatus = { ok: true, persistent: true, message: 'Save storage ready.' };
let storageAccessFailed = false;

function storageProviders() {
  try {
    if (!Object.prototype.hasOwnProperty.call(globalThis, 'window')) {
      return { primary: null, fallback: null };
    }
    const window = globalThis.window;
    return {
      primary: window.pixelThiefDesktopStorage || window.localStorage || null,
      fallback: window.pixelThiefDesktopStorage ? window.localStorage || null : null,
    };
  } catch {
    storageAccessFailed = true;
    lastSaveStatus = {
      ok: false,
      persistent: false,
      message: 'Browser storage access was denied. Export a JSON backup.',
    };
    return { primary: null, fallback: null };
  }
}

function readStorageItem(key) {
  const { primary, fallback } = storageProviders();
  if (!primary) return null;
  try {
    const value = primary.getItem(key);
    if (value !== null || !fallback) return value;
    const legacyValue = fallback.getItem(key);
    if (legacyValue === null) return null;
    primary.setItem(key, legacyValue);
    return legacyValue;
  } catch {
    storageAccessFailed = true;
    lastSaveStatus = {
      ok: false,
      persistent: false,
      message: 'The save folder could not be read.',
    };
    return null;
  }
}

function writeStorageItem(key, value, successMessage) {
  const { primary } = storageProviders();
  if (!primary) {
    if (!storageAccessFailed) {
      lastSaveStatus = { ok: true, persistent: false, message: 'In-memory storage only.' };
    }
    return lastSaveStatus.ok;
  }
  try {
    primary.setItem(key, value);
    lastSaveStatus = { ok: true, persistent: true, message: successMessage };
    return true;
  } catch {
    lastSaveStatus = {
      ok: false,
      persistent: false,
      message: 'The save folder is unavailable or full.',
    };
    return false;
  }
}

function removeStorageItem(key) {
  const { primary } = storageProviders();
  if (!primary) return;
  try {
    primary.removeItem(key);
  } catch {
    lastSaveStatus = {
      ok: false,
      persistent: false,
      message: 'The save file could not be removed.',
    };
  }
}

function readStoredSlots() {
  const empty = {
  1: null,
  2: null,
  3: null,
  };
  try {
    const raw = JSON.parse(readStorageItem(SLOT_STORAGE_KEY) || '{}');
    for (const slotIndex of [1, 2, 3]) {
      const parsed = raw[slotIndex] ? parseSaveFile(JSON.stringify(raw[slotIndex])) : null;
      if (parsed?.ok && parsed.data.slot_index === slotIndex) {
        empty[slotIndex] = parsed.data;
      }
    }
  } catch {
    return empty;
  }
  return empty;
}

const inMemorySlots = readStoredSlots();

function persistSlots() {
  const message = globalThis.window?.pixelThiefDesktopStorage
    ? 'Saved in the game save folder.'
    : 'Saved in this browser.';
  return writeStorageItem(SLOT_STORAGE_KEY, JSON.stringify(inMemorySlots), message);
}

export function getLastSaveStatus() {
  return { ...lastSaveStatus };
}

function sanitizeLoadedProgression(raw) {
  const base = createInitialProgression();
  const safeRaw = raw && typeof raw === 'object' ? raw : {};
  const numberOr = (value, fallback, min = 0) =>
    Number.isFinite(value) && value >= min ? value : fallback;
  const mergedGoals = {
    ...base.goals,
    ...(safeRaw.goals || {}),
    completedMissionSeeds: Array.isArray(safeRaw.goals?.completedMissionSeeds)
      ? safeRaw.goals.completedMissionSeeds.filter((n) => typeof n === 'number')
      : base.goals.completedMissionSeeds,
  };
  const overallScore = Math.max(
    0,
    Math.min(
      100,
      typeof safeRaw.overallMadmanScore === 'number'
        ? safeRaw.overallMadmanScore
        : typeof safeRaw.overallGhostScore === 'number'
        ? safeRaw.overallGhostScore
        : base.overallMadmanScore
    )
  );
  const historyCount =
    typeof safeRaw.madmanHistoryCount === 'number'
      ? safeRaw.madmanHistoryCount
      : typeof safeRaw.ghostHistoryCount === 'number'
        ? safeRaw.ghostHistoryCount
        : base.madmanHistoryCount;

  return {
    ...base,
    ...safeRaw,
    overallMadmanScore: overallScore,
    madmanHistoryCount: historyCount,
    gadgetStock: {
      ...base.gadgetStock,
      ...(safeRaw.gadgetStock || {}),
    },
    equippedLoadout: Array.isArray(safeRaw.equippedLoadout)
      ? safeRaw.equippedLoadout.slice(0, GAME_CONFIG.maxLoadoutSlots)
      : base.equippedLoadout,
    unlockedGadgets: Array.isArray(safeRaw.unlockedGadgets)
      ? safeRaw.unlockedGadgets
      : base.unlockedGadgets,
    unlockedSkills: Array.isArray(safeRaw.unlockedSkills)
      ? safeRaw.unlockedSkills
      : base.unlockedSkills,
    completedDistricts: Array.isArray(safeRaw.completedDistricts)
      ? safeRaw.completedDistricts
      : base.completedDistricts,
    cash: numberOr(safeRaw.cash, base.cash),
    totalEarned: numberOr(safeRaw.totalEarned, base.totalEarned),
    xp: numberOr(safeRaw.xp, base.xp),
    ammoReserve: numberOr(safeRaw.ammoReserve, base.ammoReserve),
    heistsCompleted: numberOr(safeRaw.heistsCompleted, base.heistsCompleted),
    heistsFailed: numberOr(safeRaw.heistsFailed, base.heistsFailed),
    emails:
      Array.isArray(safeRaw.emails) &&
      safeRaw.emails.length > 0 &&
      safeRaw.emails.every(isValidStoredEmail)
        ? safeRaw.emails.map((email, index) => ({
            ...generateProceduralEmail(
              email.seed,
              email.district,
              index,
              email.difficultyTierId
            ),
            read: Boolean(email.read),
            completed: Boolean(email.completed),
          }))
        : base.emails,
    purchasedIntel:
      safeRaw.purchasedIntel && typeof safeRaw.purchasedIntel === 'object'
        ? safeRaw.purchasedIntel
        : {},
    goals: mergedGoals,
  };
}

function isValidStoredEmail(email) {
  return Boolean(
    email &&
      typeof email === 'object' &&
      typeof email.id === 'string' &&
      typeof email.missionId === 'string' &&
      typeof email.seed === 'number' &&
      typeof email.district === 'string' &&
      ['suburbs', 'financial', 'citadel'].includes(email.district)
  );
}

function sanitizeLoadedSettings(raw) {
  const safeRaw = raw && typeof raw === 'object' ? raw : {};
  const settings = {
    ...DEFAULT_SETTINGS,
    ...safeRaw,
    keyBindings: normalizeKeyBindings(safeRaw.keyBindings),
    gamepadBindings: {
      ...DEFAULT_SETTINGS.gamepadBindings,
      ...(safeRaw.gamepadBindings && typeof safeRaw.gamepadBindings === 'object'
        ? safeRaw.gamepadBindings
        : {}),
    },
    mouseBindings: {
      ...DEFAULT_SETTINGS.mouseBindings,
      ...(safeRaw.mouseBindings && typeof safeRaw.mouseBindings === 'object'
        ? safeRaw.mouseBindings
        : {}),
    },
  };
  delete settings.interactionAssist;
  return settings;
}

export function buildSaveFile(slotIndex, slotName, progression, settings) {
  const cleanName =
    typeof slotName === 'string' && slotName.trim().length > 0
      ? slotName.trim().slice(0, 28)
      : `Robintown Slot ${slotIndex}`;
  return {
    format: SAVE_FORMAT_VERSION,
    town: TOWN_NAME,
    slot_index: slotIndex,
    slot_name: cleanName,
    saved_at: new Date().toISOString(),
    progression: JSON.parse(JSON.stringify(progression)),
    settings: { ...settings },
  };
}

export function serializeSaveFile(saveFile) {
  return JSON.stringify(saveFile, null, 2);
}

export function parseSaveFile(jsonText) {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || parsed.format !== SAVE_FORMAT_VERSION || !parsed.progression) {
      return {
        ok: false,
        error: `Unsupported save file format. Expected ${SAVE_FORMAT_VERSION}.`,
      };
    }
    const slotIdx = parsed.slot_index === 2 ? 2 : parsed.slot_index === 3 ? 3 : 1;
    const normalized = {
      format: SAVE_FORMAT_VERSION,
      town: typeof parsed.town === 'string' ? parsed.town : TOWN_NAME,
      slot_index: slotIdx,
      slot_name: typeof parsed.slot_name === 'string' ? parsed.slot_name : `Robintown Slot ${slotIdx}`,
      saved_at: typeof parsed.saved_at === 'string' ? parsed.saved_at : new Date().toISOString(),
      progression: sanitizeLoadedProgression(parsed.progression),
      settings: sanitizeLoadedSettings(parsed.settings),
    };
    return { ok: true, data: normalized };
  } catch {
    return { ok: false, error: 'Invalid JSON file. Could not read local save file.' };
  }
}

export function saveToSlot(slotIndex, slotName, progression, settings) {
  const file = buildSaveFile(slotIndex, slotName, progression, settings);
  inMemorySlots[slotIndex] = file;
  persistSlots();
  return file;
}

export function loadStoredProgression() {
  try {
    const raw = readStorageItem(PROGRESSION_STORAGE_KEY);
    return raw ? sanitizeLoadedProgression(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveStoredProgression(progression) {
  return writeStorageItem(
    PROGRESSION_STORAGE_KEY,
    JSON.stringify(progression),
    'Career saved in the game save folder.'
  );
}

export function loadStoredSettings() {
  try {
    const raw = readStorageItem(SETTINGS_STORAGE_KEY);
    return raw ? sanitizeLoadedSettings(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveStoredSettings(settings) {
  return writeStorageItem(
    SETTINGS_STORAGE_KEY,
    JSON.stringify(settings),
    'Settings saved in the game save folder.'
  );
}

export function loadFromSlot(slotIndex) {
  const existing = inMemorySlots[slotIndex];
  if (!existing) return null;
  return {
    ...existing,
    progression: sanitizeLoadedProgression(existing.progression),
    settings: sanitizeLoadedSettings(existing.settings),
  };
}

export function deleteSlot(slotIndex) {
  inMemorySlots[slotIndex] = null;
  persistSlots();
}

export function importIntoSlot(slotIndex, jsonText) {
  const parsed = parseSaveFile(jsonText);
  if (!parsed.ok) {
    return parsed;
  }
  const slotted = {
    ...parsed.data,
    slot_index: slotIndex,
  };
  inMemorySlots[slotIndex] = slotted;
  persistSlots();
  return { ok: true, file: slotted };
}

export function listSaveSlots() {
  return [1, 2, 3].map((slotIndex) => {
    const file = inMemorySlots[slotIndex];
    if (!file) {
      return {
        slotIndex,
        occupied: false,
        slotName: `Empty Slot ${slotIndex}`,
        savedAt: '',
        cash: 0,
        xp: 0,
        heistsCompleted: 0,
        overallMadmanScore: 0,
        file: null,
      };
    }
    return {
      slotIndex,
      occupied: true,
      slotName: file.slot_name,
      savedAt: file.saved_at,
      cash: file.progression.cash,
      xp: file.progression.xp,
      heistsCompleted: file.progression.heistsCompleted,
      overallMadmanScore: file.progression.overallMadmanScore,
      file,
    };
  });
}

export function downloadSaveFile(file) {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
  const content = serializeSaveFile(file);
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `pixel_thief_slot_${file.slot_index}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function saveMissionCheckpoint(checkpoint) {
  const stored = JSON.parse(JSON.stringify(checkpoint));
  for (const floor of stored.map?.floors || []) {
    delete floor.exploredTiles;
  }
  writeStorageItem(MISSION_STORAGE_KEY, JSON.stringify(stored), 'Checkpoint saved.');
  stored.persisted = lastSaveStatus.ok && lastSaveStatus.persistent;
  stored.persistenceMessage = lastSaveStatus.message;
  return stored;
}

export function loadMissionCheckpoint() {
  try {
    const checkpoint = JSON.parse(readStorageItem(MISSION_STORAGE_KEY) || 'null');
    if (
      !checkpoint ||
      checkpoint.format !== SAVE_FORMAT_VERSION ||
      !checkpoint.email ||
      !Array.isArray(checkpoint.map?.floors) ||
      checkpoint.map.floors.length === 0 ||
      !checkpoint.map.floors.every(isValidFloorSnapshot) ||
      !Number.isInteger(checkpoint.floorIndex) ||
      checkpoint.floorIndex < 0 ||
      checkpoint.floorIndex >= checkpoint.map.floors.length ||
      !checkpoint.player ||
      !Number.isFinite(checkpoint.player.x) ||
      !Number.isFinite(checkpoint.player.y) ||
      !Number.isFinite(checkpoint.player.hp) ||
      !Number.isFinite(checkpoint.player.maxHp) ||
      !isValidStoredEmail(checkpoint.email)
    ) {
      return null;
    }

    function isValidFloorSnapshot(floor) {
      return Boolean(
        floor &&
          Array.isArray(floor.tiles) &&
          floor.tiles.length > 0 &&
          Array.isArray(floor.tiles[0]) &&
          Array.isArray(floor.interactables) &&
          Array.isArray(floor.props) &&
          Array.isArray(floor.enemies) &&
          Array.isArray(floor.hazards) &&
          Array.isArray(floor.stairs)
      );
    }
    return {
      ...checkpoint,
      persisted: true,
      persistenceMessage: 'Checkpoint saved.',
      map: {
        ...checkpoint.map,
        floors: checkpoint.map.floors.map((floor) => {
          const cleanFloor = { ...floor };
          delete cleanFloor.exploredTiles;
          return cleanFloor;
        }),
      },
      settings: sanitizeLoadedSettings(checkpoint.settings),
    };
  } catch {
    return null;
  }
}

export function deleteMissionCheckpoint() {
  removeStorageItem(MISSION_STORAGE_KEY);
}

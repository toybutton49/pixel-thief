const { contextBridge, ipcRenderer } = require('electron');

const STORAGE_CHANNEL = 'pixel-thief:save-storage';
const SAVE_DIRECTORY_CHANNEL = 'pixel-thief:save-directory';
const SAVE_KEYS = new Set([
  'pixel_thief_robintown_save_slots_v1',
  'pixel_thief_robintown_checkpoint_v1',
  'pixel_thief_robintown_progression_v5',
  'pixel_thief_robintown_settings_v5',
]);

function request(operation, key, value) {
  if (!SAVE_KEYS.has(key)) {
    throw new Error('The requested save-storage key is not supported.');
  }
  const result = ipcRenderer.sendSync(STORAGE_CHANNEL, operation, key, value);
  if (!result || !result.ok) {
    throw new Error(result?.error || 'Local save storage is unavailable.');
  }
  return result.value;
}

contextBridge.exposeInMainWorld(
  'pixelThiefDesktopStorage',
  Object.freeze({
    getItem: (key) => request('get', key),
    setItem: (key, value) => request('set', key, value),
    removeItem: (key) => request('remove', key),
    getSaveDirectory: () => ipcRenderer.sendSync(SAVE_DIRECTORY_CHANNEL, 'read'),
    openSaveDirectory: () => ipcRenderer.sendSync(SAVE_DIRECTORY_CHANNEL, 'open'),
  })
);

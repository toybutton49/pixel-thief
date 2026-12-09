const { app, BrowserWindow, dialog, ipcMain, nativeImage, screen, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { resolveSaveDirectory } = require('./savePaths.cjs');

const STORAGE_CHANNEL = 'pixel-thief:save-storage';
const SAVE_DIRECTORY_CHANNEL = 'pixel-thief:save-directory';
const SAVE_FILES = new Map([
  ['pixel_thief_robintown_save_slots_v1', 'save-slots-v1.json'],
  ['pixel_thief_robintown_checkpoint_v1', 'checkpoint-v1.json'],
  ['pixel_thief_robintown_progression_v5', 'progression-v5.json'],
  ['pixel_thief_robintown_settings_v5', 'settings-v5.json'],
]);
const MAX_SAVE_BYTES = 8 * 1024 * 1024;

function saveDirectory() {
  return resolveSaveDirectory({
    isPackaged: app.isPackaged,
    devRoot: path.resolve(__dirname, '..'),
    execPath: process.execPath,
    portableExecutableDir: process.env.PORTABLE_EXECUTABLE_DIR,
  });
}

function prepareSaveDirectory() {
  const target = saveDirectory();
  fs.mkdirSync(target, { recursive: true });

  const legacyDirectory = path.join(app.getPath('userData'), 'saves');
  if (path.resolve(legacyDirectory) === path.resolve(target)) return;
  for (const filename of SAVE_FILES.values()) {
    const legacyFile = path.join(legacyDirectory, filename);
    const targetFile = path.join(target, filename);
    if (!fs.existsSync(legacyFile) || fs.existsSync(targetFile)) continue;
    fs.copyFileSync(legacyFile, targetFile);
  }
}

function resolveSavePath(key) {
  const filename = SAVE_FILES.get(key);
  if (!filename) {
    throw new Error('The requested save-storage key is not supported.');
  }
  return path.join(saveDirectory(), filename);
}

function handleStorageRequest(operation, key, value) {
  const filePath = resolveSavePath(key);

  if (operation === 'get') {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      JSON.parse(content);
      return { ok: true, value: content };
    } catch (error) {
      if (error.code === 'ENOENT') return { ok: true, value: null };
      return { ok: false, error: 'Could not read the local save file.' };
    }
  }

  if (operation === 'set') {
    if (typeof value !== 'string' || Buffer.byteLength(value, 'utf8') > MAX_SAVE_BYTES) {
      return { ok: false, error: 'The local save data is invalid or too large.' };
    }
    try {
      const parsed = JSON.parse(value);
      fs.mkdirSync(saveDirectory(), { recursive: true });
      fs.writeFileSync(filePath, JSON.stringify(parsed, null, 2), 'utf8');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not write the local save file.' };
    }
  }

  if (operation === 'remove') {
    try {
      fs.rmSync(filePath, { force: true });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not remove the local save file.' };
    }
  }

  return { ok: false, error: 'The requested save-storage operation is not supported.' };
}

function registerStorageBridge() {
  ipcMain.on(STORAGE_CHANNEL, (event, operation, key, value) => {
    try {
      event.returnValue = handleStorageRequest(operation, key, value);
    } catch {
      event.returnValue = { ok: false, error: 'The save-storage request was rejected.' };
    }
  });
  ipcMain.on(SAVE_DIRECTORY_CHANNEL, (event, operation) => {
    if (operation === 'open') {
      fs.mkdirSync(saveDirectory(), { recursive: true });
      shell.openPath(saveDirectory());
    }
    event.returnValue = saveDirectory();
  });
}

function windowIcon() {
  const iconPath = path.join(app.getAppPath(), 'public', 'pixel-thief-logo.jpg');
  if (!fs.existsSync(iconPath)) {
    throw new Error('The canonical Pixel Thief logo is missing from the packaged app.');
  }
  const image = nativeImage.createFromPath(iconPath);
  if (image.isEmpty()) {
    throw new Error('The canonical Pixel Thief logo could not be loaded.');
  }
  return image;
}

function createWindow() {
  const workArea = screen.getPrimaryDisplay().workAreaSize;
  const windowOptions = {
    width: Math.min(1920, workArea.width),
    height: Math.min(1080, workArea.height),
    minWidth: 1024,
    minHeight: 600,
    useContentSize: true,
    center: true,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  };
  windowOptions.icon = windowIcon();

  const window = new BrowserWindow(windowOptions);
  window.removeMenu();
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  window.webContents.on('did-fail-load', (_event, code, description, _url, isMainFrame) => {
    if (!isMainFrame) return;
    window.show();
    dialog.showErrorBox(
      'Pixel Thief could not start',
      `The game window failed to load (${code}: ${description}).`
    );
  });
  window.once('ready-to-show', () => window.show());
  window.loadFile(path.join(app.getAppPath(), 'dist', 'PixelThief.html'));
}

app.disableHardwareAcceleration();

app.whenReady().then(() => {
  try {
    prepareSaveDirectory();
  } catch {
    dialog.showErrorBox(
      'Pixel Thief save folder unavailable',
      `The game could not create or update its save folder:\n${saveDirectory()}`
    );
  }
  registerStorageBridge();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

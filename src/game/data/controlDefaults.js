export const DEFAULT_SETTINGS = {
  masterVolume: 0.75,
  muted: false,
  soundWaveContrast: 'standard',
  showMinimap: true,
  screenShake: true,
  autoPauseOnFocusLoss: true,
  controlPrompts: 'auto',
  keyBindings: {
    moveUp: 'KeyW',
    moveDown: 'KeyS',
    moveLeft: 'KeyA',
    moveRight: 'KeyD',
    run: 'ShiftLeft',
    interact: 'KeyE',
    crouch: 'KeyC',
    attack: 'KeyF',
    gadget: 'KeyQ',
    holster: 'KeyH',
    reload: 'KeyR',
    slowTime: 'KeyT',
    whistle: 'KeyG',
    pause: 'Escape',
    mute: 'KeyM',
    map: 'KeyN',
    objectives: 'KeyJ',
    debug: 'Tab',
    slot1: 'Digit1',
    slot2: 'Digit2',
    slot3: 'Digit3',
    slot4: 'Digit4',
  },
  gamepadBindings: {
    interact: 0,
    crouch: 1,
    attack: 2,
    reload: 3,
    holster: 4,
    gadget: 5,
    slowTime: 7,
    whistle: 11,
    map: 8,
    pause: 9,
    objectives: 12,
    run: 10,
    previousSlot: 14,
    nextSlot: 15,
  },
  mouseBindings: {
    attack: 0,
    gadget: 2,
  },
};

export const PRIMARY_ACTION_KEY = 'KeyE';

export function normalizeKeyBindings(rawBindings = {}) {
  const normalized = {
    ...DEFAULT_SETTINGS.keyBindings,
    ...(rawBindings && typeof rawBindings === 'object' ? rawBindings : {}),
    interact: PRIMARY_ACTION_KEY,
  };
  const used = new Set([PRIMARY_ACTION_KEY]);
  const fallbacks = Object.entries(DEFAULT_SETTINGS.keyBindings).filter(
    ([action]) => action !== 'interact'
  );
  for (const [action, fallback] of fallbacks) {
    let candidate =
      typeof normalized[action] === 'string' ? normalized[action] : fallback;
    if (used.has(candidate)) candidate = fallback;
    if (used.has(candidate)) {
      candidate = fallbacks
        .map(([, value]) => value)
        .find((value) => !used.has(value));
    }
    normalized[action] = candidate || fallback;
    used.add(normalized[action]);
  }
  return normalized;
}

export const XBOX_BUTTON_LABELS = [
  'A',
  'B',
  'X',
  'Y',
  'LB',
  'RB',
  'LT',
  'RT',
  'View',
  'Menu',
  'LS',
  'RS',
  'D-pad Up',
  'D-pad Down',
  'D-pad Left',
  'D-pad Right',
];

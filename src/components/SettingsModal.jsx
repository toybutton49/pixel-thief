import React from 'react';
import { Gamepad2, Keyboard, Sliders, Volume2, VolumeX, X } from 'lucide-react';
import { XBOX_BUTTON_LABELS } from '../game/data/gameData.js';

const KEY_OPTIONS = [
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyC', 'KeyF', 'KeyQ',
  'KeyH', 'KeyR', 'KeyT', 'KeyG', 'KeyN', 'KeyJ', 'KeyM', 'ArrowUp',
  'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'Escape', 'Tab',
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Space', 'Enter',
];

const KEYBOARD_ACTIONS = [
  ['moveUp', 'Move Up'], ['moveDown', 'Move Down'],
  ['moveLeft', 'Move Left'], ['moveRight', 'Move Right'],
  ['run', 'Run'], ['interact', 'Interact'], ['crouch', 'Crouch'],
  ['attack', 'Attack'], ['gadget', 'Gadget'], ['reload', 'Reload'],
  ['holster', 'Holster'], ['slowTime', 'Slow Time'], ['whistle', 'Whistle'],
  ['slot1', 'Slot 1'], ['slot2', 'Slot 2'], ['slot3', 'Slot 3'],
  ['slot4', 'Slot 4'], ['pause', 'Pause'], ['map', 'Mission Map'],
  ['objectives', 'Objectives'], ['mute', 'Mute'], ['debug', 'Debug'],
];

const GAMEPAD_ACTIONS = [
  ['interact', 'Interact'], ['crouch', 'Crouch'], ['attack', 'Attack'],
  ['reload', 'Reload'], ['holster', 'Holster'], ['gadget', 'Gadget'],
  ['slowTime', 'Slow Time'], ['whistle', 'Whistle'], ['run', 'Run'],
  ['map', 'Mission Map'], ['pause', 'Pause'], ['objectives', 'Objectives'],
  ['previousSlot', 'Previous Slot'], ['nextSlot', 'Next Slot'],
];

function readableKey(code) {
  if (code === 'Space') return 'Space';
  if (code === 'Escape') return 'Esc';
  if (code === 'ShiftLeft') return 'Left Shift';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}

function swapBinding(current, action, nextValue) {
  const next = { ...current };
  const previous = next[action];
  const duplicate = Object.keys(next).find(
    (other) => other !== action && next[other] === nextValue
  );
  if (duplicate) next[duplicate] = previous;
  next[action] = nextValue;
  return next;
}

export function SettingsModal({ settings, onChange, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      <div className="settings-panel parchment-panel max-w-3xl w-full p-5 space-y-4">
        <div className="flex items-center justify-between border-b-2 border-[#475569] pb-2.5">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#7C3AED]" />
            <h2 className="font-[var(--font-display)] text-lg text-[#172033]">SETTINGS</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-wood p-1.5 cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="parchment-inset p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#172033]">Master Volume</span>
              <span className="font-mono text-xs">{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.masterVolume}
              onChange={(e) => onChange({ masterVolume: Number(e.target.value) })}
              className="w-full accent-[#14B8A6]"
            />
            <button
              type="button"
              onClick={() => onChange({ muted: !settings.muted })}
              className="pixel-btn-wood px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
            >
              {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {settings.muted ? 'Audio Muted' : 'Audio Enabled'}
            </button>
          </div>

          <SettingToggle
            title="Sound Wave Visibility"
            detail="Make noise rings easier to judge while sneaking"
            onClick={() =>
              onChange({
                soundWaveContrast: settings.soundWaveContrast === 'high' ? 'standard' : 'high',
              })
            }
            value={settings.soundWaveContrast === 'high' ? 'High' : 'Standard'}
          />
          <SettingToggle
            title="Floor Minimap"
            detail="Show the compact map in the lower-right"
            onClick={() => onChange({ showMinimap: !settings.showMinimap })}
            value={settings.showMinimap ? 'Shown' : 'Hidden'}
          />
          <SettingToggle
            title="Camera Screen Shake"
            detail="Add impact feedback for shots and breaches"
            onClick={() => onChange({ screenShake: !settings.screenShake })}
            value={settings.screenShake ? 'On' : 'Off'}
          />
          <SettingToggle
            title="Auto-Pause on Focus Loss"
            detail="Pause the heist when switching away from the game"
            onClick={() =>
              onChange({ autoPauseOnFocusLoss: !settings.autoPauseOnFocusLoss })
            }
            value={settings.autoPauseOnFocusLoss ? 'On' : 'Off'}
          />
          <div className="parchment-inset p-3 flex items-center justify-between gap-2">
            <div>
              <p className="font-bold text-[#172033]">Control Prompts</p>
              <p className="text-xs text-[#475569]">Use keyboard, Xbox, or automatic prompts</p>
            </div>
            <select
              value={settings.controlPrompts}
              onChange={(e) => onChange({ controlPrompts: e.target.value })}
              className="bg-[#E8EEF6] border-2 border-[#475569] px-2 py-1 text-xs font-bold text-[#172033]"
            >
              <option value="auto">Auto</option>
              <option value="keyboard">Keyboard</option>
              <option value="gamepad">Xbox</option>
            </select>
          </div>
        </div>

        <details className="parchment-inset p-3" open>
          <summary className="font-bold text-[#172033] cursor-pointer flex items-center gap-2">
            <Keyboard className="w-4 h-4" />
            Mouse + Keyboard Bindings
          </summary>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
            {KEYBOARD_ACTIONS.map(([action, label]) => (
              <label key={action} className="text-[10px] font-bold text-[#334155]">
                {label}
                <select
                  value={settings.keyBindings?.[action] || ''}
                  disabled={action === 'interact'}
                  onChange={(e) =>
                    onChange({
                      keyBindings: swapBinding(settings.keyBindings, action, e.target.value),
                    })
                  }
                  className="block w-full mt-1 bg-[#E8EEF6] border-2 border-[#475569] px-2 py-1 text-xs text-[#172033]"
                >
                  {KEY_OPTIONS.filter(
                    (key) => action === 'interact' || key !== 'KeyE'
                  ).map((key) => (
                    <option key={key} value={key}>{readableKey(key)}</option>
                  ))}
                </select>
                {action === 'interact' && (
                  <span className="block mt-1 text-[10px] text-teal-700">
                    Fixed to E for consistent actions.
                  </span>
                )}
              </label>
            ))}
          </div>
        </details>

        <details className="parchment-inset p-3">
          <summary className="font-bold text-[#172033] cursor-pointer">Mouse Buttons</summary>
          <div className="grid grid-cols-2 gap-2 mt-3">
            {[
              ['attack', 'Attack'],
              ['gadget', 'Gadget'],
            ].map(([action, label]) => (
              <label key={action} className="text-[10px] font-bold text-[#334155]">
                {label}
                <select
                  value={settings.mouseBindings?.[action] ?? 0}
                  onChange={(e) =>
                    onChange({
                      mouseBindings: swapBinding(
                        settings.mouseBindings,
                        action,
                        Number(e.target.value)
                      ),
                    })
                  }
                  className="block w-full mt-1 bg-[#E8EEF6] border-2 border-[#475569] px-2 py-1 text-xs text-[#172033]"
                >
                  <option value="0">Left Button</option>
                  <option value="1">Middle Button</option>
                  <option value="2">Right Button</option>
                </select>
              </label>
            ))}
          </div>
        </details>

        <details className="parchment-inset p-3" open>
          <summary className="font-bold text-[#172033] cursor-pointer flex items-center gap-2">
            <Gamepad2 className="w-4 h-4" />
            Xbox Controller Bindings
          </summary>
          <p className="text-[11px] text-[#475569] mt-2">
            Left Stick moves. D-pad Left/Right cycles tools. Use your controller to navigate menus and press A to select.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
            {GAMEPAD_ACTIONS.map(([action, label]) => (
              <label key={action} className="text-[10px] font-bold text-[#334155]">
                {label}
                <select
                  value={settings.gamepadBindings?.[action] ?? 0}
                  onChange={(e) =>
                    onChange({
                      gamepadBindings: swapBinding(
                        settings.gamepadBindings,
                        action,
                        Number(e.target.value)
                      ),
                    })
                  }
                  className="block w-full mt-1 bg-[#E8EEF6] border-2 border-[#475569] px-2 py-1 text-xs text-[#172033]"
                >
                  {XBOX_BUTTON_LABELS.map((buttonLabel, index) => (
                    <option key={buttonLabel} value={index}>{buttonLabel}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </details>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-emerald px-5 py-2 font-[var(--font-display)] text-xs uppercase cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function SettingToggle({ title, detail, value, onClick }) {
  return (
    <div className="parchment-inset p-3 flex items-center justify-between gap-2">
      <div>
        <p className="font-bold text-[#172033]">{title}</p>
        <p className="text-xs text-[#475569]">{detail}</p>
      </div>
      <button
        type="button"
        onClick={onClick}
        className="pixel-btn-wood px-3 py-1.5 text-xs font-bold uppercase cursor-pointer"
      >
        {value}
      </button>
    </div>
  );
}

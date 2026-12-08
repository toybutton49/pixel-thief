import React from 'react';
import { ArrowRight, KeyRound, ShieldAlert, Sparkles, X } from 'lucide-react';
import { TOWN_NAME } from '../game/data/gameData.js';
import { VAULT_KEYS } from '../game/data/vaultKeys.js';
import { VaultKeyPixelIcon } from './PixelIcons.jsx';

export function WelcomeModal({ onClose, onLoadIn }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Field Guide"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-briefing-title"
    >
      <div className="parchment-panel max-w-xl w-full p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#475569] pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#7C3AED]">
              {TOWN_NAME} FIELD GUIDE
            </p>
            <h2
              id="welcome-briefing-title"
              className="font-[var(--font-display)] text-xl sm:text-2xl text-[#172033] mt-1"
            >
              YOUR FIRST NIGHT IN {TOWN_NAME.toUpperCase()}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Instructions"
            className="p-1.5 hover:bg-[#334155] text-[#172033] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Break the Safe 4-Key Loop Banner */}
        <div className="parchment-inset p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#7C3AED]">
              <KeyRound className="w-4 h-4" />
              Every Heist: Four Keys
            </div>
            <div className="flex items-center gap-1.5">
              {VAULT_KEYS.map((k) => (
                <div
                  key={k.id}
                  className="w-6 h-6 bg-[#172033] border border-[#475569] flex items-center justify-center"
                  title={k.name}
                >
                  <VaultKeyPixelIcon color={k.color} collected className="w-4 h-4" />
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-[#334155] leading-relaxed">
            Find <strong>four color-coded vault keys</strong> scattered across the building, then
            reach the target safe. Press Interact when close to keys and loose cash. Open the safe
            once all four keys are in hand, then return to the getaway van.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="parchment-inset p-3 space-y-1 text-[#172033]">
            <div className="flex items-center gap-1.5 font-bold text-[#0F766E] uppercase">
              <Sparkles className="w-4 h-4" />
              Controls
            </div>
            <p><strong>WASD</strong> Move; use the shown Interact cue for loot, keys, and stairs</p>
            <p><strong>Shift</strong> Sprint | <strong>C</strong> Crouch | <strong>E</strong> Interact</p>
            <p><strong>1-4</strong> Select tool | <strong>Q</strong> Use tool | <strong>F</strong> Attack</p>
            <p><strong>H</strong> Draw/holster | <strong>R</strong> Reload</p>
            <p><strong>Xbox</strong> Left Stick move | A interact | B crouch | X attack</p>
            <p><strong>Xbox</strong> LB holster | RB gadget | Y reload | Menu pause | View map</p>
          </div>
          <div className="parchment-inset p-3 space-y-1 text-[#172033]">
            <div className="flex items-center gap-1.5 font-bold text-[#991B1B] uppercase">
              <ShieldAlert className="w-4 h-4" />
              Prep &amp; Standing
            </div>
            <p><strong>1. Choose a contract</strong> in the job board.</p>
            <p><strong>2. Visit the broker</strong> and <strong>3. Pack your four slots.</strong></p>
            <p><strong>Red cones</strong> are police and cameras; blue cones are staff.</p>
            <p>Keep your distance: sustained contact lets police arrest you.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-wood px-4 py-2 text-xs font-bold uppercase cursor-pointer"
          >
            Back to Title
          </button>
          <button
            type="button"
            onClick={onLoadIn}
            className="pixel-btn-emerald px-6 py-2.5 font-[var(--font-display)] text-sm uppercase tracking-wider flex items-center gap-2 cursor-pointer"
          >
            Enter Safehouse
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

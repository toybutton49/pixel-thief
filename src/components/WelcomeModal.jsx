import React from 'react';
import { ArrowRight, Gamepad2, Keyboard, KeyRound, X } from 'lucide-react';
import { TOWN_NAME } from '../game/data/gameData.js';

export function WelcomeModal({ onClose, onLoadIn }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-briefing-title"
    >
      <div className="parchment-panel max-w-2xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#475569] pb-3">
          <div>
            <h2
              id="welcome-briefing-title"
              className="font-[var(--font-display)] text-xl sm:text-2xl text-[#172033]"
            >
              HOW THE JOB WORKS
            </h2>
            <p className="text-sm text-slate-600 mt-1">A quick guide for {TOWN_NAME}</p>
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

        <div className="parchment-inset p-4 flex items-start gap-3">
          <KeyRound className="w-6 h-6 text-[#7C3AED] shrink-0 mt-0.5" />
          <p className="text-base text-[#334155] leading-relaxed">
            Choose a contract, pack your tools, then find the four vault keys and secure the
            target. Return to the street-level getaway van to finish.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="parchment-inset p-4 space-y-2 text-[#172033]">
            <div className="flex items-center gap-2 font-bold text-[#0F766E]">
              <Keyboard className="w-5 h-5" />
              Keyboard + mouse
            </div>
            <p><strong>WASD</strong> move · <strong>Shift</strong> sprint · <strong>C</strong> crouch</p>
            <p><strong>E</strong> interact · <strong>F / Click</strong> attack · <strong>Q / Right Click</strong> gadget</p>
            <p><strong>1-4</strong> select tool · <strong>Esc</strong> pause · <strong>N</strong> map</p>
          </div>
          <div className="parchment-inset p-4 space-y-2 text-[#172033]">
            <div className="flex items-center gap-2 font-bold text-[#7C3AED]">
              <Gamepad2 className="w-5 h-5" />
              Xbox controller
            </div>
            <p><strong>Left Stick</strong> move · <strong>A</strong> interact · <strong>B</strong> crouch</p>
            <p><strong>X</strong> attack · <strong>RB</strong> gadget · <strong>Y</strong> reload</p>
            <p><strong>Menu</strong> pause · <strong>View</strong> map · D-pad cycles tools</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-wood px-4 py-3 text-sm font-bold uppercase cursor-pointer"
          >
            Back to Title
          </button>
          <button
            type="button"
            onClick={onLoadIn}
            className="pixel-btn-emerald px-6 py-3 font-[var(--font-display)] text-sm uppercase tracking-wider flex items-center gap-2 cursor-pointer"
          >
            Enter Safehouse
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

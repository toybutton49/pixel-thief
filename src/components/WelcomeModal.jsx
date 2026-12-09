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
      <div className="welcome-briefing parchment-panel max-w-4xl w-full max-h-[92vh] overflow-y-auto">
        <aside className="welcome-art-panel">
          <img src="/pixel-thief-logo.jpg" alt="" aria-hidden="true" />
          <div className="welcome-art-overlay" aria-hidden="true" />
          <div className="welcome-art-copy">
            <p>Field briefing</p>
            <strong>GET IN.<br />GET OUT.</strong>
            <span>{TOWN_NAME} / Night operation</span>
          </div>
          <div className="welcome-art-stats">
            <span>04 keys</span>
            <span>2-4 floors</span>
            <span>01 exit</span>
          </div>
        </aside>

        <section className="welcome-content p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-[#334155] pb-3">
            <div>
              <p className="landing-kicker mb-2">
                <KeyRound className="w-4 h-4" />
                Operation basics
              </p>
              <h2
                id="welcome-briefing-title"
                className="font-[var(--font-display)] text-xl sm:text-2xl text-slate-100"
              >
                HOW THE JOB WORKS
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Instructions"
              className="pixel-btn-wood p-2 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="parchment-inset welcome-mission p-4">
            Choose a contract, pack your tools, then recover four keys and secure the target.
            The getaway van is your only clean exit.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="parchment-inset p-4 space-y-2">
              <div className="flex items-center gap-2 font-bold text-teal-200">
                <Keyboard className="w-5 h-5" />
                Keyboard + mouse
              </div>
              <p><strong>WASD</strong> move · <strong>Shift</strong> sprint · <strong>C</strong> crouch</p>
              <p><strong>E</strong> interact · <strong>F / Click</strong> attack · <strong>Q / Right Click</strong> gadget</p>
              <p><strong>1-4</strong> select tool · <strong>Esc</strong> pause · <strong>N</strong> map</p>
            </div>
            <div className="parchment-inset p-4 space-y-2">
              <div className="flex items-center gap-2 font-bold text-violet-300">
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
        </section>
      </div>
    </div>
  );
}

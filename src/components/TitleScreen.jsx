import React from 'react';
import { BookOpen, Play, Settings } from 'lucide-react';

export function TitleScreen({
  onLoadIn,
  onOpenInstructions,
  onOpenSettings,
}) {
  return (
    <div className="title-landing fixed inset-0 z-20 overflow-auto bg-[#07101e]/90">
      <div className="min-h-full w-full max-w-[1920px] mx-auto flex flex-col px-6 py-6 sm:px-10 sm:py-8 lg:px-14 lg:py-10">
        <header className="flex items-center justify-between gap-4">
          <div>
            <p className="font-[var(--font-display)] text-2xl text-[#A78BFA]">PIXEL THIEF</p>
            <p className="text-[10px] font-mono tracking-[0.22em] text-teal-300 uppercase">
              Procedural stealth-heist game
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Settings"
            className="pixel-btn-wood px-3.5 py-2 text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </header>

        <main className="flex-1 grid lg:grid-cols-[minmax(0,0.82fr)_minmax(480px,1.18fr)] gap-8 lg:gap-12 items-center py-8 lg:py-12">
          <section className="title-copy-in space-y-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-mono uppercase tracking-[0.24em] text-teal-300">
                Plan the route. Read the room. Leave clean.
              </p>
              <h1 className="font-[var(--font-display)] text-4xl sm:text-5xl xl:text-6xl text-slate-50 tracking-tight leading-[0.98]">
                ONE TARGET.<br />
                <span className="text-[#A78BFA]">MANY WAYS IN.</span>
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Every contract creates a new layout, patrol plan, security network, and
                optional score. Build a loadout, control the risk, and choose how the
                job ends.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 max-w-xl">
              {[
                ['01', 'Scout', 'Read the floor and contract.'],
                ['02', 'Infiltrate', 'Use cover, tools, and doors.'],
                ['03', 'Extract', 'Secure the target and escape.'],
              ].map(([number, title, detail]) => (
                <div key={number} className="parchment-panel p-3">
                  <p className="text-[10px] font-mono font-bold text-teal-700">{number}</p>
                  <p className="font-[var(--font-display)] text-xs text-[#172033] mt-1">
                    {title}
                  </p>
                  <p className="text-[10px] text-slate-600 mt-1 leading-relaxed">{detail}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onLoadIn}
                className="pixel-btn-emerald px-6 py-3 font-[var(--font-display)] text-sm uppercase flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Enter Safehouse
              </button>
              <button
                type="button"
                onClick={onOpenInstructions}
                className="pixel-btn-gold px-5 py-3 font-[var(--font-display)] text-sm uppercase flex items-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                How to Play
              </button>
            </div>
          </section>

          <section className="title-art-in min-w-0">
            <div className="title-art-frame brass-frame relative overflow-hidden p-2 bg-[#050A14] shadow-2xl">
              <img
                src="/pixel-thief-logo.jpg"
                alt="Pixel Thief key art"
                className="title-key-art block w-full aspect-video object-cover"
              />
              <div className="title-art-scan pointer-events-none absolute inset-2" />
            </div>
            <p className="text-sm sm:text-base text-[#E2E8F0] leading-relaxed max-w-md">
              Offline single-player. Keyboard, mouse, and Xbox controller supported.
            </p>
          </section>
        </main>

        <footer className="flex justify-between text-[10px] font-mono text-slate-400">
          <span>ROBINTOWN OPERATIONS / LOCAL SAVE ENABLED</span>
          <span>v0.0.1</span>
        </footer>
      </div>
    </div>
  );
}

import React from 'react';
import { BookOpen, Play, Settings } from 'lucide-react';

export function TitleScreen({
  onLoadIn,
  onOpenInstructions,
  onOpenSettings,
}) {
  return (
    <div className="title-landing fixed inset-0 z-20 overflow-auto bg-[#07101e]/90">
      <div className="min-h-full w-full max-w-[1600px] mx-auto flex flex-col px-6 py-6 sm:px-10 sm:py-8">
        <header className="flex items-center justify-between gap-4">
          <div>
            <p className="font-[var(--font-display)] text-2xl text-[#A78BFA]">PIXEL THIEF</p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Settings"
            className="pixel-btn-wood px-4 py-2.5 text-sm font-bold uppercase flex items-center gap-2 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </header>

        <main className="flex-1 grid lg:grid-cols-[minmax(0,0.8fr)_minmax(440px,1.2fr)] gap-8 lg:gap-12 items-center py-8 lg:py-10">
          <section className="title-copy-in space-y-7">
            <div className="space-y-4 max-w-2xl">
              <h1 className="font-[var(--font-display)] text-4xl sm:text-5xl xl:text-6xl text-slate-50 tracking-tight leading-[0.98]">
                ONE TARGET.<br />
                <span className="text-[#A78BFA]">MANY WAYS IN.</span>
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                New layouts. Four vault keys. One clean escape.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onLoadIn}
                className="pixel-btn-emerald px-6 py-3.5 font-[var(--font-display)] text-sm uppercase flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Enter Safehouse
              </button>
              <button
                type="button"
                onClick={onOpenInstructions}
                className="pixel-btn-gold px-5 py-3.5 font-[var(--font-display)] text-sm uppercase flex items-center gap-2 cursor-pointer"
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
          </section>
        </main>

        <footer className="text-xs font-mono text-slate-400">
          Offline single-player · Keyboard, mouse, and Xbox controller
        </footer>
      </div>
    </div>
  );
}

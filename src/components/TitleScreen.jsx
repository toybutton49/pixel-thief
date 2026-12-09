import React, { useState } from 'react';
import {
  BookOpen,
  Crosshair,
  FolderOpen,
  KeyRound,
  MapPinned,
  Play,
  Radio,
  RotateCcw,
  Settings,
} from 'lucide-react';

export function TitleScreen({
  progression,
  missionCheckpoint,
  onLoadIn,
  onResumeHeist,
  onNewCareer,
  onOpenInstructions,
  onOpenSettings,
}) {
  const [confirmNewCareer, setConfirmNewCareer] = useState(false);
  const hasCareer = Boolean(progression?.seenWelcome);
  const savedFloor =
    missionCheckpoint?.map?.floors?.[missionCheckpoint.floorIndex]?.code || null;
  const primaryAction = missionCheckpoint ? onResumeHeist : onLoadIn;
  const primaryLabel = missionCheckpoint
    ? 'Resume Heist'
    : hasCareer
      ? 'Continue Career'
      : 'Enter Safehouse';

  return (
    <div className="title-landing fixed inset-0 z-20 overflow-auto bg-[#07101e]/90">
      <div className="landing-grid-overlay" aria-hidden="true" />
      <div className="landing-glow landing-glow-left" aria-hidden="true" />
      <div className="landing-glow landing-glow-right" aria-hidden="true" />
      <div className="relative z-10 min-h-full w-full max-w-[1600px] mx-auto flex flex-col px-6 py-6 sm:px-10 sm:py-8">
        <header className="landing-header flex items-center justify-between gap-4">
          <div className="landing-brand flex items-center gap-3">
            <div className="landing-brand-image">
              <img src="/pixel-thief-logo.jpg" alt="" aria-hidden="true" />
            </div>
            <div>
              <p className="font-[var(--font-display)] text-xl sm:text-2xl text-[#C4B5FD]">
                PIXEL THIEF
              </p>
              <p className="landing-microcopy">Robintown night operations</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="landing-build-status hidden sm:inline-flex">
              <Radio className="w-3.5 h-3.5" />
              Offline build
            </span>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              className="pixel-btn-wood px-4 py-2.5 text-sm font-bold uppercase flex items-center gap-2 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              Settings
            </button>
          </div>
        </header>

        <main className="landing-main flex-1 grid lg:grid-cols-[minmax(0,0.84fr)_minmax(460px,1.16fr)] gap-8 lg:gap-12 items-center py-8 lg:py-9">
          <section className="title-copy-in landing-copy space-y-7">
            <div className="space-y-5 max-w-2xl">
              <p className="landing-kicker">
                <Crosshair className="w-4 h-4" />
                {missionCheckpoint
                  ? 'Saved heist checkpoint'
                  : hasCareer
                    ? 'Saved career ready'
                    : 'New contract generated'}
              </p>
              <h1 className="landing-title font-[var(--font-display)] text-slate-50">
                THE CITY<br />
                SLEEPS.
                <span>YOU DON'T.</span>
              </h1>
              <p className="landing-lede text-base sm:text-lg text-slate-300 leading-relaxed">
                Scout the floor. Recover four keys. Crack the target.
                <br className="hidden sm:block" /> Leave before Robintown closes in.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={primaryAction}
                className="landing-primary pixel-btn-emerald px-6 py-4 font-[var(--font-display)] text-sm uppercase flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                {primaryLabel}
              </button>
              {missionCheckpoint && (
                <button
                  type="button"
                  onClick={onLoadIn}
                  className="pixel-btn-wood px-5 py-3.5 font-[var(--font-display)] text-sm uppercase flex items-center gap-2 cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4" />
                  Safehouse
                </button>
              )}
              <button
                type="button"
                onClick={onOpenInstructions}
                className="pixel-btn-gold px-5 py-3.5 font-[var(--font-display)] text-sm uppercase flex items-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                How to Play
              </button>
            </div>

            {(hasCareer || missionCheckpoint) && (
              <div className="landing-save-card">
                <div>
                  <strong>
                    {missionCheckpoint
                      ? `${savedFloor || 'Active'} · ${missionCheckpoint.email?.targetName || 'Active contract'}`
                      : `${progression.heistsCompleted || 0} completed · $${progression.cash || 0}`}
                  </strong>
                  <span>
                    {missionCheckpoint
                      ? `Checkpoint ${new Date(missionCheckpoint.savedAt).toLocaleString()}`
                      : 'Career progress loads automatically'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmNewCareer(true)}
                  className="pixel-btn-crimson px-3 py-2 text-[10px] font-bold uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  New Career
                </button>
              </div>
            )}

            <div className="landing-route" aria-label="Heist route">
              <div>
                <MapPinned className="w-4 h-4" />
                <span>01</span>
                Scout
              </div>
              <div>
                <KeyRound className="w-4 h-4" />
                <span>02</span>
                Recover
              </div>
              <div>
                <Crosshair className="w-4 h-4" />
                <span>03</span>
                Extract
              </div>
            </div>
          </section>

          <section className="title-art-in landing-visual min-w-0" aria-label="Pixel Thief artwork">
            <div className="landing-coordinate landing-coordinate-top" aria-hidden="true">
              41.0812N / 72.5448W
            </div>
            <div className="landing-art-shell brass-frame relative overflow-hidden">
              <div className="landing-art-label">
                <span>Target file</span>
                <strong>Robintown / After Dark</strong>
              </div>
              <div className="landing-art-counter">
                <KeyRound className="w-4 h-4" />
                04 keys
              </div>
              <img
                src="/pixel-thief-logo.jpg"
                alt="Pixel Thief key art"
                className="title-key-art block w-full aspect-video object-cover"
              />
              <div className="landing-art-vignette" aria-hidden="true" />
              <div className="title-art-scan pointer-events-none absolute inset-0" />
              <div className="landing-reticle" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="landing-art-caption">
                <span className="landing-live-dot" />
                Procedural location stream active
              </div>
            </div>
            <div className="landing-coordinate landing-coordinate-bottom" aria-hidden="true">
              CONTRACT // UNTRACEABLE
            </div>
          </section>
        </main>

        <footer className="landing-footer text-xs font-mono text-slate-400">
          <span>WASD move · E interact · N map</span>
          <span>Keyboard, mouse, and Xbox controller</span>
        </footer>
      </div>

      {confirmNewCareer && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-career-title"
        >
          <div className="parchment-panel brass-frame max-w-md w-full p-5 space-y-4">
            <div>
              <p className="landing-kicker mb-2">Career reset</p>
              <h2
                id="new-career-title"
                className="font-[var(--font-display)] text-lg text-slate-100"
              >
                START A NEW CAREER?
              </h2>
            </div>
            <p className="text-sm font-mono text-slate-300">
              Current progress and the active checkpoint will be replaced. Save slots stay intact.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmNewCareer(false)}
                className="pixel-btn-wood px-4 py-2.5 text-xs font-bold uppercase cursor-pointer"
              >
                Keep Career
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmNewCareer(false);
                  onNewCareer();
                }}
                className="pixel-btn-crimson px-4 py-2.5 text-xs font-bold uppercase cursor-pointer"
              >
                Start New Career
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

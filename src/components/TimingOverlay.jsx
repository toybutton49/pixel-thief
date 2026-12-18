import React from 'react';
import { KeyRound, X } from 'lucide-react';

export function TimingOverlay({
  challenge,
  interactKey = 'E',
  cancelKey = 'ESC',
  onHit,
  onCancel,
}) {
  if (!challenge) return null;

  const sweetLeftPct = challenge.sweetStart * 100;
  const sweetWidthPct = (challenge.sweetEnd - challenge.sweetStart) * 100;
  const cursorPct = challenge.cursorPos * 100;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Timing Challenge"
    >
      <div className="brass-frame max-w-md w-full p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#A78BFA]" />
            <div>
              <h3 className="font-[var(--font-display)] text-sm text-[#A78BFA] uppercase">
                {challenge.title}
              </h3>
              <p className="text-[11px] text-[#CBD5E1]">
                Pin {challenge.currentPin}/{challenge.totalPins}. Misses are safe to retry.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="pixel-btn-wood p-1.5 cursor-pointer"
            aria-label="Cancel lockpicking"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative h-10 bg-[#0B1220] border-2 border-[#475569] overflow-hidden">
          <div
            className="absolute top-0 bottom-0 bg-[#A78BFA]/35 border-x-2 border-[#A78BFA]"
            style={{ left: `${sweetLeftPct}%`, width: `${sweetWidthPct}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-1.5 bg-[#2DD4BF] shadow-[0_0_8px_#2DD4BF]"
            style={{ left: `calc(${cursorPct}% - 3px)` }}
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <p
            className={`text-xs font-medium ${
              challenge.feedbackTone === 'good'
                ? 'text-[#2DD4BF]'
                : challenge.feedbackTone === 'bad'
                  ? 'text-[#F87171]'
                  : 'text-[#E2E8F0]'
            }`}
          >
            {challenge.feedbackText}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-[11px] text-[#CBD5E1]">
            Stop the marker in the purple zone: [{interactKey}] · [{cancelKey}] cancel
          </span>
          <button
            type="button"
            onClick={onHit}
            className="pixel-btn-gold px-5 py-2 font-[var(--font-display)] text-xs uppercase cursor-pointer"
          >
            {challenge.currentPin < challenge.totalPins ? 'Set Pin' : 'Open'}
          </button>
        </div>
      </div>
    </div>
  );
}

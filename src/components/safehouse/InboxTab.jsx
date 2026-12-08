import React from 'react';
import { ArrowRight, Building2, CheckCircle2, Compass, Shuffle, Target } from 'lucide-react';
import { DISTRICT_METADATA, TOWN_NAME } from '../../game/data/gameData.js';
import { DistrictPixelEmblem } from '../PixelIcons.jsx';

export function InboxTab({
  progression,
  selectedEmail,
  onSelectEmail,
  onScoutContract,
  onNextStep,
}) {
  return (
    <div className="inbox-case grid grid-cols-1 lg:grid-cols-12 gap-4">
      <aside className="contract-index lg:col-span-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-teal-900/70">
          <span className="dossier-label">
            01 / Contract Index ({progression.emails.length})
          </span>
          <button
            type="button"
            data-testid="scout-random-btn"
            onClick={() => onScoutContract()}
            className="px-2.5 py-1 bg-teal-950/90 hover:bg-teal-900 border border-teal-600 text-[10px] font-mono font-bold text-violet-200 uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <Shuffle className="w-3 h-3 text-violet-300" />
            Scout New Job
          </button>
        </div>

        <div className="space-y-2 max-h-[390px] overflow-y-auto pr-1">
          {          progression.emails.map((email, index) => {
            const active = selectedEmail && selectedEmail.id === email.id;
            const meta = DISTRICT_METADATA[email.district];
            return (
              <button
                key={email.id}
                type="button"
                onClick={() => onSelectEmail(email.id)}
                className={`w-full text-left p-3 border-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-950/90 border-violet-400'
                    : 'bg-[#0B1525] border-teal-900/80 hover:border-teal-600'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="contract-number">{String(index + 1).padStart(2, '0')}</span>
                    <DistrictPixelEmblem district={email.district} className="w-8 h-8 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-teal-100 truncate">
                        {email.targetName}
                      </p>
                      <p className="text-[10px] font-mono text-teal-400/90 truncate">
                        {meta.name}
                      </p>
                    </div>
                  </div>
                  {email.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  ) : (
                    <span className="text-[11px] font-mono font-bold text-violet-300 shrink-0">
                      ${email.primaryPayout}
                    </span>
                  )}
                </div>

                <div className="contract-tags flex flex-wrap items-center gap-x-2 gap-y-1 mt-2 text-[10px] font-mono">
                  <span className="text-teal-200">{email.archetypeLabel}</span>
                  <span className="text-teal-700">|</span>
                  <span className="text-violet-300">{email.objectiveModeLabel}</span>
                  <span className="text-teal-700">|</span>
                  <span className="text-cyan-300">{email.atmosphereLabel || 'Twilight Gold'}</span>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="contract-dossier lg:col-span-8">
        {selectedEmail ? (
          <div className="dossier-sheet bg-[#0B1525] border-2 border-teal-800/90 p-4 space-y-3">
            <span className="dossier-pin" aria-hidden="true" />
            <div className="flex items-start justify-between gap-3 border-b border-teal-900 pb-3">
              <div>
                <p className="casefile-kicker">
                  FROM: {selectedEmail.sender} &lt;{selectedEmail.senderHandle}&gt; | {selectedEmail.timestamp}
                </p>
                <h3 className="font-[var(--font-display)] text-lg text-[#172033] mt-1">
                  {selectedEmail.subject}
                </h3>
              </div>
              <span className="px-2 py-1 bg-violet-500/20 border border-violet-400/60 text-xs font-mono font-bold text-violet-300 shrink-0">
                ${selectedEmail.primaryPayout}
              </span>
            </div>

            <div className="mission-callouts grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
              <div className="mission-callout">
                <Building2 className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <p>ROUTE</p>
                  <strong>{selectedEmail.archetypeLabel}</strong>
                </div>
              </div>
              <div className="mission-callout">
                <Target className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <p>TARGET</p>
                  <strong>{selectedEmail.objectiveModeLabel}</strong>
                </div>
              </div>
              <div className="mission-callout mission-risk">
                <p>RISK</p>
                <strong>{selectedEmail.twistLabel || 'Standard Layout'}</strong>
              </div>
              <div className="mission-callout mission-score">
                <p>OPTIONAL</p>
                <strong>+${selectedEmail.sideBonusPayout}</strong>
                <small>SIDE SCORE</small>
              </div>
            </div>

            <div className="handler-brief">
              <p className="dossier-label">HANDLER BRIEF</p>
              <p className="brief-copy">{selectedEmail.body}</p>
              <p className="side-intel">
                <Compass className="w-4 h-4 shrink-0 mt-0.5" />
                <span><strong>Side intel:</strong> {selectedEmail.rumor}</span>
              </p>
            </div>

            <div className="dossier-route flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-teal-900">
              <div>
                <span>KEYS</span><b>→</b><span>TARGET</span><b>→</b><span>1F EXIT</span>
                <small> Belt {progression.equippedLoadout.length}/4</small>
              </div>
              <button
                type="button"
                onClick={onNextStep}
                className="pixel-btn-gold px-5 py-2.5 font-[var(--font-display)] text-xs uppercase flex items-center gap-2 cursor-pointer"
              >
                Broker / Step 02
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 text-center text-xs font-mono text-teal-500">
            Select a contract from the {TOWN_NAME} feed.
          </div>
        )}
      </div>
    </div>
  );
}

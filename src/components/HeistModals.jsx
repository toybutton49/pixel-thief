import React from 'react';
import { Award, Play, RotateCcw, Save, Settings, ShieldAlert, Skull } from 'lucide-react';
import { TOWN_NAME } from '../game/data/gameData.js';

export function PauseModal({
  onResume,
  onRestart,
  onOpenSettings,
  onReturnSafehouse,
  onSaveAndReturn,
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
    >
      <div className="brass-frame max-w-sm w-full p-6 space-y-4 text-center">
        <h2 className="font-[var(--font-display)] text-2xl text-[#A78BFA]">PAUSED</h2>
        <p className="text-xs text-[#CBD5E1]">
          The heist is on hold. Quiet checkpoints autosave every 30 seconds; save and
          return anytime to resume after closing the game.
        </p>

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={onResume}
            className="pixel-btn-emerald w-full py-2.5 font-[var(--font-display)] text-xs uppercase flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Resume Heist
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="pixel-btn-gold w-full py-2.5 font-[var(--font-display)] text-xs uppercase flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Retry Layout
          </button>
          <button
            type="button"
            onClick={onSaveAndReturn}
            className="pixel-btn-wood w-full py-2.5 font-[var(--font-display)] text-xs uppercase flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save & Return
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="pixel-btn-wood w-full py-2.5 font-[var(--font-display)] text-xs uppercase flex items-center justify-center gap-2 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
          <button
            type="button"
            onClick={onReturnSafehouse}
            className="pixel-btn-crimson w-full py-2.5 font-[var(--font-display)] text-xs uppercase cursor-pointer"
          >
            Abort to Safehouse
          </button>
        </div>
      </div>
    </div>
  );
}

export function MissionAnalysisModal({
  summary,
  saveStatus,
  onReturnSafehouse,
  onReplay,
}) {
  if (!summary) return null;
  const isWin = summary.outcome === 'victory';
  const rewardText = (reward) => {
    if (!reward) return '';
    const parts = [];
    if (reward.cash) parts.push(`$${reward.cash}`);
    if (reward.xp) parts.push(`${reward.xp} XP`);
    if (reward.standing) parts.push(reward.standing);
    return parts.join(' · ') || reward.label;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mission Analysis"
    >
      <div className="mission-analysis-panel parchment-panel max-w-5xl w-full p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#475569] pb-3">
          <div>
            <p
              className={`text-xs font-bold uppercase tracking-widest ${
                isWin ? 'text-[#0F766E]' : 'text-[#991B1B]'
              }`}
            >
              {isWin
                ? 'Extraction Complete'
                : summary.defeatReason === 'arrested'
                  ? `Taken in by ${summary.arrestedBy || 'Robintown PD'} - Your career is safe`
                  : `The operation in ${TOWN_NAME} failed - Your career is safe`}
            </p>
            <h2 className="font-[var(--font-display)] text-2xl text-[#172033] mt-1">
              {isWin
                ? 'HEIST ANALYSIS'
                : summary.defeatReason === 'arrested'
                  ? 'ARRESTED IN THE FIELD'
                  : 'OPERATION FAILED'}
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              {summary.districtName} | {summary.archetypeLabel} | {summary.objectiveModeLabel}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            {isWin ? (
              <Award className="w-9 h-9 text-[#14B8A6]" />
            ) : (
              <Skull className="w-9 h-9 text-[#B91C1C]" />
            )}
            <span
              className={`mission-save-status ${
                saveStatus?.ok === false ? 'is-error' : ''
              }`}
              role="status"
            >
              <Save className="w-3.5 h-3.5" />
              {saveStatus?.ok === false ? 'SAVE FAILED' : 'CAREER AUTOSAVED'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="parchment-inset p-3">
            <p className="text-[10px] font-bold uppercase text-[#475569]">Net Payout</p>
            <p className="font-[var(--font-display)] text-lg text-[#0F766E] mt-1">
              +${summary.netCash}
            </p>
          </div>
          <div className="parchment-inset p-3">
            <p className="text-[10px] font-bold uppercase text-[#475569]">XP Earned</p>
            <p className="font-[var(--font-display)] text-lg text-[#1D4ED8] mt-1">
              +{summary.xpEarned} XP
            </p>
          </div>
          <div className="parchment-inset p-3">
            <p className="text-[10px] font-bold uppercase text-[#475569]">Mission Score</p>
            <p className="font-[var(--font-display)] text-lg text-[#172033] mt-1">
              {summary.missionMadmanScore}/100
            </p>
          </div>
          <div className="parchment-inset p-3">
            <p className="text-[10px] font-bold uppercase text-[#475569]">Town Reputation</p>
            <p className="font-[var(--font-display)] text-lg text-[#7C3AED] mt-1">
              {summary.newMadmanLabel} ({summary.newOverallMadmanScore})
            </p>
          </div>
        </div>

        <div className="mission-analysis-details">
          <div className="parchment-inset p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between font-bold text-[#172033]">
            <span className="flex items-center gap-1.5 uppercase">
              <ShieldAlert className="w-4 h-4 text-[#7C3AED]" />
              Reputation Shift ({summary.previousOverallMadmanScore} -&gt; {summary.newOverallMadmanScore})
            </span>
            <span>{summary.newMadmanLabel}</span>
          </div>
          <p className="text-[#334155]">{summary.newMadmanSummary}</p>
          {!isWin && (
            <p className="font-bold text-[#991B1B]">
              This run&apos;s loot, loose cash, and XP were lost. Your unlocked gear, skills, and bank balance are safe.
            </p>
          )}
            {isWin && summary.isRepeatSeed && (
              <p className="font-bold text-[#6D28D9]">
                Repeat contract seed detected: XP reduced to 25% to keep progression fair.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          <div className="parchment-inset px-3 py-2 flex justify-between">
            <span>Primary Target</span>
            <span className="font-bold">{summary.primaryComplete ? 'SECURED' : 'MISSED'}</span>
          </div>
          <div className="parchment-inset px-3 py-2 flex justify-between">
            <span>Side Objective</span>
            <span className="font-bold">{summary.sideComplete ? 'SECURED' : 'SKIPPED'}</span>
          </div>
          <div className="parchment-inset px-3 py-2 flex justify-between">
            <span>Loose Cash</span>
            <span className="font-bold">${summary.looseCashPicked}</span>
          </div>
          <div className="parchment-inset px-3 py-2 flex justify-between">
            <span>Alarms / Reports</span>
            <span className="font-bold">
              {summary.telemetry.alarmsTriggered} / {summary.telemetry.witnessReports}
            </span>
          </div>
          <div className="parchment-inset px-3 py-2 flex justify-between">
            <span>CCTV Erased</span>
            <span className="font-bold">{summary.telemetry.cctvErased ? 'YES' : 'NO'}</span>
          </div>
            <div className="parchment-inset px-3 py-2 flex justify-between">
              <span>Time</span>
              <span className="font-bold">{summary.elapsedSec}s</span>
            </div>
          </div>
        </div>

        <div className="parchment-inset p-3.5 space-y-2 text-xs">
          <p className="font-bold uppercase text-[#172033]">Objective Debrief</p>
          <ul className="mission-analysis-objectives">
            {(summary.objectiveResults || []).map((objective) => (
              <li key={objective.id} className="flex items-start justify-between gap-3">
                <div>
                  <p className={`font-bold ${objective.completed ? 'text-[#0F766E]' : 'text-[#475569]'}`}>
                    {objective.completed ? 'SECURED' : 'OPEN'} · {objective.label}
                    {objective.targetCount > 1 ? ` (${objective.current}/${objective.targetCount})` : ''}
                  </p>
                  <p className="text-[10px] text-[#64748B]">{objective.description}</p>
                </div>
                <span className="text-[10px] text-right text-[#6D28D9] shrink-0">
                  {rewardText(objective.reward)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onReplay}
            className="pixel-btn-wood px-4 py-2.5 font-[var(--font-display)] text-xs uppercase cursor-pointer"
          >
            Replay Contract
          </button>
          <button
            type="button"
            onClick={onReturnSafehouse}
            className="pixel-btn-emerald px-5 py-2.5 font-[var(--font-display)] text-xs uppercase cursor-pointer"
          >
            Return to Safehouse
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Coins,
  MapPin,
  Play,
  Save,
  Settings,
  Shield,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { TOWN_NAME } from '../game/data/gameData.js';
import { evaluateMadmanProfile } from '../game/mechanics/rules.js';
import { AlleyShopTab } from './safehouse/AlleyShopTab.jsx';
import { InboxTab } from './safehouse/InboxTab.jsx';
import { LoadoutTab } from './safehouse/LoadoutTab.jsx';
import { MadmanProfileTab } from './safehouse/MadmanProfileTab.jsx';
import { SaveSlotsTab } from './safehouse/SaveSlotsTab.jsx';
import { SkillTreeTab } from './safehouse/SkillTreeTab.jsx';

const PREP_STEPS = [
  { id: 'mission', num: '1', label: 'Choose Contract', Icon: MapPin },
  { id: 'gear', num: '2', label: 'Visit Broker', Icon: Store },
  { id: 'toolbelt', num: '3', label: 'Pack Toolbelt', Icon: Briefcase },
];

const EXTRA_PANELS = [
  { id: 'skills', label: 'Skills', Icon: Sparkles },
  { id: 'madman', label: 'Standing', Icon: Shield },
  { id: 'saves', label: 'Saves', Icon: Save },
];

/**
 * Streamlined 3-step Heist Prep workflow:
 * 1. Choose Contract -> 2. Visit Broker -> 3. Pack Toolbelt -> Launch Heist
 */
export function SafehouseHub({
  progression,
  saveSlots,
  activeSaveSlot,
  toast,
  onClearToast,
  onSelectEmail,
  onScoutContract,
  onUnlockSkill,
  onUnlockGadget,
  onRefillGadget,
  onBuyPistol,
  onBuySuppressor,
  onToggleSuppressor,
  onBuyAmmoPack,
  onBuyIntel,
  onToggleLoadoutItem,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onExportSlot,
  onImportSlot,
  onResetCampaign,
  onLaunchHeist,
  onOpenSettings,
  onReturnTitle,
  missionCheckpoint,
  onResumeHeist,
}) {
  const [step, setStep] = useState('mission');
  const [extraPanel, setExtraPanel] = useState(null);
  const [pendingLaunch, setPendingLaunch] = useState(null);

  const selectedEmail =
    progression.emails.find((e) => e.id === progression.selectedEmailId) ||
    progression.emails[0] ||
    null;
  const profile = evaluateMadmanProfile(progression.overallMadmanScore);

  const goToStep = (nextStep) => {
    setExtraPanel(null);
    setStep(nextStep);
  };

  const requestLaunchHeist = (email) => {
    if (!email) return;
    if (missionCheckpoint) {
      setPendingLaunch(email);
      return;
    }
    onLaunchHeist(email);
  };

  return (
    <div className="fixed inset-0 z-30 wood-desk-bg safehouse-casefile overflow-y-auto p-3 sm:p-5">
      <div className="safehouse-board mx-auto space-y-3.5">
        {/* Compact Top Header */}
        <div className="brass-frame case-file-header px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <span className="casefile-stamp" aria-hidden="true">RCB-77</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onReturnTitle}
              aria-label="Back to Main Page"
              className="pixel-btn-wood p-2 cursor-pointer"
              title="Main Page"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <p className="casefile-kicker">ROBINTOWN / NIGHT OPERATIONS</p>
              <h2 className="font-[var(--font-display)] text-base sm:text-lg text-[#172033] leading-tight">
                HEIST CASE FILE
              </h2>
              <div className="casefile-ledger flex items-center gap-3 text-xs font-mono mt-0.5">
                <span className="flex items-center gap-1 font-bold">
                  <Coins className="w-3.5 h-3.5" />${progression.cash}
                </span>
                <span>{progression.xp} XP</span>
                <span>
                  {profile.label} ({progression.overallMadmanScore})
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {EXTRA_PANELS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setExtraPanel((cur) => (cur === id ? null : id))}
                className={`px-2.5 py-1.5 text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer ${
                  extraPanel === id ? 'pixel-btn-gold' : 'pixel-btn-wood'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              className="pixel-btn-wood p-2 cursor-pointer"
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {missionCheckpoint && (
          <div className="border-2 border-teal-400 bg-[#071A22] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-[var(--font-display)] text-xs uppercase text-teal-300">
                Heist checkpoint ready
              </p>
              <p className="text-[11px] font-mono text-slate-300 mt-1">
                {missionCheckpoint.map?.floors?.[missionCheckpoint.floorIndex]?.code || '1F'} |{' '}
                {missionCheckpoint.email?.targetName || 'Active contract'} |{' '}
                {missionCheckpoint.persisted === false ? 'Session checkpoint' : 'Saved'}{' '}
                {new Date(missionCheckpoint.savedAt).toLocaleString()}
                {missionCheckpoint.persisted === false
                  ? ` | ${missionCheckpoint.persistenceMessage || 'Browser storage unavailable'}`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={onResumeHeist}
              className="pixel-btn-emerald px-4 py-2 text-xs font-bold uppercase flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Resume Heist
            </button>
          </div>
        )}

        {pendingLaunch && missionCheckpoint && (
          <div className="border-2 border-amber-400 bg-[#241B0B] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-[var(--font-display)] text-xs uppercase text-amber-200">
                  Replace existing checkpoint?
                </p>
                <p className="text-[11px] font-mono text-slate-200 mt-1">
                  Launching a new heist will discard the saved checkpoint for{' '}
                  {missionCheckpoint.email?.targetName || 'the active contract'}.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPendingLaunch(null)}
                className="pixel-btn-wood px-3 py-2 text-[10px] font-bold uppercase cursor-pointer"
              >
                Keep Checkpoint
              </button>
              <button
                type="button"
                onClick={() => {
                  const email = pendingLaunch;
                  setPendingLaunch(null);
                  onLaunchHeist(email);
                }}
                className="pixel-btn-crimson px-3 py-2 text-[10px] font-bold uppercase cursor-pointer"
              >
                Discard &amp; Continue
              </button>
            </div>
          </div>
        )}

        {/* Guided 3-Step Horizontal Stepper */}
        <div className="prep-route grid grid-cols-3 gap-2">
          {PREP_STEPS.map(({ id, num, label, Icon }) => {
            const active = !extraPanel && step === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => goToStep(id)}
                className={`prep-tab px-3 py-2.5 border-2 flex items-center justify-center gap-2 font-[var(--font-display)] text-xs sm:text-sm uppercase transition-colors cursor-pointer ${
                  active
                    ? 'is-active'
                    : 'is-idle'
                }`}
              >
                <span
                  className="prep-tab-number w-5 h-5 text-[11px] font-mono font-bold flex items-center justify-center"
                >
                  {num}
                </span>
                <Icon className="w-4 h-4 hidden sm:inline shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {toast && (
          <div className="parchment-panel px-4 py-2 flex items-center justify-between gap-3 text-xs font-bold text-[#0F766E]">
            <span>{toast}</span>
            <button
              type="button"
              onClick={onClearToast}
              className="p-1 hover:bg-[#334155] cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Step / Utility Content */}
        {extraPanel ? (
          <div className="crt-bezel case-utility p-3 sm:p-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-mono font-bold text-violet-300 uppercase">
                {EXTRA_PANELS.find((p) => p.id === extraPanel)?.label}
              </span>
              <button
                type="button"
                onClick={() => setExtraPanel(null)}
                className="pixel-btn-wood px-3 py-1 text-[11px] font-bold uppercase cursor-pointer"
              >
                Return to Prep
              </button>
            </div>
            <div className="crt-screen p-4 min-h-[420px]">
              {extraPanel === 'skills' && (
                <SkillTreeTab progression={progression} onUnlockSkill={onUnlockSkill} />
              )}
              {extraPanel === 'madman' && <MadmanProfileTab progression={progression} />}
              {extraPanel === 'saves' && (
                <SaveSlotsTab
                  slots={saveSlots}
                  activeSlot={activeSaveSlot}
                  onSaveSlot={onSaveSlot}
                  onLoadSlot={onLoadSlot}
                  onDeleteSlot={onDeleteSlot}
                  onExportSlot={onExportSlot}
                  onImportSlot={onImportSlot}
                  onResetCampaign={onResetCampaign}
                />
              )}
            </div>
          </div>
        ) : step === 'mission' ? (
          <div className="case-workspace crt-bezel p-3 sm:p-4">
            <div className="crt-screen p-4 min-h-[430px]">
              <InboxTab
                progression={progression}
                selectedEmail={selectedEmail}
                onSelectEmail={onSelectEmail}
                onScoutContract={onScoutContract}
                onNextStep={() => goToStep('gear')}
              />
            </div>
          </div>
        ) : step === 'gear' ? (
          <AlleyShopTab
            progression={progression}
            selectedEmail={selectedEmail}
            onUnlockGadget={onUnlockGadget}
            onRefillGadget={onRefillGadget}
            onBuyPistol={onBuyPistol}
            onBuySuppressor={onBuySuppressor}
            onBuyAmmoPack={onBuyAmmoPack}
            onBuyIntel={onBuyIntel}
            onPrevStep={() => goToStep('mission')}
            onNextStep={() => goToStep('toolbelt')}
          />
        ) : (
          <div className="case-workspace crt-bezel p-3 sm:p-4 space-y-3">
            <div className="crt-screen p-4 min-h-[400px]">
              <LoadoutTab
                progression={progression}
                selectedEmail={selectedEmail}
                onToggleItem={onToggleLoadoutItem}
                onToggleSuppressor={onToggleSuppressor}
                onPrevStep={() => goToStep('gear')}
                onLaunchHeist={requestLaunchHeist}
              />
            </div>
          </div>
        )}

        {/* Compact Footer Quick Action when viewing secondary utility panels */}
        {extraPanel && selectedEmail && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => requestLaunchHeist(selectedEmail)}
              className="pixel-btn-emerald px-5 py-2.5 font-[var(--font-display)] text-xs uppercase flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Launch Heist
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

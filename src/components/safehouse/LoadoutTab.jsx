import React from 'react';
import { ArrowLeft, Briefcase, Check, Play, Shield } from 'lucide-react';
import {
  DISTRICT_METADATA,
  GADGETS,
  GADGET_ORDER,
  MAX_LOADOUT_SLOTS,
  PISTOL_MAG_SIZE,
  WEAPONS,
} from '../../game/data/gameData.js';
import { evaluateSkillModifiers } from '../../game/mechanics/rules.js';
import { LoadoutPixelIcon } from '../PixelIcons.jsx';

export function LoadoutTab({
  progression,
  selectedEmail,
  onToggleItem,
  onToggleSuppressor,
  onPrevStep,
  onLaunchHeist,
}) {
  const mods = evaluateSkillModifiers(progression.unlockedSkills);
  const usedSlots = progression.equippedLoadout.length;

  const ownedWeapons = ['combat_knife'];
  if (progression.hasPistol) ownedWeapons.push('pistol_9mm');

  return (
    <div className="loadout-case space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-900 pb-2">
        <div>
          <h3 className="font-[var(--font-display)] text-sm uppercase flex items-center gap-2">
            <Briefcase className="w-4 h-4" />
            TOOLBELT ({usedSlots}/{MAX_LOADOUT_SLOTS} SLOTS)
          </h3>
          <p className="text-[11px] font-mono">
            Weapons use one slot and start holstered. Ammunition does not use a slot.
          </p>
        </div>

        {progression.hasPistol && (
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-1 bg-teal-950 border border-teal-700 text-violet-300">
              9mm Reserve: {progression.ammoReserve}
              {mods.startingExtraMags > 0
                ? ` (+${mods.startingExtraMags * PISTOL_MAG_SIZE} skill mag)`
                : ''}
            </span>
            {progression.hasSuppressor && (
              <button
                type="button"
                onClick={onToggleSuppressor}
                className={`px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                  progression.equipSuppressor ? 'pixel-btn-emerald' : 'pixel-btn-wood'
                }`}
              >
                Suppressor: {progression.equipSuppressor ? 'FITTED' : 'OFF'}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="loadout-blueprint space-y-3">
        <div className="loadout-section">
          <p className="dossier-label mb-2 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            Weapons (one slot each)
          </p>
          <div className="flex flex-wrap gap-3 mb-2 text-[9px] font-mono font-bold uppercase">
            <span className="text-violet-300">Violet: equipped</span>
            <span className="text-cyan-300">Cyan: ready to equip</span>
            <span className="text-slate-500">Dim: locked or full</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ownedWeapons.map((wId) => {
              const w = WEAPONS[wId];
              const equipped = progression.equippedLoadout.includes(wId);
              const full = !equipped && usedSlots >= MAX_LOADOUT_SLOTS;
              return (
                <button
                  key={wId}
                  type="button"
                  disabled={full}
                  aria-pressed={equipped}
                  onClick={() => onToggleItem(wId)}
                  className={`p-3 border-2 text-left flex items-center justify-between gap-3 transition-colors ${
                    equipped
                      ? 'bg-[#211A42] border-violet-400 shadow-[inset_4px_0_0_#A78BFA] cursor-pointer'
                      : full
                        ? 'bg-[#08111E] border-teal-950 opacity-50 cursor-not-allowed'
                        : 'bg-[#0B202B] border-cyan-700 shadow-[inset_4px_0_0_#22D3EE] hover:border-cyan-400 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <LoadoutPixelIcon id={wId} className="w-8 h-8 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-teal-100">{w.name}</p>
                      <p className="text-[11px] font-mono text-teal-400">{w.role}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-1 text-[10px] font-mono font-bold uppercase ${
                      equipped
                        ? 'bg-violet-400 text-black flex items-center gap-1'
                        : 'bg-teal-900 text-teal-200'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3 h-3" />
                        SLOT {progression.equippedLoadout.indexOf(wId) + 1}
                      </>
                    ) : (
                      'AVAILABLE'
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="loadout-section loadout-tools">
          <p className="dossier-label mb-2">
            03 / UNLOCKED TOOLS &amp; GADGETS
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {GADGET_ORDER.map((gId) => {
              const def = GADGETS[gId];
              const unlocked = progression.unlockedGadgets.includes(gId);
              const stock = progression.gadgetStock[gId] || 0;
              const equipped = progression.equippedLoadout.includes(gId);
              const full = !equipped && usedSlots >= MAX_LOADOUT_SLOTS;

              return (
                <button
                  key={gId}
                  type="button"
                  disabled={!unlocked || full}
                  aria-pressed={equipped}
                  onClick={() => onToggleItem(gId)}
                  className={`p-3 border-2 text-left space-y-2 transition-colors ${
                    !unlocked
                      ? 'bg-[#070D18] border-teal-950 opacity-45 cursor-not-allowed'
                      : equipped
                        ? 'bg-[#211A42] border-violet-400 shadow-[inset_4px_0_0_#A78BFA] cursor-pointer'
                        : full
                          ? 'bg-[#08111E] border-teal-900 opacity-55 cursor-not-allowed'
                          : 'bg-[#0B202B] border-cyan-800 shadow-[inset_4px_0_0_#22D3EE] hover:border-cyan-400 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <LoadoutPixelIcon id={gId} className="w-7 h-7 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-teal-100">{def.name}</p>
                        <p className="text-[10px] font-mono text-teal-400">
                          {unlocked ? `Stock: ${stock}/${def.maxCarry}` : 'Unlock at Shop'}
                        </p>
                      </div>
                    </div>
                    {equipped && (
                      <span className="px-1.5 py-0.5 bg-violet-400 text-black text-[10px] font-mono font-bold">
                        PACKED #{progression.equippedLoadout.indexOf(gId) + 1}
                      </span>
                    )}
                    {!equipped && unlocked && !full && (
                      <span className="px-1.5 py-0.5 border border-cyan-600 text-cyan-300 text-[9px] font-mono font-bold">
                        READY
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-teal-300/80 leading-snug">
                    {def.role}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="launch-strip flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-teal-900">
        <button
          type="button"
          onClick={onPrevStep}
          className="pixel-btn-wood px-4 py-2 text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back: Visit Broker
        </button>
        {selectedEmail && (
          <button
            type="button"
            onClick={() => onLaunchHeist(selectedEmail)}
            className="pixel-btn-emerald px-6 py-2.5 font-[var(--font-display)] text-sm uppercase flex items-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Launch Heist - {DISTRICT_METADATA[selectedEmail.district].name}
          </button>
        )}
      </div>
    </div>
  );
}

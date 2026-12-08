import React from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Crosshair, Eye, Lock, ShoppingBag } from 'lucide-react';
import {
  AMMO_PACK_COST,
  AMMO_PACK_COUNT,
  GADGETS,
  GADGET_ORDER,
  INTEL_OPTIONS,
  PISTOL_COST,
  SIDEARM_SUPPRESSOR_COST,
} from '../../game/data/gameData.js';
import { getGadgetGoalStatus } from '../../game/data/shopGoals.js';
import { evaluateSkillModifiers } from '../../game/mechanics/rules.js';
import { LoadoutPixelIcon } from '../PixelIcons.jsx';

export function AlleyShopTab({
  progression,
  selectedEmail,
  onUnlockGadget,
  onRefillGadget,
  onBuyPistol,
  onBuySuppressor,
  onBuyAmmoPack,
  onBuyIntel,
  onPrevStep,
  onNextStep,
}) {
  const mods = evaluateSkillModifiers(progression.unlockedSkills);
  const ownedIntel = selectedEmail ? progression.purchasedIntel[selectedEmail.id] || {} : {};

  return (
    <div className="shop-case space-y-4">
      <div className="brass-frame broker-header p-4 flex items-center justify-between gap-4">
        <div>
          <h3 className="font-[var(--font-display)] text-lg text-[#172033]">
            SILAS THE BROKER
          </h3>
          <p className="text-sm text-[#475569]">Tools, ammo, intel.</p>
        </div>
        <div className="parchment-panel px-4 py-2 text-center shrink-0">
          <p className="text-xs font-bold uppercase text-[#475569]">Cash</p>
          <p className="font-[var(--font-display)] text-xl text-[#0F766E]">${progression.cash}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 parchment-panel stock-sheet p-4 space-y-3">
          <h4 className="font-[var(--font-display)] text-xs uppercase text-[#172033] flex items-center gap-1.5 border-b-2 border-[#475569] pb-2">
            <ShoppingBag className="w-4 h-4 text-[#7C3AED]" />
            Tools &amp; Gadgets (Goal-Unlocked)
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {GADGET_ORDER.map((gId) => {
              const def = GADGETS[gId];
              const unlocked = progression.unlockedGadgets.includes(gId);
              const stock = progression.gadgetStock[gId] || 0;
              const goal = getGadgetGoalStatus(gId, progression.goals);
              const canUnlock = !unlocked && goal.met && progression.cash >= def.unlockCost;
              const canRefill = unlocked && stock < def.maxCarry && progression.cash >= def.refillCost;
              const isFull = unlocked && stock >= def.maxCarry;

              return (
                <div key={gId} className="parchment-inset p-3 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <LoadoutPixelIcon id={gId} className="w-7 h-7 shrink-0" />
                      <div>
                        <p className="font-bold text-[#172033]">{def.name}</p>
                        <p className="text-xs text-[#475569]">
                          {unlocked ? def.role : goal.requirementText}
                        </p>
                      </div>
                    </div>
                    {unlocked && (
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-mono font-bold border shrink-0 ${
                          isFull
                            ? 'bg-[#EDE9FE] border-[#7C3AED] text-[#6D28D9]'
                            : stock > 0
                              ? 'bg-[#CCFBF1] border-[#0D9488] text-[#0F766E]'
                              : 'bg-[#CBD5E1] border-[#64748B] text-[#475569]'
                        }`}
                      >
                        OWNED: {stock}/{def.maxCarry}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#334155] leading-snug">{def.description}</p>

                  {unlocked ? (
                    <button
                      type="button"
                      disabled={!canRefill}
                      onClick={() => onRefillGadget(gId)}
                      className={`w-full py-2 text-sm font-bold uppercase ${
                        canRefill ? 'pixel-btn-emerald cursor-pointer' : 'pixel-btn-disabled'
                      }`}
                    >
                      {stock >= def.maxCarry ? 'MAX STOCK' : `REFILL +1 ($${def.refillCost})`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canUnlock}
                      onClick={() => onUnlockGadget(gId)}
                      className={`w-full py-2 text-sm font-bold uppercase flex items-center justify-center gap-1 ${
                        canUnlock ? 'pixel-btn-gold cursor-pointer' : 'pixel-btn-disabled'
                      }`}
                    >
                      {!goal.met && <Lock className="w-3 h-3" />}
                      {goal.met ? `UNLOCK ($${def.unlockCost})` : `LOCKED (${goal.progressText})`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="parchment-panel stock-sheet p-4 space-y-3">
            <h4 className="font-[var(--font-display)] text-xs uppercase text-[#172033] flex items-center gap-1.5 border-b-2 border-[#475569] pb-2">
              <Crosshair className="w-4 h-4 text-[#991B1B]" />
              Under-The-Counter Firearms
            </h4>

            <div className="parchment-inset p-3 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <LoadoutPixelIcon id="pistol_9mm" className="w-7 h-7" />
                  <div>
                    <p className="font-bold text-[#172033]">Compact 9mm Sidearm</p>
                    <p className="text-xs text-[#475569]">
                      Starts holstered | Manual reload [R]
                    </p>
                  </div>
                </div>
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-mono font-bold border shrink-0 flex items-center gap-1 ${
                    progression.hasPistol
                      ? 'bg-[#CCFBF1] border-[#0D9488] text-[#0F766E]'
                      : 'bg-[#CBD5E1] border-[#64748B] text-[#475569]'
                  }`}
                >
                  {progression.hasPistol && <CheckCircle2 className="w-3 h-3" />}
                  {progression.hasPistol ? `OWNED (${progression.ammoReserve} RDS)` : 'NOT OWNED'}
                </span>
              </div>

              {!progression.hasPistol ? (
                <button
                  type="button"
                  disabled={!mods.canBuyGun || progression.cash < PISTOL_COST}
                  onClick={onBuyPistol}
                  className={`w-full py-2 text-sm font-bold uppercase ${
                    mods.canBuyGun && progression.cash >= PISTOL_COST
                      ? 'pixel-btn-gold cursor-pointer'
                      : 'pixel-btn-disabled'
                  }`}
                >
                  {!mods.canBuyGun
                    ? 'Unlock "Black Market Firearms" Skill First'
                    : `Buy Compact 9mm ($${PISTOL_COST})`}
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={progression.cash < AMMO_PACK_COST}
                    onClick={onBuyAmmoPack}
                    className={`py-1.5 text-[10px] font-bold uppercase ${
                      progression.cash >= AMMO_PACK_COST ? 'pixel-btn-emerald cursor-pointer' : 'pixel-btn-disabled'
                    }`}
                  >
                    +{AMMO_PACK_COUNT} Ammo (${AMMO_PACK_COST})
                  </button>
                  <button
                    type="button"
                    disabled={progression.hasSuppressor || progression.cash < SIDEARM_SUPPRESSOR_COST}
                    onClick={onBuySuppressor}
                    className={`py-1.5 text-[10px] font-bold uppercase ${
                      progression.hasSuppressor
                        ? 'pixel-btn-disabled'
                        : progression.cash >= SIDEARM_SUPPRESSOR_COST
                          ? 'pixel-btn-gold cursor-pointer'
                          : 'pixel-btn-disabled'
                    }`}
                  >
                    {progression.hasSuppressor ? 'Suppressor Owned' : `Suppressor ($${SIDEARM_SUPPRESSOR_COST})`}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="parchment-panel intel-sheet p-4 space-y-2.5">
            <h4 className="font-[var(--font-display)] text-xs uppercase text-[#172033] flex items-center gap-1.5 border-b-2 border-[#475569] pb-2">
              <Eye className="w-4 h-4 text-[#0369A1]" />
              Mission Intel {selectedEmail ? `(${selectedEmail.targetName})` : ''}
            </h4>

            {INTEL_OPTIONS.map((intel) => {
              const owned = Boolean(ownedIntel[intel.id]);
              const canBuy = Boolean(selectedEmail) && !owned && progression.cash >= intel.cost;
              return (
                <div key={intel.id} className="parchment-inset p-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-[#172033]">{intel.name}</p>
                    <p className="text-[10px] text-[#475569]">{intel.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => selectedEmail && onBuyIntel(selectedEmail.id, intel.id)}
                    className={`px-3 py-1.5 text-[10px] font-bold uppercase shrink-0 ${
                      owned
                        ? 'pixel-btn-disabled'
                        : canBuy
                          ? 'pixel-btn-gold cursor-pointer'
                          : 'pixel-btn-disabled'
                    }`}
                  >
                    {owned ? 'OWNED' : `$${intel.cost}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="brass-frame px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onPrevStep}
          className="pixel-btn-wood px-4 py-2 text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back: Choose Contract
        </button>
        <button
          type="button"
          onClick={onNextStep}
          className="pixel-btn-gold px-5 py-2.5 font-[var(--font-display)] text-xs uppercase flex items-center gap-2 cursor-pointer"
        >
          Next: Pack Toolbelt
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

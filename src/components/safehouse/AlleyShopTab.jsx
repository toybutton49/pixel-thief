import React from 'react';
import { ArrowLeft, ArrowRight, Backpack, CheckCircle2, Crosshair, Eye, Lock, ShoppingBag } from 'lucide-react';
import {
  AMMO_PACK_COST,
  AMMO_PACK_COUNT,
  GADGETS,
  GADGET_ORDER,
  INTEL_OPTIONS,
  PISTOL_COST,
  SIDEARM_SUPPRESSOR_COST,
  TOWN_NAME,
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
      <div className="brass-frame broker-header p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <svg
            viewBox="0 0 32 32"
            className="w-16 h-16 shrink-0 border-2 border-[#8B5CF6] bg-[#172033]"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <rect x="0" y="0" width="32" height="32" fill="#0B1220" />
            <rect x="8" y="4" width="16" height="5" fill="#1E293B" />
            <rect x="6" y="8" width="20" height="2" fill="#0F172A" />
            <rect x="10" y="10" width="12" height="9" fill="#E6B89C" />
            <rect x="12" y="13" width="3" height="2" fill="#0F172A" />
            <rect x="17" y="13" width="3" height="2" fill="#0F172A" />
            <rect x="7" y="19" width="18" height="10" fill="#334155" />
            <rect x="13" y="19" width="6" height="10" fill="#7F1D1D" />
            <rect x="0" y="26" width="32" height="6" fill="#1E293B" />
            <rect x="0" y="26" width="32" height="2" fill="#14B8A6" />
          </svg>
          <div>
            <p className="casefile-kicker">
              02 / BACK ALLEY BROKERS · COUNTER #3
            </p>
            <h3 className="font-[var(--font-display)] text-lg text-[#F8FAFC]">
              SILAS THE BROKER
            </h3>
            <p className="text-xs text-[#334155] max-w-md">
              &quot;Cash up front, no questions asked. Complete {TOWN_NAME} job goals and I&apos;ll
              bring the better gear out from under the counter.&quot;
            </p>
          </div>
        </div>
        <div className="parchment-panel px-4 py-2 text-center shrink-0">
          <p className="text-[10px] font-bold uppercase text-[#475569]">Your Cash</p>
          <p className="font-[var(--font-display)] text-xl text-[#0F766E]">${progression.cash}</p>
        </div>
      </div>

      {/* Current Owned Inventory Summary Bar so players never over-buy or double-buy */}
      <div className="parchment-panel inventory-strip p-3 space-y-2" data-testid="shop-inventory-bar">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#64748B] pb-1.5">
          <p className="font-[var(--font-display)] text-[11px] uppercase text-[#172033] flex items-center gap-1.5">
            <Backpack className="w-4 h-4 text-[#0F766E]" />
            Your Inventory
          </p>
          <p className="text-[10px] font-bold uppercase text-[#475569]">
            Check stock before buying
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <div className="px-2 py-1 bg-[#CBD5E1] border border-[#475569] flex items-center gap-1.5 font-bold text-[#172033]">
            <LoadoutPixelIcon id="combat_knife" className="w-4 h-4" />
            <span>Knife</span>
            <span className="text-[#0F766E]">OWNED</span>
          </div>
          {progression.hasPistol ? (
            <div className="px-2 py-1 bg-[#CBD5E1] border border-[#475569] flex items-center gap-1.5 font-bold text-[#172033]">
              <LoadoutPixelIcon id="pistol_9mm" className="w-4 h-4" />
              <span>9mm Pistol</span>
              <span className="text-[#0F766E]">
                {progression.ammoReserve} RDS{progression.hasSuppressor ? ' + SILENCED' : ''}
              </span>
            </div>
          ) : (
            <div className="px-2 py-1 bg-[#B6C2D2]/60 border border-[#64748B] text-[#475569] font-semibold">
              9mm Pistol: Not Owned
            </div>
          )}
          {GADGET_ORDER.map((gId) => {
            const def = GADGETS[gId];
            const unlocked = progression.unlockedGadgets.includes(gId);
            const stock = progression.gadgetStock[gId] || 0;
            if (!unlocked && stock <= 0) return null;
            const isFull = stock >= def.maxCarry;
            return (
              <div
                key={`inv_${gId}`}
                className={`px-2 py-1 border flex items-center gap-1.5 font-bold ${
                  isFull
                    ? 'bg-[#EDE9FE] border-[#7C3AED] text-[#312E81]'
                    : stock > 0
                      ? 'bg-[#CCFBF1] border-[#0D9488] text-[#0F766E]'
                      : 'bg-[#CBD5E1] border-[#64748B] text-[#475569]'
                }`}
              >
                <LoadoutPixelIcon id={gId} className="w-4 h-4" />
                <span>{def.shortName}</span>
                <span className="font-mono">
                  x{stock}/{def.maxCarry}
                </span>
              </div>
            );
          })}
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
                        <p className="text-[10px] text-[#475569]">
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
                  <p className="text-[11px] text-[#334155] leading-snug">{def.description}</p>

                  {unlocked ? (
                    <button
                      type="button"
                      disabled={!canRefill}
                      onClick={() => onRefillGadget(gId)}
                      className={`w-full py-1.5 text-[11px] font-bold uppercase ${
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
                      className={`w-full py-1.5 text-[11px] font-bold uppercase flex items-center justify-center gap-1 ${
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
                    <p className="text-[10px] text-[#475569]">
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
                  className={`w-full py-1.5 text-[11px] font-bold uppercase ${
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

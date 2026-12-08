import React from 'react';
import { Clock, Crosshair, Hand, RotateCw } from 'lucide-react';
import { LoadoutPixelIcon } from './PixelIcons.jsx';

/**
 * Compact, icon-led tactile 4-slot toolbelt with crisp keycaps and minimal text.
 */
export function HudBelt({
  hud,
  onSelectSlot,
  onToggleHolster,
  onReload,
  onSlowTime,
}) {
  return (
    <div className="flex items-center justify-center gap-2 pointer-events-auto">
      <div className="hud-plaque p-1.5 flex items-center gap-1.5">
        {hud.beltSlots.map((slot) => {
          const badge = slot.isWeapon
            ? slot.itemId === 'pistol_9mm'
              ? `${slot.count}/${slot.reserve}`
              : slot.isDrawn
              ? 'DRAWN'
              : 'STOWED'
            : `x${slot.count}`;
          const isUsable = slot.isWeapon
            ? slot.itemId === 'combat_knife' || slot.count > 0 || slot.reserve > 0
            : slot.count > 0;
          return (
            <button
              key={`${slot.itemId}_${slot.slotIndex}`}
              type="button"
              onClick={() => onSelectSlot(slot.slotIndex)}
              aria-label={`Select slot ${slot.slotIndex + 1}: ${slot.shortName}`}
              aria-pressed={slot.isSelected}
              title={`[${slot.slotIndex + 1}] ${slot.shortName} (${badge})${
                slot.isSelected ? ' - selected' : ''
              }${slot.isDrawn ? ' - drawn' : ''}${isUsable ? ' - usable' : ' - empty'}`}
              className={`relative w-14 h-12 border-2 flex items-center justify-center transition-colors cursor-pointer ${
                slot.isSelected
                  ? 'bg-[#312E81] border-[#C4B5FD] ring-2 ring-violet-500/45'
                  : slot.isDrawn
                    ? 'bg-[#123127] border-[#34D399]'
                    : isUsable
                      ? 'bg-[#0C2630] border-cyan-700 hover:border-cyan-400'
                      : 'bg-[#111827] border-[#334155] opacity-60 hover:border-slate-500'
              }`}
            >
              <span className="absolute top-0.5 left-1 text-[9px] font-mono font-bold text-[#94A3B8]">
                {slot.slotIndex + 1}
              </span>
              <LoadoutPixelIcon id={slot.itemId} className="w-7 h-7" />
              <span
                className={`absolute bottom-0.5 right-1 text-[9px] font-mono font-bold px-1 leading-tight ${
                  slot.isWeapon && slot.isDrawn
                    ? 'bg-[#991B1B] text-[#FEE2E2]'
                    : 'bg-[#090D16]/85 text-[#F1F5F9]'
                }`}
              >
                {badge}
              </span>
              {slot.isSelected && (
                <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-5 h-1 bg-violet-300" />
              )}
            </button>
          );
        })}
      </div>

      <div className="hud-plaque p-1.5 flex items-center gap-1.5">
        {(hud.hasPistolEquipped || hud.hasKnifeEquipped) && (
          <button
            type="button"
            onClick={onToggleHolster}
            aria-label={hud.weaponState === 'unarmed' ? 'Draw Weapon' : 'Holster Weapon'}
            title={`[${hud.controlKeys?.holster || 'H'}] ${hud.weaponState === 'unarmed' ? 'Draw Weapon' : 'Holster Weapon'}`}
            className={`h-12 px-2.5 flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              hud.weaponState === 'unarmed' ? 'pixel-btn-wood' : 'pixel-btn-gold'
            }`}
          >
            {hud.weaponState === 'unarmed' ? (
              <Crosshair className="w-4 h-4" />
            ) : (
              <Hand className="w-4 h-4" />
            )}
            <span className="text-[9px] font-mono font-bold">{hud.controlKeys?.holster || 'H'}</span>
          </button>
        )}

        {hud.hasPistolEquipped && (
          <button
            type="button"
            onClick={onReload}
            aria-label="Reload Pistol"
            title={`[${hud.controlKeys?.reload || 'R'}] Manual Reload (${hud.pistolAmmoInMag}/${hud.pistolAmmoReserve})`}
            className="pixel-btn-gold h-12 px-2.5 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            <RotateCw className={`w-4 h-4 ${hud.isReloading ? 'animate-spin' : ''}`} />
            <span className="text-[9px] font-mono font-bold">
              {hud.isReloading ? '...' : `${hud.controlKeys?.reload || 'R'} ${hud.pistolAmmoInMag}`}
            </span>
          </button>
        )}

        {hud.slowTimeUnlocked && (
          <button
            type="button"
            onClick={onSlowTime}
            aria-label="Activate Slow Time"
            title={`[${hud.controlKeys?.slowTime || 'T'}] Slow Time`}
            disabled={hud.slowTimeCooldown > 0 && hud.slowTimeRemaining <= 0}
            className={`h-12 px-2.5 flex flex-col items-center justify-center gap-0.5 ${
              hud.slowTimeRemaining > 0
                ? 'pixel-btn-emerald cursor-pointer'
                : hud.slowTimeCooldown > 0
                  ? 'pixel-btn-disabled'
                  : 'pixel-btn-wood cursor-pointer'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span className="text-[9px] font-mono font-bold">
              {hud.slowTimeRemaining > 0
                ? `${hud.slowTimeRemaining.toFixed(1)}s`
                : hud.slowTimeCooldown > 0
                  ? `${Math.ceil(hud.slowTimeCooldown)}s`
                  : (hud.controlKeys?.slowTime || 'T')}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

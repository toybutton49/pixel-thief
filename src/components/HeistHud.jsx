import React, { useEffect, useState } from 'react';
import {
  Bug,
  Coins,
  EyeOff,
  Flame,
  Footprints,
  Hand,
  Heart,
  KeyRound,
  Map,
  Pause,
  Save,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HudBelt } from './HudBelt.jsx';
import { HudMissionsDrawer } from './HudMissionsDrawer.jsx';
import { GAME_CONFIG } from '../game/data/gameConfig.js';
import {
  LoadoutPixelIcon,
  StancePixelIcon,
  VaultKeyPixelIcon,
} from './PixelIcons.jsx';

/**
 * Icon-first, low-clutter tactical HUD designed for crisp 16-bit readability.
 */
export function HeistHud({
  hud,
  onSelectSlot,
  onToggleHolster,
  onReload,
  onSlowTime,
  onToggleMute,
  onToggleDebug,
  onToggleOverviewMap,
  onOpenSettings,
  onPause,
  onSkipIntro,
  onTriggerExfil,
}) {
  const [missionsOpen, setMissionsOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      const key = hud?.controlCodes?.objectives || 'KeyJ';
      const matches = e.code === key;
      if (matches && !e.repeat) {
        setMissionsOpen((prev) => !prev);
      }
    };
    const onGamepadToggle = () => setMissionsOpen((prev) => !prev);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pixel-thief:toggle-objectives', onGamepadToggle);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pixel-thief:toggle-objectives', onGamepadToggle);
    };
  }, [hud?.controlCodes?.objectives]);

  if (!hud) return null;

  if (hud.mode === 'intro' || hud.mode === 'outro') {
    const isIntro = hud.mode === 'intro';
    return (
      <div
        className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between px-4 py-12"
        data-testid={isIntro ? 'mission-intro-overlay' : 'mission-outro-overlay'}
      >
        <div className="flex justify-center">
          <div className="hud-plaque px-4 py-2 text-center">
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#CBD5E1]">
              {hud.districtName} | {hud.operationProfileLabel || hud.atmosphereLabel || 'Robintown'}
            </div>
            <div className="font-[var(--font-display)] text-sm text-[#A78BFA]">
              {isIntro ? `ARRIVING AT ${hud.archetypeLabel}` : 'GETAWAY EXFIL IN PROGRESS'}
            </div>
          </div>
        </div>
        <div className="flex justify-center pointer-events-auto">
          {isIntro ? (
            <button
              type="button"
              onClick={onSkipIntro}
              data-testid="skip-intro-btn"
              className="pixel-btn-gold px-4 py-2 text-xs cursor-pointer"
            >
              SKIP INTRO [{hud.inputScheme === 'gamepad' ? 'A' : 'E'}]
            </button>
          ) : (
            <div className="hud-plaque px-4 py-2 text-xs font-bold text-[#2DD4BF]">
              ESCAPE ROUTE CLEAR...
            </div>
          )}
        </div>
      </div>
    );
  }

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const totalBag = hud.carriedLoot + hud.looseCashPicked;
  const vaultKeys = hud.vaultKeys || [];
  const keysFound = hud.vaultKeysCollected || 0;
  const keysReq = hud.vaultKeysRequired || 4;
  const allKeysReady = keysFound >= keysReq;

  const stanceTitle = hud.isHidden
    ? hud.hiddenCompromised
      ? 'Hidden (Spotted)'
      : 'Hidden in Cover'
    : `Stance: ${hud.movementState}`;

  const weaponTitle =
    hud.weaponState === 'pistol'
      ? hud.isSuppressorAttached
        ? '9mm Pistol (Suppressed)'
        : '9mm Pistol (Armed)'
      : hud.weaponState === 'knife'
        ? 'Combat Knife (Armed)'
        : 'Unarmed (Holstered)';

  const stealthActive = hud.isHidden || hud.inShadow || hud.inSmoke;
  const arrestDurationSec =
    hud.arrestDurationSec || GAME_CONFIG.combat.arrestDurationSec;

  return (
    <div
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4"
      data-testid="heist-hud"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="hud-plaque p-2.5 w-[224px] space-y-2 pointer-events-auto">
            {/* Row 1: Vitality + Cash Bag */}
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-[#EF4444] shrink-0 fill-[#EF4444]" />
                <div className="flex-1 h-2.5 bg-[#0B1220] border border-[#475569] overflow-hidden">
                  <div
                    className="h-full bg-[#14B8A6] transition-all duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
                <span className="text-[11px] font-mono font-bold text-[#F8FAFC] w-7 text-right tabular-nums">
                  {hud.hp}
                </span>
              </div>

              <div
                className="px-2 py-0.5 bg-[#0F172A] border border-[#475569] flex items-center gap-1 shrink-0"
                title="Loot secured on this run"
              >
                <Coins className="w-3.5 h-3.5 text-[#A78BFA]" />
                <span className="text-xs font-mono font-bold text-[#A78BFA] tabular-nums">
                  ${totalBag}
                </span>
              </div>
            </div>

            {/* Row 2: Compact Icon Status Tiles (Stance, Weapon, Stealth, Keycard) */}
            <div className="grid grid-cols-4 gap-1.5">
              <div
                title={stanceTitle}
                className={`h-8 border flex items-center justify-center ${
                  hud.isHidden
                    ? 'bg-[#0C4A6E] border-[#38BDF8]'
                    : hud.movementState === 'running'
                      ? 'bg-[#312E81] border-[#8B5CF6]'
                      : hud.movementState === 'crouching'
                        ? 'bg-[#0C4A6E]/80 border-[#38BDF8]'
                        : 'bg-[#172033] border-[#334155]'
                }`}
              >
                <StancePixelIcon state={hud.movementState} isHidden={hud.isHidden} className="w-5 h-5" />
              </div>

              <div
                title={weaponTitle}
                className={`h-8 border flex items-center justify-center gap-1 px-1 ${
                  hud.weaponState === 'unarmed'
                    ? 'bg-[#12261F] border-[#2C6B54] text-[#2DD4BF]'
                    : 'bg-[#450A0A] border-[#EF4444] text-[#FEE2E2]'
                }`}
              >
                {hud.weaponState === 'pistol' ? (
                  <>
                    <LoadoutPixelIcon id="pistol_9mm" className="w-5 h-5" />
                    <span className="text-[10px] font-mono font-bold tabular-nums">
                      {hud.pistolAmmoInMag}
                    </span>
                  </>
                ) : hud.weaponState === 'knife' ? (
                  <LoadoutPixelIcon id="combat_knife" className="w-5 h-5" />
                ) : (
                  <Hand className="w-4 h-4" />
                )}
              </div>

              <div
                title={
                  hud.isHidden
                    ? hud.hiddenCompromised
                      ? 'Cover Compromised'
                      : 'Hidden'
                    : hud.inSmoke
                      ? 'Concealed in Smoke'
                      : hud.inShadow
                        ? 'Concealed in Shadow'
                        : 'Exposed'
                }
                className={`h-8 border flex items-center justify-center ${
                  hud.hiddenCompromised
                    ? 'bg-[#7F1D1D] border-[#EF4444] text-[#FCA5A5] animate-pulse'
                    : stealthActive
                      ? 'bg-[#0C4A6E] border-[#38BDF8] text-[#7DD3FC]'
                      : 'bg-[#172033] border-[#334155] text-[#64748B]'
                }`}
              >
                <EyeOff className="w-4 h-4" />
              </div>

              <div
                title={hud.hasKeycard ? 'Door Security Keycard Acquired' : 'No Door Keycard'}
                className={`h-8 border flex items-center justify-center ${
                  hud.hasKeycard
                    ? 'bg-[#312E81] border-[#A78BFA] text-[#DDD6FE]'
                    : 'bg-[#172033] border-[#334155] text-[#64748B]'
                }`}
              >
                <KeyRound className="w-4 h-4" />
              </div>
            </div>

            {/* Row 3: Break the Safe 4-Vault-Key Rack */}
            <div
              className={`px-2 py-1.5 border flex items-center justify-between ${
                allKeysReady
                  ? 'bg-[#0D2B22] border-[#2DD4BF]'
                  : 'bg-[#0F172A] border-[#334155]'
              }`}
              title={`Target safe: ${keysFound}/${keysReq} vault keys found`}
            >
              <div className="flex items-center gap-1.5">
                {vaultKeys.map((vk) => (
                  <div
                    key={vk.id}
                    title={`${vk.name} - ${vk.collected ? 'Found' : 'Missing'}`}
                    className={`w-6 h-6 border flex items-center justify-center ${
                      vk.collected
                        ? 'bg-[#172033] border-[#A78BFA]'
                        : 'bg-[#0B1220] border-[#1E293B] opacity-70'
                    }`}
                  >
                    <VaultKeyPixelIcon
                      color={vk.color}
                      collected={vk.collected}
                      className="w-4 h-4"
                    />
                  </div>
                ))}
              </div>
              <span
                className={`text-[11px] font-mono font-bold tabular-nums ${
                  allKeysReady ? 'text-[#2DD4BF]' : 'text-[#A78BFA]'
                }`}
              >
                {keysFound}/{keysReq}
              </span>
            </div>

            {/* Row 4: Heat Meter */}
            <div
              className="flex items-center gap-1.5 pt-0.5"
              title={`Heat ${hud.notoriety}% (${hud.notorietyLabel})`}
            >
              <Flame
                className={`w-3.5 h-3.5 shrink-0 ${
                  hud.notoriety >= 50 ? 'text-[#EF4444]' : 'text-[#8B5CF6]'
                }`}
              />
              <div className="flex-1 h-2 bg-[#0B1220] border border-[#334155] overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    hud.notoriety >= 50 ? 'bg-[#EF4444]' : 'bg-[#8B5CF6]'
                  }`}
                  style={{ width: `${hud.notoriety}%` }}
                />
              </div>
              <span className="text-[10px] font-mono font-bold text-[#C4B5FD] tabular-nums w-7 text-right">
                {hud.notoriety}%
              </span>
              {hud.lethalAuthorized && (
                <span
                  className="px-1 py-0.5 bg-[#7F1D1D] border border-[#EF4444] text-[9px] font-mono font-bold text-[#FEE2E2] uppercase shrink-0"
                  title="Lethal force authorized after knife or gun attack"
                >
                  LETHAL
                </span>
              )}
              {hud.copsCanRun && (
                <Footprints
                  className="w-3.5 h-3.5 text-[#EF4444] animate-pulse shrink-0"
                  title="High Heat: Cops Sprinting"
                />
              )}
            </div>
          </div>

          <HudMissionsDrawer
            hud={hud}
            open={missionsOpen}
            onToggle={() => setMissionsOpen((prev) => !prev)}
          />
        </div>

        {/* Center Banner + Arrest Warning Bar */}
        <div className="flex-1 flex flex-col items-center gap-2">
          {hud.vaultRevealToast && (
            <div
              className="hud-plaque px-5 py-3 border-2 border-amber-300 bg-[#251707]/95 text-center shadow-2xl"
              data-testid="vault-reveal-toast"
              role="status"
            >
              <div className="flex items-center justify-center gap-2 font-[var(--font-display)] text-sm text-amber-300 uppercase">
                <KeyRound className="w-4 h-4" />
                Vault available
              </div>
              <div className="text-xs text-amber-100 mt-1">
                All keys found. The main vault is now revealed on the map.
              </div>
            </div>
          )}
          {hud.primaryTargetFloorCode && (
            <div className="hud-plaque px-4 py-2 text-center min-w-44">
              <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-teal-300">
                Primary target
              </div>
              <div className="text-sm font-bold uppercase text-[#FDE68A] mt-0.5">
                {hud.primaryTargetKind} / {hud.primaryTargetFloorCode}
              </div>
            </div>
          )}
          {hud.arrestProgress > 0.05 && (
            <div
              className="hud-plaque px-3.5 py-2 border-2 border-[#EF4444] bg-[#2A0909]/95 w-80 space-y-1"
              data-testid="arrest-progress-bar"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-bold text-[#FCA5A5] whitespace-nowrap">
                <span>BREAK CONTACT {Math.max(0.1, arrestDurationSec - hud.arrestProgress).toFixed(1)}s</span>
                <span className="text-[#C4B5FD]">
                  SPRINT [{hud.controlKeys?.run || 'SHIFT'}] / ATTACK [
                  {hud.controlKeys?.attack || 'F'}]
                </span>
              </div>
              <div className="h-2 bg-[#140505] border border-[#7F1D1D] overflow-hidden">
                <div
                  className="h-full bg-[#EF4444] transition-all duration-75"
                  style={{ width: `${Math.min(100, (hud.arrestProgress / arrestDurationSec) * 100)}%` }}
                />
              </div>
            </div>
          )}
          {hud.bannerText && (
            <div className="hud-plaque px-4 py-1.5 text-xs font-bold text-[#A78BFA] text-center max-w-md">
              {hud.bannerText}
            </div>
          )}
        </div>

        {/* Top-Right Floor Badge + Utility Icon Bar */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <div className="flex items-center gap-1.5">
            <div
              className="hud-plaque min-w-32 px-3 py-2 text-center"
              title={`${hud.floorCode} ${hud.floorName}`}
            >
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-teal-300">
                Floor {hud.floorIndex + 1}/{hud.floorCount}
              </div>
              <div className="font-[var(--font-display)] text-lg leading-none text-[#EDE9FE] mt-1">
                {hud.floorCode}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleOverviewMap}
              aria-label="Toggle Mission Map"
              className={`p-2 cursor-pointer ${hud.overviewMapOpen ? 'pixel-btn-gold' : 'pixel-btn-wood'}`}
              title={`Mission Map [${hud.controlKeys?.map || 'N'}]`}
            >
              <Map className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleDebug}
              aria-label="Toggle Debug Overlay"
              className={`p-2 cursor-pointer ${hud.debugEnabled ? 'pixel-btn-gold' : 'pixel-btn-wood'}`}
              title="Toggle Debug [Tab]"
            >
              <Bug className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
              className="pixel-btn-wood p-2 cursor-pointer"
              title={`Audio [${hud.controlKeys?.mute || 'M'}]`}
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              className="pixel-btn-wood p-2 cursor-pointer"
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause Game"
              className="pixel-btn-wood p-2 cursor-pointer"
              title={`Pause [${hud.controlKeys?.pause || 'ESC'}]`}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {hud.lastCheckpointAt && (
            <div className="hud-plaque px-2 py-1 flex items-center gap-1.5 text-[10px] font-mono text-[#94A3B8]">
              <Save className="w-3 h-3 text-[#2DD4BF]" />
              <span>
                {hud.lastCheckpointKind === 'manual' ? 'SAVED' : 'AUTOSAVED'}{' '}
                {new Date(hud.lastCheckpointAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          )}

          {hud.debugEnabled && (
            <div className="hud-plaque p-2 text-[10px] font-mono space-y-0.5 text-[#CBD5E1] w-52">
              <div className="text-[#A78BFA] font-bold">DEBUG [TAB]</div>
              <div>Seed {hud.debugInfo.seed} | {hud.debugInfo.archetype}</div>
              <div>Patrols {hud.debugInfo.enemiesActive} | Alarms {hud.debugInfo.alarmsDisabled ? 'CUT' : 'ON'}</div>
              <div>Blackout {hud.debugInfo.blackoutSec}s | {hud.inputScheme}</div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Context Prompt + Exfil Action + Compact Icon Toolbelt */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {hud.canExfilNow && (
          <button
            type="button"
            onClick={onTriggerExfil}
            data-testid="exfil-van-btn"
            className="pointer-events-auto pixel-btn-emerald px-4 py-2 text-xs font-bold cursor-pointer animate-pulse"
          >
            [{hud.controlKeys?.interact || 'E'}] BOARD GETAWAY VAN
          </button>
        )}
        {hud.contextPrompt && !hud.canExfilNow && (
          <div className="hud-plaque relative z-30 px-4 py-2 text-sm font-bold text-[#2DD4BF] shadow-2xl">
            {hud.contextPrompt}
          </div>
        )}
        <HudBelt
          hud={hud}
          onSelectSlot={onSelectSlot}
          onToggleHolster={onToggleHolster}
          onReload={onReload}
          onSlowTime={onSlowTime}
        />
      </div>
    </div>
  );
}

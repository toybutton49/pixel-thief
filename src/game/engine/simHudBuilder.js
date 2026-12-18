import {
  DISTRICT_METADATA,
  GADGETS,
  WEAPONS,
  XBOX_BUTTON_LABELS,
  isWeaponItem,
} from '../data/gameData.js';
import { GAME_CONFIG } from '../data/gameConfig.js';
import { REQUIRED_VAULT_KEYS, VAULT_KEYS } from '../data/vaultKeys.js';
import {
  applyDefeatMadmanPenalty,
  averageMadmanScore,
  calculateExtractionPayout,
  calculateMissionMadmanScore,
  evaluateMadmanProfile,
  evaluateNotorietyTier,
} from '../mechanics/rules.js';
import { isPlayerAtExtractionVan } from './missionCinematics.js';
import { buildContextPrompt } from './simInteract.js';
import { evaluateMissionObjectives } from './missionObjectives.js';
import { PRIMARY_ACTION_KEY } from '../data/controlDefaults.js';

function displayKey(code, fallback) {
  const value = code || fallback;
  if (value === 'Space') return 'SPACE';
  if (value.startsWith('Key')) return value.slice(3);
  if (value.startsWith('Digit')) return value.slice(5);
  return value;
}

function displayControl(engine, action, keyboardFallback) {
  if (engine.inputScheme === 'gamepad') {
    const button = engine.settings.gamepadBindings?.[action];
    return button !== undefined ? XBOX_BUTTON_LABELS[button] : '';
  }
  return displayKey(
    action === 'interact'
      ? PRIMARY_ACTION_KEY
      : engine.settings.keyBindings?.[action],
    keyboardFallback
  );
}

/**
 * Builds clean HUD snapshots and post-mission HeistSummary records.
 */

export function buildHudSnapshot(engine) {
  const map = engine.map;
  const floor = engine.getCurrentFloor();
  const p = engine.player;
  const notInfo = evaluateNotorietyTier(engine.notoriety);
  const liveScore = calculateMissionMadmanScore(engine.telemetry);
  const liveMadman = evaluateMadmanProfile(liveScore);

  const beltSlots = engine.equippedLoadout.map((itemId, idx) => {
    const isWep = isWeaponItem(itemId);
    if (isWep) {
      const w = WEAPONS[itemId];
      const drawn =
        (itemId === 'combat_knife' && p.weaponState === 'knife') ||
        (itemId === 'pistol_9mm' && p.weaponState === 'pistol');
      return {
        slotIndex: idx,
        itemId,
        shortName: w ? w.shortName : itemId,
        isWeapon: true,
        isSelected: idx === engine.selectedSlotIndex,
        isDrawn: drawn,
        count: itemId === 'pistol_9mm' ? p.pistolAmmoInMag : null,
        reserve: itemId === 'pistol_9mm' ? p.pistolAmmoReserve : null,
        accentColor: w ? w.accentColor : '#F59E0B',
      };
    }
    const g = GADGETS[itemId];
    return {
      slotIndex: idx,
      itemId,
      shortName: g ? g.shortName : itemId,
      isWeapon: false,
      isSelected: idx === engine.selectedSlotIndex,
      isDrawn: false,
      count: engine.gadgetCounts[itemId] ?? 0,
      reserve: null,
      accentColor: g ? g.accentColor : '#38BDF8',
    };
  });

  const collectedIds = p.collectedVaultKeys || [];
  const vaultKeys = VAULT_KEYS.map((k) => ({
    id: k.id,
    name: k.name,
    shortName: k.shortName,
    color: k.color,
    collected: collectedIds.includes(k.id),
  }));
  const vaultKeysCollected = vaultKeys.filter((k) => k.collected).length;

  const objectives = map ? evaluateMissionObjectives(engine) : [];
  const primaryTargetFloor = engine.isPrimaryVaultRevealed?.()
    ? map?.floors.find((candidate) =>
        candidate.interactables.some((item) => item.isPrimary)
      )
    : null;

  return {
    mode: engine.mode,
    hp: Math.max(0, Math.round(p.hp)),
    maxHp: Math.round(p.maxHp),
    stamina: Math.round(p.stamina),
    maxStamina: Math.round(p.maxStamina),
    sprintExhausted: Boolean(p.sprintExhausted),
    movementState: p.movementState,
    weaponState: p.weaponState,
    hasPistolEquipped: engine.equippedLoadout.includes('pistol_9mm'),
    hasKnifeEquipped: engine.equippedLoadout.includes('combat_knife'),
    pistolAmmoInMag: p.pistolAmmoInMag,
    pistolAmmoReserve: p.pistolAmmoReserve,
    isReloading: p.reloadTimer > 0,
    isSuppressorAttached: engine.isSuppressorAttached(),
    inShadow: p.inShadow,
    inSmoke: p.inSmoke,
    isHidden: p.isHiddenInCabinet,
    hiddenCompromised: p.hiddenCompromised,
    hasKeycard: p.hasKeycard,
    vaultKeys,
    vaultKeysCollected,
    vaultKeysRequired: REQUIRED_VAULT_KEYS,
    slowTimeUnlocked: engine.skillMods.slowTimeUnlocked,
    slowTimeRemaining: p.slowTimeRemaining,
    slowTimeCooldown: p.slowTimeCooldown,
    notoriety: Math.round(engine.notoriety),
    notorietyTier: notInfo.tier,
    notorietyLabel: notInfo.label,
    copsCanRun: notInfo.copsCanRun,
    arrestProgress: p.arrestProgress || 0,
    arrestDurationSec: GAME_CONFIG.combat.arrestDurationSec,
    beingArrestedBy: p.beingArrestedBy || null,
    lethalAuthorized: Boolean(engine.lethalAuthorized),
    missionMadmanScore: liveScore,
    missionMadmanTier: liveMadman.tier,
    missionMadmanLabel: liveMadman.label,
    overallMadmanScore: engine.prevOverallMadmanScore,
    carriedLoot: engine.carriedLoot,
    looseCashPicked: engine.looseCashPicked,
    floorCode: floor ? floor.code : '1F',
    floorName: floor ? floor.name : '',
    floorIndex: engine.floorIndex,
    floorCount: map ? map.floors.length : 0,
    primaryTargetFloorCode: primaryTargetFloor ? primaryTargetFloor.code : '',
    primaryTargetKind: map?.primaryKind ? map.primaryKind.replaceAll('_', ' ') : '',
    vaultRevealToast: engine.vaultRevealNoticeTimer > 0,
    archetypeLabel: map ? map.archetypeLabel : '',
    difficultyTierLabel: map ? map.difficultyTierLabel || 'Street Job' : '',
    difficultyShortLabel: map ? map.difficultyShortLabel || 'T1' : '',
    difficultyRank: map ? map.difficultyRank || 1 : 1,
    atmosphereLabel: map ? map.atmosphereLabel || '' : '',
    twistLabel: map ? map.twistLabel || '' : '',
    objectiveModeLabel: map ? map.objectiveModeLabel : '',
    operationProfileLabel: map?.operationProfileLabel || '',
    operationProfileSummary: map?.operationProfileSummary || '',
    districtName: map ? DISTRICT_METADATA[map.district].name : '',
    bannerText: engine.bannerTimer > 0 ? engine.bannerText : null,
    contextPrompt: engine.mode === 'playing' && !engine.activeTiming ? buildContextPrompt(engine) : null,
    activeTiming: engine.activeTiming ? { ...engine.activeTiming } : null,
    beltSlots,
    lastCheckpointAt: engine.lastCheckpointAt,
    lastCheckpointKind: engine.lastCheckpointKind,
    lastCheckpointPersistent: engine.lastCheckpointPersistent,
    lastCheckpointMessage: engine.lastCheckpointMessage,
    objectives,
    muted: engine.isMuted(),
    debugEnabled: engine.debugFlags.enabled,
    overviewMapOpen: engine.overviewMapOpen,
    controlKeys: {
      interact: displayControl(engine, 'interact', 'KeyE'),
      cancelTiming:
        engine.inputScheme === 'gamepad'
          ? displayControl(engine, 'crouch', 'KeyC')
          : displayControl(engine, 'pause', 'Escape'),
      run: displayControl(engine, 'run', 'ShiftLeft'),
      attack: displayControl(engine, 'attack', 'KeyF'),
      gadget: displayControl(engine, 'gadget', 'KeyQ'),
      holster: displayControl(engine, 'holster', 'KeyH'),
      reload: displayControl(engine, 'reload', 'KeyR'),
      slowTime: displayControl(engine, 'slowTime', 'KeyT'),
      map: displayControl(engine, 'map', 'KeyN'),
      objectives: displayControl(engine, 'objectives', 'KeyJ'),
      mute: displayControl(engine, 'mute', 'KeyM'),
      pause: displayControl(engine, 'pause', 'Escape'),
    },
    controlCodes: {
      objectives: engine.settings.keyBindings?.objectives || 'KeyJ',
    },
    debugInfo: {
      seed: map ? map.seed : 0,
      archetype: map ? map.archetypeLabel : '',
      atmosphere: map ? map.atmosphereLabel || '' : '',
      enemiesActive: floor ? floor.enemies.filter((e) => !e.isDown).length : 0,
      alarmsDisabled: floor ? floor.alarmsDisabled : false,
      blackoutSec: floor ? Math.round(floor.blackoutTimer) : 0,
    },
    inputScheme: engine.inputScheme,
    cinematicPhase: engine.cinematic ? engine.cinematic.phase : 'none',
    canExfilNow:
      engine.mode === 'playing' &&
      engine.isPrimaryComplete() &&
      isPlayerAtExtractionVan(engine),
  };
}

export function buildMissionSummary(engine, outcome) {
  const map = engine.map;
  const primaryComplete = engine.isPrimaryComplete();
  const sideComplete = engine.isSideComplete();
  const missionMadmanScore = calculateMissionMadmanScore(engine.telemetry);
  const reportMadmanScore =
    outcome === 'defeat'
      ? Math.min(
          GAME_CONFIG.madman.defeatScoreCap,
          Math.max(0, missionMadmanScore - GAME_CONFIG.madman.defeatScorePenalty)
        )
      : missionMadmanScore;
  const newOverallMadmanScore =
    outcome === 'defeat'
      ? applyDefeatMadmanPenalty(engine.prevOverallMadmanScore, missionMadmanScore)
      : averageMadmanScore(
          engine.prevOverallMadmanScore,
          engine.prevMadmanHistoryCount,
          missionMadmanScore
        );
  const newProfile = evaluateMadmanProfile(newOverallMadmanScore);

  const payout = calculateExtractionPayout({
    outcome,
    primaryComplete,
    sideComplete,
    primaryPayout: map.primaryPayout,
    sideBonusPayout: map.sideBonusPayout,
    carriedLoot: engine.carriedLoot,
    looseCashPicked: engine.looseCashPicked,
    safesCracked: engine.telemetry.safesCracked,
    securityDevicesDisabled: engine.telemetry.securityDevicesDisabled,
    missionMadmanScore: reportMadmanScore,
    madmanFenceMult: engine.madmanMods.fencePayoutMult,
    mods: engine.skillMods,
    isRepeatSeed: engine.isRepeatSeed,
  });

  const gadgetsRemaining = { ...engine.gadgetCounts };
  const ammoRemaining = engine.player.pistolAmmoInMag + engine.player.pistolAmmoReserve;
  const objectiveResults = evaluateMissionObjectives(engine, outcome);

  return {
    outcome,
    defeatReason: engine.defeatReason || null,
    arrestedBy: engine.arrestedBy || null,
    missionId: map.missionId,
    seed: map.seed,
    district: map.district,
    districtName: DISTRICT_METADATA[map.district].name,
    difficultyTierLabel: map.difficultyTierLabel || 'Street Job',
    difficultyShortLabel: map.difficultyShortLabel || 'T1',
    archetypeLabel: map.archetypeLabel,
    objectiveModeLabel: map.objectiveModeLabel,
    targetName: map.targetName,
    primaryComplete,
    sideComplete,
    carriedLoot: outcome === 'defeat' ? 0 : engine.carriedLoot,
    looseCashPicked: outcome === 'defeat' ? 0 : engine.looseCashPicked,
    grossCash: payout.grossCash,
    netCash: payout.netCash,
    xpEarned: payout.xpEarned,
    isRepeatSeed: engine.isRepeatSeed,
    missionMadmanScore: reportMadmanScore,
    previousOverallMadmanScore: engine.prevOverallMadmanScore,
    newOverallMadmanScore,
    newMadmanTier: newProfile.tier,
    newMadmanLabel: newProfile.label,
    newMadmanSummary: newProfile.summary,
    telemetry: { ...engine.telemetry },
    elapsedSec: Math.round(engine.elapsedTime),
    gadgetsRemaining,
    ammoRemaining,
    objectiveResults,
  };
}

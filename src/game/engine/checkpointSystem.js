import { GAME_CONFIG } from '../data/gameConfig.js';
import { REQUIRED_VAULT_KEYS } from '../data/vaultKeys.js';
import {
  evaluateMadmanProfile,
  evaluateSkillModifiers,
} from '../mechanics/rules.js';
import { createEmptyTelemetry } from './simHelpers.js';
import { applyArchitecturalMaterials } from '../world/materialPlacer.js';

export function createMissionSnapshot(engine, kind = 'auto') {
  if (!engine.map || !engine.currentEmail || !engine.player) return null;
  const map = JSON.parse(JSON.stringify(engine.map));
  for (const floor of map.floors) {
    delete floor.exploredTiles;
  }
  return {
    format: GAME_CONFIG.saveFormatVersion,
    savedAt: new Date().toISOString(),
    saveKind: kind,
    email: JSON.parse(JSON.stringify(engine.currentEmail)),
    map,
    floorIndex: engine.floorIndex,
    elapsedTime: engine.elapsedTime,
    player: JSON.parse(JSON.stringify(engine.player)),
    equippedLoadout: [...engine.equippedLoadout],
    selectedSlotIndex: engine.selectedSlotIndex,
    gadgetCounts: { ...engine.gadgetCounts },
    suppressorEquipped: engine.suppressorEquipped,
    notoriety: engine.notoriety,
    carriedLoot: engine.carriedLoot,
    looseCashPicked: engine.looseCashPicked,
    telemetry: { ...engine.telemetry },
    intelOwned: [...engine.intelOwned],
    lethalAuthorized: engine.lethalAuthorized,
    seenAlertIds: [...engine.seenAlertIds],
    decoys: JSON.parse(JSON.stringify(engine.decoys)),
    smokes: JSON.parse(JSON.stringify(engine.smokes)),
  };
}

export function restoreMissionSnapshot(engine, checkpoint, progression) {
  if (!checkpoint?.map || !checkpoint?.email || !checkpoint?.player) return false;
  engine.currentEmail = { ...checkpoint.email };
  engine.map = JSON.parse(JSON.stringify(checkpoint.map));
  for (const floor of engine.map.floors) {
    delete floor.exploredTiles;
    if (!floor.materialRegions) {
      applyArchitecturalMaterials(floor, engine.currentEmail.district);
    }
  }
  engine.floorIndex = Math.max(
    0,
    Math.min(checkpoint.floorIndex || 0, engine.map.floors.length - 1)
  );
  engine.player = { ...checkpoint.player };
  engine.player.sprintExhausted = Boolean(checkpoint.player.sprintExhausted);
  engine.player.vaultRevealed =
    (engine.player.collectedVaultKeys || []).length >= REQUIRED_VAULT_KEYS;
  if (engine.player.vaultRevealed) {
    for (const floor of engine.map.floors) {
      for (const item of floor.interactables || []) {
        if (item.isPrimary) item.vaultRevealed = true;
      }
    }
  }
  engine.skillMods = evaluateSkillModifiers(progression.unlockedSkills || []);
  engine.prevOverallMadmanScore =
    progression.overallMadmanScore ?? GAME_CONFIG.economy.startingMadmanScore;
  engine.prevMadmanHistoryCount = progression.madmanHistoryCount ?? 0;
  engine.isRepeatSeed = Boolean(
    progression.goals?.completedMissionSeeds?.includes(checkpoint.email.seed)
  );
  engine.madmanMods = evaluateMadmanProfile(engine.prevOverallMadmanScore);
  engine.equippedLoadout = [...(checkpoint.equippedLoadout || [])];
  engine.selectedSlotIndex = checkpoint.selectedSlotIndex || 0;
  engine.gadgetCounts = { ...(checkpoint.gadgetCounts || {}) };
  engine.suppressorEquipped = Boolean(checkpoint.suppressorEquipped);
  engine.notoriety = checkpoint.notoriety || 0;
  engine.carriedLoot = checkpoint.carriedLoot || 0;
  engine.looseCashPicked = checkpoint.looseCashPicked || 0;
  engine.elapsedTime = checkpoint.elapsedTime || 0;
  engine.telemetry = { ...createEmptyTelemetry(), ...(checkpoint.telemetry || {}) };
  engine.intelOwned = new Set(checkpoint.intelOwned || []);
  engine.seenAlertIds = new Set(checkpoint.seenAlertIds || []);
  engine.decoys = JSON.parse(JSON.stringify(checkpoint.decoys || []));
  engine.smokes = JSON.parse(JSON.stringify(checkpoint.smokes || []));
  engine.projectiles = [];
  engine.ripples = [];
  engine.particles = [];
  engine.floatTexts = [];
  engine.activeTiming = null;
  engine.activeTimingTarget = null;
  engine.lethalAuthorized = Boolean(checkpoint.lethalAuthorized);
  engine.defeatReason = null;
  engine.cinematic = null;
  engine.mode = 'playing';
  engine.overviewMapOpen = false;
  engine.checkpointTimer = 30;
  engine.lastCheckpointAt = checkpoint.savedAt || null;
  engine.lastCheckpointKind = checkpoint.saveKind || 'auto';
  engine.lastCheckpointPersistent = checkpoint.persisted !== false;
  engine.lastCheckpointMessage = checkpoint.persistenceMessage || '';
  engine.vaultRevealNoticeTimer = 0;
  engine.camX = engine.player.x;
  engine.camY = engine.player.y;
  engine.renderer.invalidateCache();
  engine.setBanner('Heist checkpoint restored.', 2.4);
  engine.pushHud();
  return true;
}

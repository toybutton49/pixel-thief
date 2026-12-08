import { GAME_CONFIG } from '../data/gameConfig.js';
import {
  ATMOSPHERE_MOODS,
  BUILDING_ARCHETYPES,
  DISTRICT_METADATA,
  LOCATION_TWISTS,
  OBJECTIVE_MODES,
  TILE_SIZE,
  resolveDifficultyTier,
} from '../data/gameData.js';
import { VAULT_KEYS } from '../data/vaultKeys.js';
import { createMissionObjectivePlan } from '../engine/missionObjectives.js';
import {
  createEmptyFloor,
  createRng,
  isInteriorFloorTile,
  tileCenter,
} from './floorBuilder.js';
import { applyProceduralMutations } from './locationMutator.js';
import { populateFloorEntities } from './mapDecor.js';
import { applyArchitecturalMaterials } from './materialPlacer.js';
import {
  applyIrregularFootprint,
  selectFootprintProfile,
} from './irregularFootprint.js';
import { validateMissionMap } from './mapValidator.js';
import { buildArchetypeFloorLayout } from './roomTemplates.js';
import { placeEnclosedStairwell } from './stairPlacer.js';

/**
 * Procedural Mission Map Generator Backbone.
 * Combines Robintown neighborhood + Building Archetype + Location Mutators + Atmosphere + Validation Loop.
 */

function coordKey(tx, ty) {
  return `${tx},${ty}`;
}

function findInteriorSpot(floor, anchor, reserved) {
  const maxRadius = Math.max(floor.width, floor.height);
  for (let r = 0; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = anchor.tx + dx;
        const ty = anchor.ty + dy;
        if (isInteriorFloorTile(floor.tiles[ty]?.[tx]) && !reserved.has(coordKey(tx, ty))) {
          return { tx, ty };
        }
      }
    }
  }
  throw new MissionGenerationError(
    `No unoccupied interior tile found near (${anchor.tx},${anchor.ty}).`
  );
}

class MissionGenerationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'MissionGenerationError';
  }
}

function resolveArchetypeId(email, attempt) {
  if (email.archetypeId) {
    return email.archetypeId;
  }
  const idx = Math.abs(email.seed + attempt) % BUILDING_ARCHETYPES.length;
  return BUILDING_ARCHETYPES[idx].id;
}

function resolveObjectiveMode(email) {
  if (email.objectiveModeId) {
    const found = OBJECTIVE_MODES.find((m) => m.id === email.objectiveModeId);
    if (found) return found;
  }
  return OBJECTIVE_MODES[Math.abs(email.seed) % OBJECTIVE_MODES.length];
}

function buildExtractionZone(height) {
  const zone = [];
  const top = height - 3;
  for (let ty = top; ty <= height - 2; ty++) {
    for (let tx = 2; tx <= 5; tx++) zone.push({ tx, ty });
  }
  return zone;
}

function buildSingleAttempt(email, intel, attempt) {
  const width = GAME_CONFIG.map.width;
  const height = GAME_CONFIG.map.height;
  const seed = email.seed + attempt * 137;
  const rng = createRng(seed);
  const meta = DISTRICT_METADATA[email.district] || DISTRICT_METADATA.suburbs;
  const tier = resolveDifficultyTier(email.difficultyTierId, email.district, email.securityLevel);
  const archetypeId = resolveArchetypeId(email, attempt);
  const archetypeMeta =
    BUILDING_ARCHETYPES.find((a) => a.id === archetypeId) || BUILDING_ARCHETYPES[0];
  const objectiveMode = resolveObjectiveMode(email);
  const atmosphere =
    ATMOSPHERE_MOODS.find((m) => m.id === email.atmosphereId) ||
    ATMOSPHERE_MOODS[Math.abs(seed * 5) % ATMOSPHERE_MOODS.length];
  const twist =
    LOCATION_TWISTS.find((t) => t.id === email.twistId) ||
    LOCATION_TWISTS[Math.abs(seed * 7) % LOCATION_TWISTS.length];
  const shouldMirror = rng() > 0.5;

  const upperCode = email.district === 'suburbs' ? '2F' : 'B1';
  const entryDirection = upperCode === 'B1' ? 'down' : 'up';
  const returnDirection = entryDirection === 'up' ? 'down' : 'up';
  const f1Name = `${meta.name} - 1F ${archetypeMeta.label}`;
  const f2Name = `${meta.name} - ${upperCode} Vault Wing`;

  const f1 = createEmptyFloor(0, '1F', f1Name, width, height);
  const f2 = createEmptyFloor(1, upperCode, f2Name, width, height);

  const rawLayout1 = buildArchetypeFloorLayout(archetypeId, f1.tiles, true, email.district, rng, {
    lockedDoorsRatio: tier.lockedDoorsRatio,
  });
  const rawLayout2 = buildArchetypeFloorLayout(archetypeId, f2.tiles, false, email.district, rng, {
    lockedDoorsRatio: tier.lockedDoorsRatio,
    footprint: rawLayout1.footprint || null,
  });
  const layout1 = applyProceduralMutations({
    tiles: f1.tiles,
    rawLayout: rawLayout1,
    shouldMirror,
    district: email.district,
    twistId: twist.id,
    rng,
  });
  const layout2 = applyProceduralMutations({
    tiles: f2.tiles,
    rawLayout: rawLayout2,
    shouldMirror,
    district: email.district,
    twistId: twist.id,
    rng,
  });
  const footprintProfile = selectFootprintProfile(email.seed + attempt);
  applyIrregularFootprint(f1, footprintProfile, rng);
  applyIrregularFootprint(f2, footprintProfile, rng);
  const extractionZone = buildExtractionZone(height);
  for (const tile of extractionZone) {
    f1.tiles[tile.ty][tile.tx] = 'extraction';
  }

  for (const floor of [f1, f2]) {
    for (const row of floor.tiles) {
      for (let tx = 0; tx < row.length; tx++) {
        if (row[tx] === 'door_open') row[tx] = 'door_closed';
      }
    }
  }

  // Place linked sealed 1-door stairwells (Main + Service) where every stair door leads directly to stairs only
  const reserved1 = new Set();
  const reserved2 = new Set();
  const main1 = placeEnclosedStairwell(f1, layout1.stairMain, `stairs_${entryDirection}`, reserved1);
  const svc1 = placeEnclosedStairwell(f1, layout1.stairService, `stairs_${entryDirection}`, reserved1);
  const main2 = placeEnclosedStairwell(f2, layout2.stairMain, `stairs_${returnDirection}`, reserved2);
  const svc2 = placeEnclosedStairwell(f2, layout2.stairService, `stairs_${returnDirection}`, reserved2);

  f1.stairs.push(
    {
      id: 'stair_main_1f',
      tx: main1.tx,
      ty: main1.ty,
      doorTx: main1.doorTx,
      doorTy: main1.doorTy,
      landingTx: main1.landingTx,
      landingTy: main1.landingTy,
      targetFloor: 1,
      targetTx: main2.tx,
      targetTy: main2.ty,
      targetDoorTx: main2.doorTx,
      targetDoorTy: main2.doorTy,
      targetLandingTx: main2.landingTx,
      targetLandingTy: main2.landingTy,
      direction: entryDirection,
      label: `Main Stairs to ${upperCode}`,
    },
    {
      id: 'stair_svc_1f',
      tx: svc1.tx,
      ty: svc1.ty,
      doorTx: svc1.doorTx,
      doorTy: svc1.doorTy,
      landingTx: svc1.landingTx,
      landingTy: svc1.landingTy,
      targetFloor: 1,
      targetTx: svc2.tx,
      targetTy: svc2.ty,
      targetDoorTx: svc2.doorTx,
      targetDoorTy: svc2.doorTy,
      targetLandingTx: svc2.landingTx,
      targetLandingTy: svc2.landingTy,
      direction: entryDirection,
      label: `Service Stairs to ${upperCode}`,
    }
  );
  f2.stairs.push(
    {
      id: 'stair_main_2f',
      tx: main2.tx,
      ty: main2.ty,
      doorTx: main2.doorTx,
      doorTy: main2.doorTy,
      landingTx: main2.landingTx,
      landingTy: main2.landingTy,
      targetFloor: 0,
      targetTx: main1.tx,
      targetTy: main1.ty,
      targetDoorTx: main1.doorTx,
      targetDoorTy: main1.doorTy,
      targetLandingTx: main1.landingTx,
      targetLandingTy: main1.landingTy,
      direction: returnDirection,
      label: 'Main Stairs to 1F',
    },
    {
      id: 'stair_svc_2f',
      tx: svc2.tx,
      ty: svc2.ty,
      doorTx: svc2.doorTx,
      doorTy: svc2.doorTy,
      landingTx: svc2.landingTx,
      landingTy: svc2.landingTy,
      targetFloor: 0,
      targetTx: svc1.tx,
      targetTy: svc1.ty,
      targetDoorTx: svc1.doorTx,
      targetDoorTy: svc1.doorTy,
      targetLandingTx: svc1.landingTx,
      targetLandingTy: svc1.landingTy,
      direction: returnDirection,
      label: 'Service Stairs to 1F',
    }
  );

  // Place Primary Objective on 2F/B1 strictly inside interior footprint
  const primaryPos = findInteriorSpot(f2, layout2.primaryAnchor, reserved2);
  reserved2.add(coordKey(primaryPos.tx, primaryPos.ty));
  const primaryKind = email.primaryKind || objectiveMode.primaryKind || 'safe';
  const primaryNeedsLockpick = primaryKind === 'safe' || primaryKind === 'painting_safe';

  f2.interactables.push({
    id: 'primary_target',
    kind: primaryKind,
    tx: primaryPos.tx,
    ty: primaryPos.ty,
    label: email.targetName,
    value: email.primaryPayout,
    difficulty: tier.lockDifficulty,
    pinsRequired: 3 + tier.pinsBonus,
    completed: false,
    requiresTool: primaryNeedsLockpick ? 'lockpick' : null,
    isPrimary: true,
    vaultRevealed: false,
    isSideObjective: false,
  });

  // Place Side Objective on 2F/B1 strictly inside interior footprint
  const sidePos = findInteriorSpot(f2, layout2.sideAnchor, reserved2);
  reserved2.add(coordKey(sidePos.tx, sidePos.ty));
  const sideKind = primaryKind === 'painting_safe' ? 'loot_case' : 'painting_safe';
  f2.interactables.push({
    id: 'side_objective',
    kind: sideKind,
    tx: sidePos.tx,
    ty: sidePos.ty,
    label: email.sideObjectiveName,
    value: email.sideBonusPayout,
    difficulty: Math.max(1, tier.lockDifficulty - 1),
    pinsRequired: 2 + Math.floor(tier.pinsBonus / 2),
    completed: false,
    requiresTool: sideKind === 'painting_safe' ? 'lockpick' : null,
    isPrimary: false,
    isSideObjective: true,
  });

  // Bonus Side Safes & Documents across 1F & 2F
  const bonus1 = findInteriorSpot(f1, layout1.bonusSafes[0], reserved1);
  reserved1.add(coordKey(bonus1.tx, bonus1.ty));
  f1.interactables.push({
    id: 'f1_bonus_doc',
    kind: 'document_stash',
    tx: bonus1.tx,
    ty: bonus1.ty,
    label: 'Office Ledger Files',
    value: Math.round(email.sideBonusPayout * 0.55),
    difficulty: Math.max(1, tier.lockDifficulty - 1),
    pinsRequired: 2,
    completed: false,
    requiresTool: null,
    isPrimary: false,
    isSideObjective: false,
  });

  const bonus2 = findInteriorSpot(f2, layout2.bonusSafes[0], reserved2);
  reserved2.add(coordKey(bonus2.tx, bonus2.ty));
  f2.interactables.push({
    id: 'f2_bonus_safe',
    kind: 'safe',
    tx: bonus2.tx,
    ty: bonus2.ty,
    label: 'Aux Wall Safe',
    value: Math.round(email.sideBonusPayout * 0.72),
    difficulty: tier.lockDifficulty,
    pinsRequired: 2 + tier.pinsBonus,
    completed: false,
    requiresTool: 'lockpick',
    isPrimary: false,
    isSideObjective: false,
  });

  // Populate props, hiding spots, loose cash, keycards, panels, hazards, and enemies
  const venueEmail = { ...email, venueKind: archetypeMeta.venueKind || email.venueKind || 'mansion' };
  populateFloorEntities({ floor: f1, layout: layout1, email: venueEmail, tier, isGround: true, rng, reserved: reserved1 });
  populateFloorEntities({ floor: f2, layout: layout2, email: venueEmail, tier, isGround: false, rng, reserved: reserved2 });

  // Break the Safe: scatter all 4 Vault Keys purely randomly across BOTH floors (never fixed 2/2)
  const floorsList = [f1, f2];
  const reservedList = [reserved1, reserved2];
  const buildingPool = [];
  for (let fi = 0; fi < floorsList.length; fi++) {
    const fl = floorsList[fi];
    const res = reservedList[fi];
    for (let y = 3; y < fl.height - 4; y++) {
      for (let x = 3; x < fl.width - 3; x++) {
        if (isInteriorFloorTile(fl.tiles[y]?.[x]) && !res.has(coordKey(x, y))) {
          buildingPool.push({ floorIndex: fi, tx: x, ty: y });
        }
      }
    }
  }
  const placedKeys = [];
  for (const spec of VAULT_KEYS) {
    let picked = null;
    for (let tries = 0; tries < 40 && buildingPool.length > 0; tries++) {
      const idx = Math.floor(rng() * buildingPool.length);
      const cand = buildingPool[idx];
      const tooClose = placedKeys.some(
        (pk) => pk.floorIndex === cand.floorIndex && Math.hypot(pk.tx - cand.tx, pk.ty - cand.ty) < 6
      );
      if (!tooClose || tries >= 25) {
        picked = buildingPool.splice(idx, 1)[0];
        break;
      }
    }
    if (picked) {
      placedKeys.push(picked);
      const fl = floorsList[picked.floorIndex];
      reservedList[picked.floorIndex].add(coordKey(picked.tx, picked.ty));
      const pos = tileCenter(picked.tx, picked.ty);
      fl.vaultKeyPickups.push({
        id: `f${picked.floorIndex + 1}_${spec.id}`,
        keyId: spec.id,
        name: spec.name,
        shortName: spec.shortName,
        color: spec.color,
        tx: picked.tx,
        ty: picked.ty,
        x: pos.x,
        y: pos.y,
        collected: false,
      });
    }
  }

  applyArchitecturalMaterials(f1, email.district);
  applyArchitecturalMaterials(f2, email.district);

  const mission = {
    missionId: email.missionId,
    district: email.district,
    difficultyTierId: tier.id,
    difficultyTierLabel: tier.label,
    difficultyShortLabel: tier.shortLabel,
    difficultyRank: tier.rank,
    startingHeatBonus: tier.startingHeatBonus,
    archetypeId,
    archetypeLabel: archetypeMeta.label,
    venueKind: archetypeMeta.venueKind || email.venueKind || 'mansion',
    atmosphereId: atmosphere.id,
    atmosphereLabel: atmosphere.label,
    twistId: twist.id,
    twistLabel: twist.label,
    mirrored: shouldMirror,
    roomCount: rawLayout1.roomCount || null,
    footprintProfile,
    enclosedVerified: true,
    objectiveModeId: objectiveMode.id,
    objectiveModeLabel: objectiveMode.label,
    primaryKind,
    seed: email.seed,
    securityLevel: tier.rank,
    tileSize: TILE_SIZE,
    spawn: { tx: 7, ty: height - 3 },
    extractionZone,
    intel: {
      blueprints: Boolean(intel && intel.blueprints),
      patrols: Boolean(intel && intel.patrols),
      security_codes: Boolean(intel && intel.security_codes),
    },
    floors: [f1, f2],
    targetName: email.targetName,
    sideObjectiveName: email.sideObjectiveName,
    primaryPayout: email.primaryPayout,
    sideBonusPayout: email.sideBonusPayout,
  };
  mission.objectivePlan = createMissionObjectivePlan(mission);
  return mission;
}

export function generateMissionMap(email, intel = {}) {
  let lastMap = null;
  let lastError = null;
  for (let attempt = 0; attempt < GAME_CONFIG.map.maxGenerationAttempts; attempt++) {
    let candidate;
    try {
      candidate = buildSingleAttempt(email, intel, attempt);
    } catch (error) {
      if (!(error instanceof MissionGenerationError)) throw error;
      lastError = error;
      continue;
    }
    const check = validateMissionMap(candidate);
    if (check.valid) {
      return candidate;
    }
    lastMap = candidate;
  }
  if (lastError && !lastMap) throw lastError;
  if (!lastMap) {
    throw new MissionGenerationError('No mission layout could be generated.');
  }
  const violations = validateMissionMap(lastMap).violations;
  throw new MissionGenerationError(
    `No valid mission layout was generated: ${violations.join(' | ')}`
  );
}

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
import {
  resolveKeyFloorSplit,
  resolveMissionProfile,
} from '../data/missionProfiles.js';
import { VAULT_KEYS } from '../data/vaultKeys.js';
import { createMissionObjectivePlan } from '../engine/missionObjectives.js';
import {
  createEmptyFloor,
  createRng,
  isInteriorFloorTile,
  tileCenter,
} from './floorBuilder.js';
import {
  applyIrregularFootprint,
  selectFootprintProfile,
} from './irregularFootprint.js';
import { applyProceduralMutations } from './locationMutator.js';
import { populateFloorEntities } from './mapDecor.js';
import { applyArchitecturalMaterials } from './materialPlacer.js';
import {
  floorCodeForDistrict,
  floorRoleLabel,
  linkMissionFloors,
  resolveMissionFloorCount,
} from './missionFloorGraph.js';
import { buildArchetypeFloorLayout } from './roomTemplates.js';

function coordKey(tx, ty) {
  return `${tx},${ty}`;
}

function floorName(meta, code, role, floorIndex, archetypeLabel) {
  if (floorIndex === 0) return `${meta.name} - ${code} ${archetypeLabel}`;
  return `${meta.name} - ${code} ${role}`;
}

function findInteriorSpot(floor, anchor, reserved) {
  const maxRadius = Math.max(floor.width, floor.height);
  for (let radius = 0; radius <= maxRadius; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const tx = anchor.tx + dx;
        const ty = anchor.ty + dy;
        if (
          isInteriorFloorTile(floor.tiles[ty]?.[tx]) &&
          !reserved.has(coordKey(tx, ty))
        ) {
          return { tx, ty };
        }
      }
    }
  }
  throw new MissionGenerationError(
    `No free interior placement near (${anchor.tx},${anchor.ty}).`
  );
}

export class MissionGenerationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'MissionGenerationError';
  }
}

function resolveArchetypeId(email, attempt) {
  if (email.archetypeId) return email.archetypeId;
  return BUILDING_ARCHETYPES[Math.abs(email.seed + attempt) % BUILDING_ARCHETYPES.length].id;
}

function resolveObjectiveMode(email) {
  return (
    OBJECTIVE_MODES.find((mode) => mode.id === email.objectiveModeId) ||
    OBJECTIVE_MODES[Math.abs(email.seed) % OBJECTIVE_MODES.length]
  );
}

function buildExtractionZone(height) {
  const zone = [];
  for (let ty = height - 3; ty <= height - 2; ty++) {
    for (let tx = 2; tx <= 5; tx++) zone.push({ tx, ty });
  }
  return zone;
}

function buildFloorShells({
  email,
  attempt,
  rng,
  meta,
  tier,
  archetype,
  floorCount,
  missionProfile,
  twist,
}) {
  const floors = [];
  const rawLayouts = [];
  const layouts = [];
  let sharedFootprint = null;

  for (let index = 0; index < floorCount; index++) {
    const code = floorCodeForDistrict(email.district, index);
    const role = floorRoleLabel(index, floorCount);
    const floor = createEmptyFloor(
      index,
      code,
      floorName(meta, code, role, index, archetype.label),
      GAME_CONFIG.map.width,
      GAME_CONFIG.map.height
    );
    floor.role = role;
    const rawLayout = buildArchetypeFloorLayout(
      archetype.id,
      floor.tiles,
      index === 0,
      email.district,
      rng,
      {
        lockedDoorsRatio: Math.max(
          0.05,
          Math.min(
            0.85,
            tier.lockedDoorsRatio + missionProfile.lockedDoorBonus
          )
        ),
        footprint: sharedFootprint,
      }
    );
    if (index === 0) sharedFootprint = rawLayout.footprint || null;
    const layout = applyProceduralMutations({
      tiles: floor.tiles,
      rawLayout,
      shouldMirror: rng() > 0.5,
      district: email.district,
      twistId: twist.id,
      rng,
    });
    applyIrregularFootprint(
      floor,
      selectFootprintProfile(email.seed + attempt * 17 + index),
      rng
    );
    for (const row of floor.tiles) {
      for (let tx = 0; tx < row.length; tx++) {
        if (row[tx] === 'door_open') row[tx] = 'door_closed';
      }
    }
    floors.push(floor);
    rawLayouts.push(rawLayout);
    layouts.push(layout);
  }
  return { floors, rawLayouts, layouts };
}

function placeMissionObjectives({
  floors,
  layouts,
  reservedTiles,
  email,
  tier,
  objectiveMode,
}) {
  const targetFloorIndex = floors.length - 1;
  const sideFloorIndex =
    floors.length > 2 ? floors.length - 2 : targetFloorIndex;
  const targetFloor = floors[targetFloorIndex];
  const targetLayout = layouts[targetFloorIndex];
  const targetReserved = reservedTiles[targetFloorIndex];
  const primaryKind = email.primaryKind || objectiveMode.primaryKind || 'safe';
  const primaryPosition = findInteriorSpot(
    targetFloor,
    targetLayout.primaryAnchor,
    targetReserved
  );
  targetReserved.add(coordKey(primaryPosition.tx, primaryPosition.ty));
  targetFloor.interactables.push({
    id: 'primary_target',
    kind: primaryKind,
    tx: primaryPosition.tx,
    ty: primaryPosition.ty,
    label: email.targetName,
    value: email.primaryPayout,
    difficulty: tier.lockDifficulty,
    pinsRequired: 3 + tier.pinsBonus,
    completed: false,
    requiresTool:
      primaryKind === 'safe' || primaryKind === 'painting_safe'
        ? 'lockpick'
        : null,
    isPrimary: true,
    vaultRevealed: false,
    isSideObjective: false,
  });

  const sideFloor = floors[sideFloorIndex];
  const sideReserved = reservedTiles[sideFloorIndex];
  const sidePosition = findInteriorSpot(
    sideFloor,
    layouts[sideFloorIndex].sideAnchor,
    sideReserved
  );
  sideReserved.add(coordKey(sidePosition.tx, sidePosition.ty));
  const sideKind = primaryKind === 'painting_safe' ? 'loot_case' : 'painting_safe';
  sideFloor.interactables.push({
    id: 'side_objective',
    kind: sideKind,
    tx: sidePosition.tx,
    ty: sidePosition.ty,
    label: email.sideObjectiveName,
    value: email.sideBonusPayout,
    difficulty: Math.max(1, tier.lockDifficulty - 1),
    pinsRequired: 2 + Math.floor(tier.pinsBonus / 2),
    completed: false,
    requiresTool: sideKind === 'painting_safe' ? 'lockpick' : null,
    isPrimary: false,
    isSideObjective: true,
  });

  for (let floorIndex = 0; floorIndex < floors.length; floorIndex++) {
    const floor = floors[floorIndex];
    const reserved = reservedTiles[floorIndex];
    const position = findInteriorSpot(
      floor,
      layouts[floorIndex].bonusSafes[0],
      reserved
    );
    reserved.add(coordKey(position.tx, position.ty));
    const isSafe = floorIndex > 0;
    floor.interactables.push({
      id: `f${floorIndex + 1}_bonus`,
      kind: isSafe ? 'safe' : 'document_stash',
      tx: position.tx,
      ty: position.ty,
      label: isSafe ? `${floor.code} Security Cache` : 'Office Ledger Files',
      value: Math.round(
        email.sideBonusPayout * (isSafe ? 0.72 : 0.55)
      ),
      difficulty: Math.max(1, tier.lockDifficulty - 1),
      pinsRequired: 2,
      completed: false,
      requiresTool: isSafe ? 'lockpick' : null,
      isPrimary: false,
      isSideObjective: false,
    });
  }
  return primaryKind;
}

function placeVaultKeys(floors, reservedTiles, missionProfile, rng) {
  const pools = floors.map((floor, index) => {
    const pool = [];
    for (let ty = 3; ty < floor.height - 4; ty++) {
      for (let tx = 3; tx < floor.width - 3; tx++) {
        if (
          isInteriorFloorTile(floor.tiles[ty]?.[tx]) &&
          !reservedTiles[index].has(coordKey(tx, ty))
        ) {
          pool.push({ floorIndex: index, tx, ty });
        }
      }
    }
    return pool;
  });
  const quota = resolveKeyFloorSplit(
    missionProfile,
    rng,
    floors.length,
    VAULT_KEYS.length
  );
  const targetFloors = quota.flatMap((count, floorIndex) =>
    Array(count).fill(floorIndex)
  );
  const placed = [];
  for (let keyIndex = 0; keyIndex < VAULT_KEYS.length; keyIndex++) {
    const specification = VAULT_KEYS[keyIndex];
    const preferredFloor = targetFloors[keyIndex] ?? 0;
    const candidates = pools[preferredFloor].length > 0
      ? pools[preferredFloor]
      : pools.reduce(
          (best, pool) => pool.length > best.length ? pool : best,
          []
        );
    let selected = null;
    for (let attempt = 0; attempt < 40 && candidates.length > 0; attempt++) {
      const candidateIndex = Math.floor(rng() * candidates.length);
      const candidate = candidates[candidateIndex];
      const tooClose = placed.some(
        (item) =>
          item.floorIndex === candidate.floorIndex &&
          Math.hypot(item.tx - candidate.tx, item.ty - candidate.ty) < 6
      );
      if (!tooClose || attempt >= 25) {
        selected = candidates.splice(candidateIndex, 1)[0];
        break;
      }
    }
    if (!selected) {
      throw new MissionGenerationError('Not enough reachable space for Vault Keys.');
    }
    placed.push(selected);
    reservedTiles[selected.floorIndex].add(
      coordKey(selected.tx, selected.ty)
    );
    const position = tileCenter(selected.tx, selected.ty);
    floors[selected.floorIndex].vaultKeyPickups.push({
      id: `f${selected.floorIndex + 1}_${specification.id}`,
      keyId: specification.id,
      name: specification.name,
      shortName: specification.shortName,
      color: specification.color,
      tx: selected.tx,
      ty: selected.ty,
      x: position.x,
      y: position.y,
      collected: false,
    });
  }
}

export function buildMultiFloorAttempt(email, intel, attempt) {
  const seed = email.seed + attempt * 137;
  const rng = createRng(seed);
  const district = DISTRICT_METADATA[email.district] || DISTRICT_METADATA.suburbs;
  const tier = resolveDifficultyTier(
    email.difficultyTierId,
    email.district,
    email.securityLevel
  );
  const archetypeId = resolveArchetypeId(email, attempt);
  const archetype =
    BUILDING_ARCHETYPES.find((entry) => entry.id === archetypeId) ||
    BUILDING_ARCHETYPES[0];
  const objectiveMode = resolveObjectiveMode(email);
  const missionProfile = resolveMissionProfile(email.operationProfileId, seed);
  const atmosphere =
    ATMOSPHERE_MOODS.find((entry) => entry.id === email.atmosphereId) ||
    ATMOSPHERE_MOODS[Math.abs(seed * 5) % ATMOSPHERE_MOODS.length];
  const twist =
    LOCATION_TWISTS.find((entry) => entry.id === email.twistId) ||
    LOCATION_TWISTS[Math.abs(seed * 7) % LOCATION_TWISTS.length];
  const floorCount = resolveMissionFloorCount(seed, tier.rank);
  const { floors, rawLayouts, layouts } = buildFloorShells({
    email,
    attempt,
    rng,
    meta: district,
    tier,
    archetype,
    floorCount,
    missionProfile,
    twist,
  });
  const extractionZone = buildExtractionZone(floors[0].height);
  for (const tile of extractionZone) {
    floors[0].tiles[tile.ty][tile.tx] = 'extraction';
  }
  const reservedTiles = floors.map(() => new Set());
  const entryDirection = email.district === 'suburbs' ? 'up' : 'down';
  linkMissionFloors({
    floors,
    layouts,
    reservedTiles,
    entryDirection,
    returnDirection: entryDirection === 'up' ? 'down' : 'up',
  });
  const primaryKind = placeMissionObjectives({
    floors,
    layouts,
    reservedTiles,
    email,
    tier,
    objectiveMode,
  });
  const venueEmail = {
    ...email,
    venueKind: archetype.venueKind || email.venueKind || 'mansion',
  };
  floors.forEach((floor, index) => {
    populateFloorEntities({
      floor,
      layout: layouts[index],
      email: venueEmail,
      tier,
      missionProfile,
      isGround: index === 0,
      rng,
      reserved: reservedTiles[index],
    });
  });
  placeVaultKeys(floors, reservedTiles, missionProfile, rng);
  floors.forEach((floor) => applyArchitecturalMaterials(floor, email.district));

  const mission = {
    missionId: email.missionId,
    district: email.district,
    difficultyTierId: tier.id,
    difficultyTierLabel: tier.label,
    difficultyShortLabel: tier.shortLabel,
    difficultyRank: tier.rank,
    startingHeatBonus: tier.startingHeatBonus,
    archetypeId,
    archetypeLabel: archetype.label,
    venueKind: archetype.venueKind || email.venueKind || 'mansion',
    atmosphereId: atmosphere.id,
    atmosphereLabel: atmosphere.label,
    twistId: twist.id,
    twistLabel: twist.label,
    operationProfileId: missionProfile.id,
    operationProfileLabel: missionProfile.label,
    operationProfileSummary: missionProfile.summary,
    mirrored: layouts.some((layout) => layout.mirrored),
    roomCount: rawLayouts.reduce(
      (total, layout) => total + (layout.roomCount || 0),
      0
    ),
    floorCount,
    footprintProfile: selectFootprintProfile(seed),
    enclosedVerified: true,
    objectiveModeId: objectiveMode.id,
    objectiveModeLabel: objectiveMode.label,
    primaryKind,
    seed: email.seed,
    securityLevel: tier.rank,
    tileSize: TILE_SIZE,
    spawn: { tx: 7, ty: floors[0].height - 3 },
    extractionFloorIndex: 0,
    extractionZone,
    intel: {
      blueprints: Boolean(intel?.blueprints),
      patrols: Boolean(intel?.patrols),
      security_codes: Boolean(intel?.security_codes),
    },
    floors,
    targetName: email.targetName,
    sideObjectiveName: email.sideObjectiveName,
    primaryPayout: email.primaryPayout,
    sideBonusPayout: email.sideBonusPayout,
  };
  mission.objectivePlan = createMissionObjectivePlan(mission);
  return mission;
}

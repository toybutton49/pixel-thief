import assert from 'node:assert/strict';
import test from 'node:test';
import { GAME_CONFIG } from '../../src/game/data/gameConfig.js';
import { isWallTile } from '../../src/game/data/tileMaterials.js';
import {
  BUILDING_ARCHETYPES, DEFAULT_SETTINGS, DIFFICULTY_TIER_ORDER, OBJECTIVE_MODES,
  TOWN_NAME, createInitialProgression, generateProceduralEmail, generateRandomProceduralEmail,
} from '../../src/game/data/gameData.js';
import { buildSaveFile, parseSaveFile, serializeSaveFile } from '../../src/game/data/saveManager.js';
import { isGadgetGoalMet } from '../../src/game/data/shopGoals.js';
import { createIntroCinematic, createOutroCinematic, stepCinematicMath } from '../../src/game/engine/missionCinematics.js';
import { generateMissionMap } from '../../src/game/world/mapGenerator.js';
import { computeExteriorFloodFill, validateMissionMap } from '../../src/game/world/mapValidator.js';
import {
  ARREST_DURATION_SEC, MAX_MISSION_XP, applyDefeatMadmanPenalty, averageMadmanScore,
  calculateEnemyMoveSpeed, calculateExtractionPayout, calculateMissionMadmanScore,
  calculateNoiseRadiusPx, canCopsRunAtHeatTier, createTimingChallenge,
  doesActionAuthorizeLethalForce, evaluateMadmanProfile, evaluateSkillModifiers,
  hasLineOfSight, isSecurityArchetype, stepArrestProgress, stepCopAggroSlider, stepTimingAttempt,
} from '../../src/game/mechanics/rules.js';

function layoutSignature(floor) {
  return floor.tiles.map((row) => row.join(',')).join('|');
}

test('Procedural engine generates 16 distinct enclosed Robintown venues with random 4-key scatter', () => {
  assert.equal(TOWN_NAME, 'Robintown');
  assert.equal(BUILDING_ARCHETYPES.length, 16);

  const districts = ['suburbs', 'financial', 'citadel'];
  const archetypeSignatures = new Map();
  const observedPrimaryKinds = new Set();
  const observedAtmospheres = new Set();
  const observedTwists = new Set();
  const observedVenueKinds = new Set();
  const observedKeySplits = new Set();
  let mirroredCount = 0;
  let unmirroredCount = 0;

  for (let aIdx = 0; aIdx < BUILDING_ARCHETYPES.length; aIdx++) {
    const arch = BUILDING_ARCHETYPES[aIdx];
    for (let s = 0; s < 6; s++) {
      const district = districts[(aIdx + s) % districts.length];
      const tierId = DIFFICULTY_TIER_ORDER[(aIdx + s) % DIFFICULTY_TIER_ORDER.length];
      const objMode = OBJECTIVE_MODES[(aIdx + s) % OBJECTIVE_MODES.length];
      const email = {
        ...generateProceduralEmail(20000 + aIdx * 911 + s * 73, district, s, tierId),
        archetypeId: arch.id,
        archetypeLabel: arch.label,
        objectiveModeId: objMode.id,
        objectiveModeLabel: objMode.label,
        primaryKind: objMode.primaryKind,
      };
      const map = generateMissionMap(email, { blueprints: true });
      const check = validateMissionMap(map);
      assert.equal(
        check.valid,
        true,
        `Archetype ${arch.id} (${tierId}) seed ${email.seed} failed validation: ${check.violations.join('; ')}`
      );

      assert.ok(map.atmosphereId, 'Map must include an atmosphereId');
      assert.ok(map.twistId, 'Map must include a twistId');
      assert.equal(map.difficultyTierId, tierId);
      assert.equal(map.enclosedVerified, true);
      observedAtmospheres.add(map.atmosphereId);
      observedTwists.add(map.twistId);
      if (map.venueKind) observedVenueKinds.add(map.venueKind);

      if (map.mirrored) mirroredCount++;
      else unmirroredCount++;

      let medkitTotal = 0;
      const keyIds = new Set();
      let totalKeys = 0;
      for (const fl of map.floors) {
        const vents = fl.interactables.filter((i) => i.kind === 'vent_grate');
        assert.ok(vents.length >= 2, `Floor ${fl.id} in ${arch.id} must have a connected vent crawlway pair`);
        for (const v of vents) {
          assert.equal(typeof v.targetTx, 'number');
          assert.equal(typeof v.targetTy, 'number');
        }
        medkitTotal += fl.interactables.filter((i) => i.kind === 'medkit_station').length;
        const vkeys = fl.vaultKeyPickups || [];
        totalKeys += vkeys.length;
        for (const vk of vkeys) keyIds.add(vk.keyId);

        for (const hz of fl.hazards) {
          if (hz.kind === 'camera') {
            assert.equal(
              isWallTile(fl.tiles[hz.ty]?.[hz.tx]),
              true,
              `Camera ${hz.id} in ${arch.id} (${fl.code}) must be mounted strictly on a solid wall tile`
            );
            assert.equal(typeof hz.lensX, 'number');
            assert.equal(typeof hz.lensY, 'number');
          }
        }
        for (const st of fl.stairs || []) {
          const enteringDeeperFloor = st.targetFloor > fl.index;
          const expectedDirection = district === 'suburbs'
            ? (enteringDeeperFloor ? 'up' : 'down')
            : (enteringDeeperFloor ? 'down' : 'up');
          const adj = [
            fl.tiles[st.ty - 1]?.[st.tx],
            fl.tiles[st.ty + 1]?.[st.tx],
            fl.tiles[st.ty]?.[st.tx - 1],
            fl.tiles[st.ty]?.[st.tx + 1],
          ];
          const doorSides = adj.filter((t) => t === 'door_closed' || t === 'door_open' || t === 'door_locked').length;
          const wallSides = adj.filter(isWallTile).length;
          assert.equal(doorSides, 1, `Stair (${st.tx},${st.ty}) in ${arch.id} (${fl.code}) must have 1 door`);
          assert.equal(wallSides, 3, `Stair (${st.tx},${st.ty}) in ${arch.id} (${fl.code}) must have 3 walls`);
          assert.equal(st.direction, expectedDirection);
          assert.equal(fl.tiles[st.ty][st.tx], `stairs_${expectedDirection}`);
          assert.equal(typeof st.landingTx, 'number');
          assert.equal(typeof st.targetLandingTx, 'number');
        }
      }
      assert.equal(totalKeys, 4, `Map ${arch.id} must spawn exactly 4 total Vault Keys`);
      assert.equal(keyIds.size, 4, `Map ${arch.id} must spawn 4 distinct color-coded Vault Keys`);
      observedKeySplits.add(
        map.floors.map((floor) => floor.vaultKeyPickups.length).join('/')
      );
      assert.ok(medkitTotal >= 1, `Map ${arch.id} must include at least one first-aid medkit station`);

      const primary = map.floors
        .flatMap((floor) => floor.interactables)
        .find((item) => item.isPrimary);
      assert.ok(primary, 'Primary objective must exist on upper/vault floor');
      assert.equal(primary.kind, objMode.primaryKind);
      observedPrimaryKinds.add(primary.kind);

      if (s === 0) {
        archetypeSignatures.set(arch.id, layoutSignature(map.floors[0]));
      }
    }
  }

  const uniqueLayouts = new Set(archetypeSignatures.values());
  assert.equal(
    uniqueLayouts.size,
    BUILDING_ARCHETYPES.length,
    'All 16 building archetypes must produce distinct floorplans'
  );
  assert.ok(observedVenueKinds.has('storefront') && observedVenueKinds.has('docks') && observedVenueKinds.has('mansion') && observedVenueKinds.has('bank'));
  assert.ok(observedKeySplits.size >= 3, `Keys must scatter randomly across floors, saw only: ${[...observedKeySplits].join(', ')}`);
  assert.equal(
    observedPrimaryKinds.size,
    OBJECTIVE_MODES.length,
    'All 4 objective modes must spawn their distinct primary objective types'
  );
  assert.ok(mirroredCount > 0 && unmirroredCount > 0, 'Seed-driven horizontal mirroring must vary across seeds');
  assert.ok(observedAtmospheres.size >= 3, 'Procedural contracts must vary across time-of-day atmospheres');
  assert.ok(observedTwists.size >= 3, 'Procedural contracts must vary across location twists');
});

test('Fresh campaigns start balanced and generated doors begin closed', () => {
  const progression = createInitialProgression();
  assert.equal(progression.xp, 0);
  assert.equal(progression.overallMadmanScore, 50);
  assert.equal(evaluateMadmanProfile(progression.overallMadmanScore).tier, 'balanced');
  assert.equal(progression.emails[0].difficultyTierId, 'tier_1');

  const map = generateMissionMap(progression.emails[0], {});
  const initialDoors = map.floors.flatMap((floor) =>
    floor.tiles.flatMap((row) => row.filter((tile) =>
      tile === 'door_open' || tile === 'door_closed'
    ))
  );
  assert.ok(initialDoors.length > 0);
  assert.ok(initialDoors.every((tile) => tile === 'door_closed'));
});

test('BSP Procedural Architect produces unique room floorplans across seeds and scales across all 4 Robintown difficulty tiers', () => {
  const bspWallSigs = new Set();
  for (let i = 0; i < 8; i++) {
    const email = {
      ...generateProceduralEmail(45000 + i * 313, 'financial', i, 'tier_2'),
      archetypeId: 'bsp_estate',
      archetypeLabel: 'Procedural Estate',
    };
    const map = generateMissionMap(email, {});
    const check = validateMissionMap(map);
    assert.equal(check.valid, true, check.violations.join('; '));
    bspWallSigs.add(layoutSignature(map.floors[0]));
  }
  assert.ok(bspWallSigs.size >= 6, `Expected >= 6 unique BSP floorplans across 8 seeds, got ${bspWallSigs.size}`);

  // Verify monotonic Difficulty Tier scaling (Tier 1 -> Tier 4)
  const tierMaps = DIFFICULTY_TIER_ORDER.map((tierId) => {
    const email = {
      ...generateProceduralEmail(55123, 'suburbs', 0, tierId),
      archetypeId: 'bsp_depository',
      archetypeLabel: 'Procedural Bank',
    };
    return generateMissionMap(email, {});
  });

  assert.ok(tierMaps[3].primaryPayout > tierMaps[0].primaryPayout * 2.0);
  const t1Primary = tierMaps[0].floors[1].interactables.find((i) => i.isPrimary);
  const t4Primary = tierMaps[3].floors[1].interactables.find((i) => i.isPrimary);
  assert.ok(t4Primary.pinsRequired > t1Primary.pinsRequired);
  assert.ok(tierMaps[3].floors[1].enemies.length > tierMaps[0].floors[1].enemies.length);
  assert.ok(tierMaps[3].floors[1].hazards.length > tierMaps[0].floors[1].hazards.length);
  assert.ok(tierMaps[3].startingHeatBonus > tierMaps[0].startingHeatBonus);
});

test('Flood-fill containment validator strictly rejects exterior safes and outer wall breaches', () => {
  const email = {
    ...generateProceduralEmail(30303, 'suburbs', 0, 'tier_1'),
    archetypeId: 'bsp_estate',
    archetypeLabel: 'Procedural Estate',
  };
  const map = generateMissionMap(email, {});
  assert.equal(validateMissionMap(map).valid, true);

  // Confirm primary safe is strictly NOT in exterior flood-fill
  const extF2 = computeExteriorFloodFill(map.floors[1].tiles);
  const primary = map.floors[1].interactables.find((i) => i.isPrimary);
  assert.ok(primary);
  assert.equal(extF2.has(`${primary.tx},${primary.ty}`), false);

  // 1. Punch a breach in the north outer wall on 2F -> must fail containment immediately
  const clonedTiles = map.floors[1].tiles.map((row) => [...row]);
  for (let y = 0; y < map.floors[1].height; y++) {
    const idx = clonedTiles[y].findIndex(isWallTile);
    if (idx !== -1 && clonedTiles[y + 1]?.[idx + 1] && clonedTiles[y + 1][idx + 1] !== 'void') {
      clonedTiles[y][idx + 1] = 'floor_wood';
      break;
    }
  }
  const breachedMap = {
    ...map,
    floors: [map.floors[0], { ...map.floors[1], tiles: clonedTiles }],
  };
  const breachCheck = validateMissionMap(breachedMap);
  assert.equal(breachCheck.valid, false);
  assert.ok(breachCheck.violations.some((v) => v.includes('perimeter wall breach')));

  // 2. Move primary safe onto exterior void tile -> must fail containment immediately
  primary.tx = 1;
  primary.ty = 1;
  const badCheck = validateMissionMap(map);
  assert.equal(badCheck.valid, false);
  assert.ok(badCheck.violations.some((v) => v.includes('non-interior')));

  // 3. Remove a Vault Key or move one outside structure walls -> validator must reject
  const cleanMap = generateMissionMap(email, {});
  const keyFloorIdx = cleanMap.floors[0].vaultKeyPickups.length > 0 ? 0 : 1;
  const missingKeyMap = {
    ...cleanMap,
    floors: cleanMap.floors.map((fl, idx) =>
      idx === keyFloorIdx ? { ...fl, vaultKeyPickups: fl.vaultKeyPickups.slice(1) } : fl
    ),
  };
  const missingCheck = validateMissionMap(missingKeyMap);
  assert.equal(missingCheck.valid, false);
  assert.ok(missingCheck.violations.some((v) => v.includes('exactly 4 Vault Keys')));

  const exteriorKeyMap = {
    ...cleanMap,
    floors: cleanMap.floors.map((fl, idx) =>
      idx === keyFloorIdx
        ? {
            ...fl,
            vaultKeyPickups: fl.vaultKeyPickups.map((vk, kIdx) =>
              kIdx === 0 ? { ...vk, x: 16, y: 16 } : vk
            ),
          }
        : fl
    ),
  };
  const extKeyCheck = validateMissionMap(exteriorKeyMap);
  assert.equal(extKeyCheck.valid, false);
  assert.ok(extKeyCheck.violations.some((v) => v.includes('vault key')));

  // 4. Camera placed on a walkable floor tile instead of a wall -> validator must reject
  const floorCam = cleanMap.floors[0].hazards.find((h) => h.kind === 'camera');
  if (floorCam) {
    const badCamMap = {
      ...cleanMap,
      floors: [
        {
          ...cleanMap.floors[0],
          hazards: cleanMap.floors[0].hazards.map((h) =>
            h.id === floorCam.id ? { ...h, tx: cleanMap.spawn.tx, ty: cleanMap.spawn.ty - 3 } : h
          ),
        },
        cleanMap.floors[1],
      ],
    };
    const camCheck = validateMissionMap(badCamMap);
    assert.equal(camCheck.valid, false);
    assert.ok(camCheck.violations.some((v) => v.includes('camera')));
  }
});

test('Madman Standing system evaluates tiers, mission scores, averaging, and defeat penalties', () => {
  assert.equal(evaluateMadmanProfile(92).tier, 'ghost');
  assert.equal(evaluateMadmanProfile(70).tier, 'shadow');
  assert.equal(evaluateMadmanProfile(45).tier, 'balanced');
  assert.equal(evaluateMadmanProfile(18).tier, 'madman');

  const cleanScore = calculateMissionMadmanScore({
    alarmsTriggered: 0,
    combatAlerts: 0,
    suspiciousAlerts: 0,
    witnessReports: 0,
    loudShotsFired: 0,
    bloodSpilled: 0,
    enemiesNeutralized: 0,
    cctvErased: true,
    alarmsSabotaged: true,
    sideActivitiesDone: 2,
  });
  assert.equal(cleanScore, 100);

  const loudScore = calculateMissionMadmanScore({
    alarmsTriggered: 3,
    combatAlerts: 3,
    suspiciousAlerts: 2,
    witnessReports: 1,
    loudShotsFired: 4,
    bloodSpilled: 3,
    enemiesNeutralized: 3,
    cctvErased: false,
    alarmsSabotaged: false,
    sideActivitiesDone: 0,
  });
  assert.ok(loudScore <= 20, `Expected loud run <= 20, got ${loudScore}`);

  assert.equal(averageMadmanScore(72, 1, 100), 86);
  const afterDefeat = applyDefeatMadmanPenalty(72, 60);
  assert.ok(afterDefeat <= 60, `Defeat must sharply lower standing toward Madman, got ${afterDefeat}`);
});

test('Economy & anti-grief XP block defeat farming, cap XP, and nerf repeat seeds', () => {
  const mods = evaluateSkillModifiers([]);
  const defeat = calculateExtractionPayout({
    outcome: 'defeat',
    primaryComplete: true,
    sideComplete: true,
    primaryPayout: 2000,
    sideBonusPayout: 500,
    carriedLoot: 1000,
    looseCashPicked: 300,
    safesCracked: 3,
    securityDevicesDisabled: 3,
    missionMadmanScore: 90,
    madmanFenceMult: 1.12,
    mods,
    isRepeatSeed: false,
  });
  assert.equal(defeat.netCash, 0);
  assert.equal(defeat.xpEarned, 0);

  const firstWin = calculateExtractionPayout({
    outcome: 'victory',
    primaryComplete: true,
    sideComplete: true,
    primaryPayout: 2000,
    sideBonusPayout: 500,
    carriedLoot: 800,
    looseCashPicked: 150,
    safesCracked: 5,
    securityDevicesDisabled: 5,
    missionMadmanScore: 95,
    madmanFenceMult: 1.12,
    mods,
    isRepeatSeed: false,
  });
  const repeatWin = calculateExtractionPayout({
    outcome: 'victory',
    primaryComplete: true,
    sideComplete: true,
    primaryPayout: 2000,
    sideBonusPayout: 500,
    carriedLoot: 800,
    looseCashPicked: 150,
    safesCracked: 5,
    securityDevicesDisabled: 5,
    missionMadmanScore: 95,
    madmanFenceMult: 1.12,
    mods,
    isRepeatSeed: true,
  });
  assert.ok(firstWin.xpEarned <= MAX_MISSION_XP);
  assert.ok(repeatWin.xpEarned < firstWin.xpEarned * 0.35);

  const inclusiveLoot = calculateExtractionPayout({
    outcome: 'victory',
    primaryComplete: true,
    sideComplete: true,
    primaryPayout: 2000,
    sideBonusPayout: 500,
    carriedLoot: 2800,
    looseCashPicked: 0,
    safesCracked: 0,
    securityDevicesDisabled: 0,
    missionMadmanScore: 50,
    madmanFenceMult: 1,
    mods,
    isRepeatSeed: false,
  });
  assert.equal(inclusiveLoot.grossCash, 2800);
  assert.equal(inclusiveLoot.netCash, 2660);
});

test('Heat-gated cop movement prevents running at low Heat and accelerates at high Heat', () => {
  assert.equal(canCopsRunAtHeatTier(0), false);
  assert.equal(canCopsRunAtHeatTier(1), false);
  assert.equal(canCopsRunAtHeatTier(2), true);
  assert.equal(canCopsRunAtHeatTier(3), true);

  const lowSpeed = calculateEnemyMoveSpeed({
    baseSpeed: 48,
    archetype: 'cop',
    alertState: 'combat',
    notorietyTier: 0,
    madmanEnemySpeedMult: 1.0,
  });
  const highSpeed = calculateEnemyMoveSpeed({
    baseSpeed: 48,
    archetype: 'cop',
    alertState: 'combat',
    notorietyTier: 3,
    madmanEnemySpeedMult: 1.0,
  });
  assert.ok(highSpeed > lowSpeed * 1.25);

  const madmanMods = evaluateMadmanProfile(72);
  const holstered = stepCopAggroSlider({
    currentAggro: 0,
    archetype: 'cop',
    seesPlayer: true,
    playerGunDrawn: false,
    playerArmedAndLoud: false,
    playerSprinting: false,
    distPx: 90,
    madmanMods,
    dt: 0.5,
  });
  const drawn = stepCopAggroSlider({
    currentAggro: 0,
    archetype: 'cop',
    seesPlayer: true,
    playerGunDrawn: true,
    playerArmedAndLoud: false,
    playerSprinting: false,
    distPx: 90,
    madmanMods,
    dt: 0.5,
  });
  assert.ok(drawn > holstered);
});

test('Skill modifiers, shop goals, stealth LOS, timing locks, and 3-slot save round-trip work', () => {
  const mods = evaluateSkillModifiers(['stealth_1', 'stealth_2', 'mob_2', 'arms_1', 'arms_2']);
  assert.equal(mods.canBuyGun, true);
  assert.equal(mods.slowTimeUnlocked, true);
  assert.equal(mods.startingExtraMags, 1);
  assert.ok(mods.enemyNoticeDistMult < 0.85);
  assert.ok(calculateNoiseRadiusPx('walk', mods) < calculateNoiseRadiusPx('walk', evaluateSkillModifiers([])));

  const freshGoals = createInitialProgression().goals;
  assert.equal(isGadgetGoalMet('lockpick', freshGoals), true);
  assert.equal(isGadgetGoalMet('smoke_canister', freshGoals), false);
  assert.equal(isGadgetGoalMet('smoke_canister', { ...freshGoals, heistsCompleted: 1 }), true);

  const wallTiles = [
    ['floor_wood', 'wall', 'floor_wood'],
    ['floor_wood', 'wall', 'floor_wood'],
    ['floor_wood', 'wall', 'floor_wood'],
  ];
  assert.equal(hasLineOfSight(wallTiles, { x: 16, y: 48 }, { x: 80, y: 48 }), false);

  const ch = createTimingChallenge('safe_1', 'Test Safe', 'safe', 1, mods, true, false, 0);
  const inside = stepTimingAttempt({ ...ch, cursorPos: (ch.sweetStart + ch.sweetEnd) / 2 });
  assert.equal(inside.result, 'completed');
  const multiPin = createTimingChallenge(
    'vault_1',
    'Test Vault',
    'vault_terminal',
    2,
    mods,
    false,
    false,
    0,
    3
  );
  assert.equal(multiPin.totalPins, 3);
  const pinOne = stepTimingAttempt({
    ...multiPin,
    cursorPos: (multiPin.sweetStart + multiPin.sweetEnd) / 2,
  });
  assert.equal(pinOne.result, 'pin_cleared');
  assert.equal(pinOne.next.currentPin, 2);
  const pinTwo = stepTimingAttempt({
    ...pinOne.next,
    cursorPos: (pinOne.next.sweetStart + pinOne.next.sweetEnd) / 2,
  });
  assert.equal(pinTwo.result, 'pin_cleared');
  const pinThree = stepTimingAttempt({
    ...pinTwo.next,
    cursorPos: (pinTwo.next.sweetStart + pinTwo.next.sweetEnd) / 2,
  });
  assert.equal(pinThree.result, 'completed');

  const prog = createInitialProgression();
  const saveObj = buildSaveFile(1, 'Test Slot 1', prog, DEFAULT_SETTINGS);
  const raw = serializeSaveFile(saveObj);
  const parsed = parseSaveFile(raw);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.data.progression.cash, prog.cash);
  assert.equal(parsed.data.progression.overallMadmanScore, prog.overallMadmanScore);

  const intro = createIntroCinematic(160, 520);
  let introOut = { finished: false, steppedOut: false };
  let sawStepOut = false;
  for (let i = 0; i < 40 && !introOut.finished; i++) {
    introOut = stepCinematicMath(intro, 0.1);
    if (introOut.steppedOut) sawStepOut = true;
  }
  assert.equal(introOut.finished && sawStepOut && intro.vanX === 160 && !intro.playerInsideVan, true);

  const outro = createOutroCinematic(160, 520);
  let outroOut = { finished: false };
  for (let i = 0; i < 40 && !outroOut.finished; i++) outroOut = stepCinematicMath(outro, 0.1);
  assert.equal(outroOut.finished && outro.vanX > 500, true);

  // Tightened player HP, 3-second touch arrest vs lethal escalation, red/blue cone factions, random scout
  assert.equal(GAME_CONFIG.player.baseHp, 45);
  assert.equal(ARREST_DURATION_SEC, 3.0);
  assert.equal(doesActionAuthorizeLethalForce('punch'), false);
  assert.equal(doesActionAuthorizeLethalForce('knife'), true);
  assert.equal(doesActionAuthorizeLethalForce('pistol'), true);
  assert.equal(doesActionAuthorizeLethalForce('breach'), true);
  assert.equal(isSecurityArchetype('cop'), true);
  assert.equal(isSecurityArchetype('guard'), true);
  assert.equal(isSecurityArchetype('enforcer'), true);
  assert.equal(isSecurityArchetype('clerk'), false);
  let ap = 0;
  for (let i = 0; i < 30; i++) ap = stepArrestProgress(ap, true, 0.1);
  assert.equal(ap, 3.0);
  assert.ok(stepArrestProgress(ap, false, 0.5) < 3.0);
  const randJob = generateRandomProceduralEmail(0);
  assert.ok(randJob.seed >= 10000 && randJob.archetypeId && randJob.targetName);
});

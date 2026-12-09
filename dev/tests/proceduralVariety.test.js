import assert from 'node:assert/strict';
import test from 'node:test';
import { GAME_CONFIG } from '../../src/game/data/gameConfig.js';
import {
  createFreshContractBatch,
  DEFAULT_SETTINGS,
  generateProceduralEmail,
} from '../../src/game/data/gameData.js';
import {
  MISSION_PROFILES,
  resolveKeyFloorSplit,
  resolveMissionProfile,
} from '../../src/game/data/missionProfiles.js';
import { generateMissionMap } from '../../src/game/world/mapGenerator.js';
import { validateMissionMap } from '../../src/game/world/mapValidator.js';

test('The single interaction model has no assistance compatibility setting', () => {
  assert.equal(
    Object.hasOwn(DEFAULT_SETTINGS, 'interactionAssist'),
    false
  );
  assert.equal(GAME_CONFIG.navigation.interactionRadiusPx, 46);
});

test('Rendering keeps the full mission world visible without fog state', () => {
  assert.equal(Object.hasOwn(GAME_CONFIG.rendering, 'fogUnexploredAlpha'), false);
  assert.equal(
    Object.keys(GAME_CONFIG.rendering).some((key) => key.toLowerCase().startsWith('fog')),
    false
  );
});

test('Fresh contracts replace a completed or failed mission board', () => {
  const batch = createFreshContractBatch(GAME_CONFIG.map.contractRefreshCount);
  assert.equal(batch.length, GAME_CONFIG.map.contractRefreshCount);
  assert.equal(new Set(batch.map((email) => email.seed)).size, batch.length);
  assert.ok(batch.every((email) => email.operationProfileId));
  assert.ok(batch.every((email) => email.operationProfileSummary));
});

test('Every mission profile changes real generation systems', () => {
  for (let index = 0; index < MISSION_PROFILES.length; index++) {
    const profile = MISSION_PROFILES[index];
    const email = {
      ...generateProceduralEmail(
        70000 + index,
        'financial',
        index,
        'tier_2'
      ),
      operationProfileId: profile.id,
    };
    const map = generateMissionMap(email);
    assert.equal(validateMissionMap(map).valid, true);
    assert.equal(map.operationProfileId, profile.id);
    assert.equal(map.operationProfileLabel, profile.label);

    const keyCounts = map.floors.map((floor) => floor.vaultKeyPickups.length);
    const expectedSplit = resolveKeyFloorSplit(
      profile,
      () => 0.5,
      map.floors.length,
      4
    );
    assert.equal(keyCounts.reduce((sum, count) => sum + count, 0), 4);
    if (profile.keyPlan !== 'chaotic') {
      assert.deepEqual(keyCounts, expectedSplit);
    }

    for (const floor of map.floors) {
      const hazardMinimum = Math.max(
        1,
        (floor.index === 0
          ? GAME_CONFIG.difficultyTiers.tier_2.hazardCountGround
          : GAME_CONFIG.difficultyTiers.tier_2.hazardCountUpper) +
          profile.hazardDelta
      );
      assert.ok(floor.hazards.length >= hazardMinimum);
      const enemyMinimum = Math.max(
        1,
        (floor.index === 0
          ? GAME_CONFIG.difficultyTiers.tier_2.enemyCountGround
          : GAME_CONFIG.difficultyTiers.tier_2.enemyCountUpper) +
          profile.enemyDelta
      );
      assert.ok(floor.enemies.length >= enemyMinimum);
      assert.ok(floor.materialRegions.length > 0);
      assert.ok(floor.props.some((prop) => prop.kind === profile.focusAsset));
    }
    if (profile.extraCash > 0) {
      const baseline = generateMissionMap({
        ...email,
        operationProfileId: 'quiet_shift',
      });
      map.floors.forEach((floor, index) => {
        assert.ok(
          floor.cashPickups.length >=
            baseline.floors[index].cashPickups.length + profile.extraCash
        );
      });
    }
  }
});

test('Mission profile resolution is deterministic for generated seeds', () => {
  for (let seed = 0; seed < 30; seed++) {
    const first = resolveMissionProfile(null, seed);
    const second = resolveMissionProfile(null, seed);
    assert.equal(first.id, second.id);
  }
});

test('The generator produces valid two, three, and four-floor contracts', () => {
  const observed = new Set();
  for (let index = 0; index < 30; index++) {
    const email = generateProceduralEmail(
      91000 + index * 1009,
      ['suburbs', 'financial', 'citadel'][index % 3],
      index,
      ['tier_1', 'tier_2', 'tier_3', 'tier_4'][index % 4]
    );
    const map = generateMissionMap(email);
    observed.add(map.floors.length);
    assert.equal(map.floorCount, map.floors.length);
    assert.ok(map.floors.length >= 2 && map.floors.length <= 4);
    assert.equal(validateMissionMap(map).valid, true);
  }
  assert.deepEqual([...observed].sort(), [2, 3, 4]);
});

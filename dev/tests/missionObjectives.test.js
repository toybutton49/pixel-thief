import assert from 'node:assert/strict';
import test from 'node:test';
import { generateProceduralEmail } from '../../src/game/data/gameData.js';
import {
  createMissionObjectivePlan,
  evaluateMissionObjectives,
} from '../../src/game/engine/missionObjectives.js';
import { generateMissionMap } from '../../src/game/world/mapGenerator.js';
import { validateMissionMap } from '../../src/game/world/mapValidator.js';

function objectiveEngine(map) {
  return {
    map,
    player: { collectedVaultKeys: [] },
    telemetry: {
      cctvErased: false,
      alarmsSabotaged: false,
      securityDevicesDisabled: 0,
    },
    isPrimaryComplete() {
      return map.floors.some((floor) =>
        floor.interactables.some((item) => item.isPrimary && item.completed)
      );
    },
  };
}

test('Generated maps attach coherent primary and supported optional objectives from real entities', () => {
  for (let index = 0; index < 12; index++) {
    const district = ['suburbs', 'financial', 'citadel'][index % 3];
    const email = generateProceduralEmail(70000 + index * 977, district, index);
    const map = generateMissionMap(email);
    const plan = map.objectivePlan;
    const validation = validateMissionMap(map);

    assert.equal(validation.valid, true, validation.violations.join('; '));
    assert.deepEqual(
      plan.filter((objective) => objective.isPrimary).map((objective) => objective.stage),
      [1, 2, 3]
    );
    assert.equal(plan.filter((objective) => objective.group === 'optional_security').length, 3);
    assert.equal(plan.find((objective) => objective.id === 'optional_target').targetCount, 1);
    assert.equal(
      plan.find((objective) => objective.id === 'optional_valuables').targetCount,
      map.floors.length
    );

    const generatedIds = new Set(
      map.floors.flatMap((floor) => floor.interactables.map((item) => item.id))
    );
    for (const objective of plan) {
      assert.ok(objective.description);
      assert.ok(objective.reward?.label);
      for (const targetId of objective.targetIds) assert.ok(generatedIds.has(targetId));
    }
  }
});

test('Objective snapshots advance keys to target to extraction and track generated optional progress', () => {
  const map = generateMissionMap(
    generateProceduralEmail(88117, 'financial', 0, 'tier_2')
  );
  const engine = objectiveEngine(map);
  let snapshot = evaluateMissionObjectives(engine);

  assert.equal(snapshot.find((objective) => objective.id === 'primary_keys').active, true);
  assert.equal(snapshot.find((objective) => objective.id === 'primary_target').locked, true);

  engine.player.collectedVaultKeys = ['amber', 'teal', 'violet', 'red'];
  snapshot = evaluateMissionObjectives(engine);
  assert.equal(snapshot.find((objective) => objective.id === 'primary_target').active, true);
  assert.equal(snapshot.find((objective) => objective.id === 'primary_extraction').locked, true);

  map.floors.flatMap((floor) => floor.interactables)
    .find((item) => item.isPrimary).completed = true;
  snapshot = evaluateMissionObjectives(engine);
  assert.equal(snapshot.find((objective) => objective.id === 'primary_extraction').active, true);

  for (const objective of map.objectivePlan.filter(
    (entry) => entry.id.startsWith('optional_')
  )) {
    for (const item of map.floors.flatMap((floor) => floor.interactables)) {
      if (objective.targetIds.includes(item.id)) item.completed = true;
    }
  }
  engine.telemetry.cctvErased = true;
  snapshot = evaluateMissionObjectives(engine, 'victory');
  assert.equal(snapshot.find((objective) => objective.id === 'primary_extraction').completed, true);
  assert.ok(
    snapshot
      .filter((objective) => objective.id.startsWith('optional_'))
      .every((objective) => objective.completed)
  );
});

test('Objective evaluation regenerates a compatible plan for older saved maps', () => {
  const map = generateMissionMap(
    generateProceduralEmail(45678, 'suburbs', 0, 'tier_1')
  );
  delete map.objectivePlan;

  const regenerated = createMissionObjectivePlan(map);
  const snapshot = evaluateMissionObjectives(objectiveEngine(map));
  assert.equal(regenerated.length, 7);
  assert.equal(snapshot.length, 7);
  assert.equal(snapshot.filter((objective) => objective.isPrimary).length, 3);
});

test('Procedural contract copy describes the route without repeating objective labels', () => {
  const email = generateProceduralEmail(91204, 'citadel', 2, 'tier_3');
  assert.ok(email.body.includes('Route:'));
  assert.ok(email.body.includes('Vault Keys'));
  assert.ok(email.body.includes('getaway van'));
  assert.ok(email.rumor.includes('Optional:'));
  assert.equal(email.body.includes('1F Civic'), false);
  assert.equal(email.body.includes('B1'), false);
  assert.equal(email.body.includes('Primary objective:'), false);
  assert.equal(email.body.includes(email.rumor), false);
});

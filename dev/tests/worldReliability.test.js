import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_SETTINGS,
  createInitialProgression,
  generateProceduralEmail,
} from '../../src/game/data/gameData.js';
import { createMissionSnapshot, restoreMissionSnapshot } from '../../src/game/engine/checkpointSystem.js';
import {
  emitNoiseEvent,
  spawnBurstParticles,
} from '../../src/game/engine/simHelpers.js';
import {
  handlePrimaryInteract,
  resolveCompletedInteractable,
} from '../../src/game/engine/simInteract.js';
import { toggleHidingSpot } from '../../src/game/engine/simPlayer.js';
import { findNearbyInteractable } from '../../src/game/engine/simPlayer.js';
import { HeistSimulationEngine } from '../../src/game/engine/simulation.js';
import { generateMissionMap } from '../../src/game/world/mapGenerator.js';
import { validateMissionMap } from '../../src/game/world/mapValidator.js';
import { updateHazardsSystem } from '../../src/game/engine/hazardSystem.js';
import {
  isBlockingProp,
  isFloorTileBlocked,
} from '../../src/game/world/astar.js';

test('Mission checkpoint restores the exact active floor and player state', () => {
  const progression = createInitialProgression();
  const engine = {
    currentEmail: progression.emails[0],
    map: generateMissionMap(progression.emails[0]),
    floorIndex: 1,
    elapsedTime: 42,
    player: { x: 144, y: 208, hp: 31 },
    equippedLoadout: [...progression.equippedLoadout],
    selectedSlotIndex: 2,
    gadgetCounts: { ...progression.gadgetStock },
    suppressorEquipped: false,
    notoriety: 19,
    carriedLoot: 500,
    looseCashPicked: 75,
    telemetry: {},
    intelOwned: new Set(),
    lethalAuthorized: false,
    seenAlertIds: new Set(),
    decoys: [],
    smokes: [],
  };
  const checkpoint = createMissionSnapshot(engine, 'manual');
  const restored = {
    renderer: { invalidateCache() {} },
    setBanner() {},
    pushHud() {},
  };
  assert.equal(restoreMissionSnapshot(restored, checkpoint, progression), true);
  assert.equal(restored.floorIndex, 1);
  assert.equal(restored.player.hp, 31);
  assert.equal(restored.carriedLoot, 500);
  assert.equal(restored.lastCheckpointKind, 'manual');
});

test('Floor transitions relocate safely and write a checkpoint', () => {
  let checkpoints = 0;
  const engine = {
    map: { floors: [{ name: 'One' }, { name: 'Two' }] },
    floorIndex: 0,
    player: { x: 16, y: 16, vx: 4, vy: 4, arrestProgress: 2, beingArrestedBy: 'cop' },
    decoys: [1],
    smokes: [1],
    projectiles: [1],
    ripples: [1],
    getCurrentFloor() {
      return this.map.floors[this.floorIndex];
    },
    setBanner() {},
    pushHud() {},
    requestMissionCheckpoint() {
      checkpoints += 1;
    },
  };
  HeistSimulationEngine.prototype.switchFloor.call(engine, 1, 5, 7);
  assert.equal(engine.floorIndex, 1);
  assert.equal(engine.player.x, 176);
  assert.equal(engine.player.y, 240);
  assert.equal(engine.player.arrestProgress, 0);
  assert.equal(engine.projectiles.length, 0);
  assert.equal(checkpoints, 1);
});

test('Body concealment permanently occupies a hiding place', () => {
  const cabinet = {
    id: 'cabinet',
    kind: 'hiding_cabinet',
    tx: 1,
    ty: 1,
    completed: false,
    containsBody: false,
  };
  const body = {
    id: 'guard',
    name: 'Officer Test',
    x: 48,
    y: 48,
    isDown: true,
    isConcealed: false,
  };
  const floor = {
    width: 4,
    height: 4,
    tiles: Array.from({ length: 4 }, () => Array(4).fill('floor_wood')),
    interactables: [cabinet],
    enemies: [body],
    cashPickups: [],
    keycardPickups: [],
    vaultKeyPickups: [],
    hazards: [],
    stairs: [],
    bloodDecals: [],
    blackoutTimer: 0,
    doorAnims: {},
  };
  const player = {
    x: 48,
    y: 48,
    hp: 45,
    maxHp: 45,
    isHiddenInCabinet: false,
    collectedVaultKeys: [],
    hiddenCompromised: false,
  };
  const engine = {
    floorIndex: 0,
    map: { extractionZone: [] },
    player,
    gadgetCounts: {},
    settings: DEFAULT_SETTINGS,
    getCurrentFloor: () => floor,
    addFloatText() {},
    setBanner() {},
    skillMods: { enemyNoticeDistMult: 1 },
  };

  handlePrimaryInteract(engine);
  assert.equal(player.carryingBodyId, body.id);
  handlePrimaryInteract(engine);
  assert.equal(body.isConcealed, true);
  assert.equal(cabinet.containsBody, true);
  toggleHidingSpot(engine, cabinet);
  assert.equal(player.isHiddenInCabinet, false);
});

test('Generated props, interactables, hazards, and patrols remain non-overlapping', () => {
  for (const tier of ['tier_1', 'tier_2', 'tier_3', 'tier_4']) {
    const email = generateProceduralEmail(81237, 'financial', 1, tier);
    const map = generateMissionMap(email);
    assert.equal(validateMissionMap(map).valid, true);
    for (const floor of map.floors) {
      const occupied = new Set();
      for (const prop of floor.props) {
        occupied.add(`${prop.tx},${prop.ty}`);
        if (prop.exterior) {
          assert.equal(floor.tiles[prop.ty]?.[prop.tx], 'sidewalk');
          assert.equal(isBlockingProp(prop), false);
        }
      }
      for (const item of floor.interactables) {
        assert.equal(occupied.has(`${item.tx},${item.ty}`), false);
        if (item.kind === 'hiding_curtain') {
          const besideWall = [
            floor.tiles[item.ty - 1]?.[item.tx],
            floor.tiles[item.ty + 1]?.[item.tx],
            floor.tiles[item.ty]?.[item.tx - 1],
            floor.tiles[item.ty]?.[item.tx + 1],
          ].includes('wall');
          assert.equal(besideWall, true);
        }
      }
      for (const hazard of floor.hazards) {
        if (hazard.kind !== 'camera') {
          assert.equal(occupied.has(`${hazard.tx},${hazard.ty}`), false);
        }
      }
    }
  }
});

test('Furniture silhouettes are solid and cannot be walked through', () => {
  for (const kind of ['desk', 'bookshelf', 'cabinet', 'plant', 'lamp', 'sofa']) {
    assert.equal(isBlockingProp({ kind }), true);
  }
  const floor = {
    props: [{ tx: 2, ty: 2, kind: 'desk' }],
    interactables: [{ tx: 3, ty: 3, kind: 'hiding_cabinet', completed: false }],
  };
  assert.equal(isFloorTileBlocked(floor, 2, 2), true);
  assert.equal(isFloorTileBlocked(floor, 3, 3), true);
  assert.equal(
    isBlockingProp({ kind: 'lamp', blocksMovement: false, exterior: true }),
    false
  );
});

test('Continuous camera exposure raises one alarm per visit', () => {
  let alarmCount = 0;
  const floor = {
    blackoutTimer: 0,
    tiles: Array.from({ length: 3 }, () => Array(5).fill('floor_wood')),
    alarmsDisabled: false,
    hazards: [{
      kind: 'camera',
      tx: 0,
      ty: 1,
      angle: 0,
      baseAngle: 0,
      sweepArc: 0,
      range: 120,
      phase: 0,
      active: true,
      disabledTimer: 0,
      triggerCooldown: 0,
      spotProgress: 0,
      lensX: 16,
      lensY: 48,
    }],
  };
  const player = { x: 80, y: 48, inSmoke: false, isHiddenInCabinet: false };
  const hooks = {
    getCurrentFloor: () => floor,
    getPlayer: () => player,
    getMode: () => 'playing',
    getElapsedTime: () => 0,
    getSkillMods: () => ({ enemyNoticeDistMult: 1 }),
    addNotoriety() {},
    addFloatText() {},
    setBanner() {},
    damagePlayer() {},
    emitNoise() {},
    triggerAlarm() { alarmCount++; },
  };
  updateHazardsSystem(hooks, 0.65);
  assert.equal(alarmCount, 1);
  updateHazardsSystem(hooks, 6);
  assert.equal(alarmCount, 1);
  player.x = 500;
  updateHazardsSystem(hooks, 1);
  player.x = 80;
  updateHazardsSystem(hooks, 0.65);
  assert.equal(alarmCount, 2);
});

test('All primary completion paths require four Vault Keys', () => {
  const primary = {
    id: 'primary',
    kind: 'loot_case',
    tx: 1,
    ty: 1,
    label: 'Test Target',
    value: 400,
    isPrimary: true,
    completed: false,
  };
  const floor = {
    interactables: [primary],
    enemies: [],
    blackoutTimer: 0,
  };
  const engine = {
    player: { collectedVaultKeys: [] },
    getCurrentFloor: () => floor,
    setBanner() {},
    telemetry: {},
    addFloatText() {},
  };
  assert.equal(resolveCompletedInteractable(engine, primary), false);
  assert.equal(primary.completed, false);
  assert.equal(engine.carriedLoot, undefined);
});

test('Interactions do not reach through opaque walls', () => {
  const floor = {
    tiles: [
      ['floor_wood', 'wall', 'floor_wood'],
      ['floor_wood', 'wall', 'floor_wood'],
      ['floor_wood', 'wall', 'floor_wood'],
    ],
    interactables: [
      {
        id: 'safe',
        kind: 'safe',
        tx: 2,
        ty: 1,
        completed: false,
      },
    ],
  };
  const player = { x: 16, y: 48 };
  assert.equal(findNearbyInteractable(floor, player, 54), null);
});

test('Restored repeat checkpoints preserve reduced XP classification', () => {
  const progression = createInitialProgression();
  progression.goals.completedMissionSeeds = [727];
  const engine = {
    currentEmail: { ...progression.emails[0], seed: 727 },
    map: generateMissionMap({
      ...progression.emails[0],
      seed: 727,
    }),
    floorIndex: 0,
    player: { x: 16, y: 16 },
    equippedLoadout: [...progression.equippedLoadout],
    gadgetCounts: { ...progression.gadgetStock },
    telemetry: {},
    intelOwned: new Set(),
    seenAlertIds: new Set(),
    decoys: [],
    smokes: [],
  };
  const checkpoint = createMissionSnapshot(engine, 'manual');
  const restored = {
    renderer: { invalidateCache() {} },
    setBanner() {},
    pushHud() {},
  };
  restoreMissionSnapshot(restored, checkpoint, progression);
  assert.equal(restored.isRepeatSeed, true);
});

test('Transient VFX remain bounded during repeated loud actions', () => {
  const engine = {
    map: { floors: [] },
    floorIndex: 0,
    particles: [],
    ripples: [],
    skillMods: { footstepNoiseMult: 1 },
    getCurrentFloor: () => ({
      tiles: [['floor_wood']],
      enemies: [],
    }),
  };
  for (let i = 0; i < 100; i++) {
    emitNoiseEvent(engine, 16, 16, 'gunshot');
  }
  spawnBurstParticles(engine.particles, 16, 16, 400, '#fff', 100, 2);
  assert.ok(engine.ripples.length <= 14);
  assert.ok(engine.ripples.filter((ripple) => ripple.source === 'gunshot').length <= 2);
  assert.ok(engine.particles.length <= 160);
});

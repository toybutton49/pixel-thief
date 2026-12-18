import assert from 'node:assert/strict';
import test from 'node:test';
import { getAssetRule } from '../../src/game/data/assetRules.js';
import { GAME_CONFIG } from '../../src/game/data/gameConfig.js';
import {
  DEFAULT_SETTINGS,
  generateProceduralEmail,
} from '../../src/game/data/gameData.js';
import { updateAutomaticInteractions } from '../../src/game/engine/automaticInteractions.js';
import { resolvePrimaryInteraction } from '../../src/game/engine/interactionResolver.js';
import { stepEnemyMovement } from '../../src/game/engine/npcMovement.js';
import {
  drawInteractablesAndPickups,
} from '../../src/game/engine/renderWorld.js';
import {
  handlePrimaryInteract,
  resolveCompletedInteractable,
} from '../../src/game/engine/simInteract.js';
import { HeistSimulationEngine } from '../../src/game/engine/simulation.js';
import {
  createInitialPlayer,
  updatePlayerMovement,
} from '../../src/game/engine/simPlayer.js';
import {
  buildClippedConePoints,
  getNpcVisionPalette,
} from '../../src/game/engine/visionRendering.js';
import { getAssetCollisionBounds } from '../../src/game/world/astar.js';
import { generateMissionMap } from '../../src/game/world/mapGenerator.js';
import { validateMissionMap } from '../../src/game/world/mapValidator.js';
import { hasIrregularFootprint } from '../../src/game/world/irregularFootprint.js';
import { isWallTile } from '../../src/game/data/tileMaterials.js';

test('Sprint exhaustion does not stutter between running and walking at zero stamina', () => {
  const floor = {
    width: 12,
    height: 12,
    tiles: Array.from({ length: 12 }, () => Array(12).fill('floor_wood')),
    props: [],
    interactables: [],
    enemies: [],
    stairs: [],
    doorAnims: {},
  };
  const player = createInitialPlayer(96, 96, 45, 0, 0);
  player.stamina = 0;
  player.sprintExhausted = true;
  const engine = {
    player,
    skillMods: { moveSpeedMult: 1 },
    smokes: [],
    getCurrentFloor: () => floor,
    emitNoise() {},
    addFloatText() {},
  };

  updatePlayerMovement(engine, 1, 0, true, 0.05);
  assert.equal(player.movementState, 'walking');
  assert.equal(player.sprintExhausted, true);
  assert.ok(player.stamina > 0);

  for (let step = 0; step < 20; step++) {
    updatePlayerMovement(engine, 0, 0, false, 0.05);
  }
  updatePlayerMovement(engine, 0, 0, false, 0.05);
  updatePlayerMovement(engine, 1, 0, true, 0.05);
  assert.equal(player.sprintExhausted, false);
  assert.equal(player.movementState, 'running');
});

test('Cash and keycards auto-collect while vault keys require an E interaction', () => {
  for (const target of [
    { field: 'cashPickups', pickup: { id: 'cash', x: 48, y: 48, value: 40, kind: 'bill_stack' } },
    { field: 'keycardPickups', pickup: { id: 'card', x: 48, y: 48 } },
    {
      field: 'vaultKeyPickups',
      pickup: {
        id: 'key',
        keyId: 'amber',
        name: 'Amber Vault Key',
        shortName: 'Amber Key',
        color: '#FBBF24',
        x: 48,
        y: 48,
      },
    },
  ]) {
    const pickup = { ...target.pickup, collected: false };
    const floor = {
      width: 4,
      height: 4,
      tiles: Array.from({ length: 4 }, () => Array(4).fill('floor_wood')),
      props: [],
      interactables: [],
      cashPickups: target.field === 'cashPickups' ? [pickup] : [],
      keycardPickups: target.field === 'keycardPickups' ? [pickup] : [],
      vaultKeyPickups: target.field === 'vaultKeyPickups' ? [pickup] : [],
      stairs: [],
      enemies: [],
    };
    const engine = {
      player: {
        x: 48,
        y: 48,
        hasKeycard: false,
        collectedVaultKeys: [],
        isHiddenInCabinet: false,
        carryingBodyId: null,
      },
      looseCashPicked: 0,
      settings: DEFAULT_SETTINGS,
      inputScheme: 'keyboard',
      map: { extractionZone: [] },
      floorIndex: 0,
      gadgetCounts: {},
      equippedLoadout: [],
      getCurrentFloor: () => floor,
      addFloatText() {},
      spawnParticles() {},
      setBanner() {},
    };

    if (target.field === 'vaultKeyPickups') {
      assert.equal(updateAutomaticInteractions(engine), false);
      assert.equal(pickup.collected, false);
      assert.equal(resolvePrimaryInteraction(engine)?.type, 'pickup');
      handlePrimaryInteract(engine);
      assert.deepEqual(engine.player.collectedVaultKeys, ['amber']);
    } else {
      assert.equal(updateAutomaticInteractions(engine), true);
      assert.equal(pickup.collected, true);
      if (target.field === 'keycardPickups') assert.equal(engine.player.hasKeycard, true);
    }
  }
});

test('Automatic doors no longer create interaction prompts', () => {
  const floor = {
    width: 3,
    height: 3,
    tiles: [
      ['wall', 'door_open', 'wall'],
      ['floor_wood', 'floor_wood', 'floor_wood'],
      ['floor_wood', 'floor_wood', 'floor_wood'],
    ],
    props: [],
    interactables: [],
    cashPickups: [],
    keycardPickups: [],
    vaultKeyPickups: [],
    stairs: [],
    enemies: [],
  };
  const engine = {
    player: {
      x: 48,
      y: 48,
      isHiddenInCabinet: false,
      collectedVaultKeys: [],
    },
    settings: DEFAULT_SETTINGS,
    inputScheme: 'keyboard',
    map: { extractionZone: [] },
    floorIndex: 0,
    getCurrentFloor: () => floor,
  };
  assert.equal(resolvePrimaryInteraction(engine), null);
});

test('Asset collision padding is smaller than its rendered tile', () => {
  const desk = { tx: 4, ty: 3, kind: 'desk' };
  const bounds = getAssetCollisionBounds(desk);
  const width = bounds.right - bounds.left;
  const height = bounds.bottom - bounds.top;
  assert.ok(width < 32);
  assert.ok(height < 32);
  assert.ok(width > GAME_CONFIG.player.collisionRadius * 2);
});

test('NPC vision is yellow until first detection and turns progressively red', () => {
  const unseen = getNpcVisionPalette(false, 0);
  const lowAlert = getNpcVisionPalette(true, 5);
  const highAlert = getNpcVisionPalette(true, 95);
  assert.ok(unseen.inner.includes('250, 204, 21'));
  assert.notEqual(lowAlert.inner, unseen.inner);
  assert.notEqual(highAlert.inner, lowAlert.inner);
  assert.ok(highAlert.inner.includes('133'));

  const tiles = Array.from({ length: 6 }, () => Array(6).fill('floor_wood'));
  const points = buildClippedConePoints(
    tiles,
    { x: 96, y: 96 },
    0,
    0.5,
    64
  );
  assert.equal(points.length, GAME_CONFIG.stealth.visionRayCount + 1);
});

test('NPC patrol movement accelerates and turns smoothly instead of snapping', () => {
  const floor = {
    width: 6,
    height: 3,
    tiles: Array.from({ length: 3 }, () => Array(6).fill('floor_wood')),
    props: [],
    interactables: [],
    enemies: [],
    doorAnims: {},
  };
  const enemy = {
    x: 48,
    y: 48,
    vx: 0,
    vy: 0,
    facing: Math.PI,
    path: [{ tx: 3, ty: 1 }, { tx: 4, ty: 1 }],
    pathGoalKey: '4,1',
    pathRecalcTimer: 2,
    roamGoal: { tx: 4, ty: 1 },
    investigateTarget: null,
    alertState: 'unaware',
    patrolPoints: [],
    patrolIndex: 0,
    walkCycle: 0,
    waitTimer: 2,
    scanSweepDir: 1,
  };
  const originalFacing = enemy.facing;
  stepEnemyMovement(floor, enemy, enemy.roamGoal, 32, 0.1);
  assert.ok(Math.hypot(enemy.x - 48, enemy.y - 48) < 4);
  assert.ok(Math.abs(enemy.facing - originalFacing) < 1);
  assert.ok(enemy.vx > 0 && enemy.vx < 32);
});

test('Floor transitions preserve props, loot, enemies, and completed interactions', () => {
  const cash = { id: 'cash', collected: true };
  const prop = { id: 'desk', kind: 'desk', tx: 1, ty: 1 };
  const completed = { id: 'safe', kind: 'safe', completed: true, tx: 2, ty: 2 };
  const first = {
    name: 'Ground',
    tiles: [['floor_wood']],
    doorAnims: {},
    props: [prop],
    cashPickups: [cash],
    interactables: [completed],
    enemies: [{ id: 'guard', x: 80 }],
  };
  const second = {
    name: 'Upper',
    tiles: Array.from({ length: 8 }, () => Array(8).fill('floor_wood')),
    doorAnims: {},
    props: [],
    cashPickups: [],
    interactables: [],
    enemies: [],
  };
  const engine = {
    map: { floors: [first, second] },
    floorIndex: 0,
    player: { x: 16, y: 16, vx: 2, vy: 2 },
    decoys: [],
    smokes: [],
    projectiles: [],
    ripples: [],
    getCurrentFloor() { return this.map.floors[this.floorIndex]; },
    setBanner() {},
    pushHud() {},
    requestMissionCheckpoint() {},
  };

  HeistSimulationEngine.prototype.switchFloor.call(engine, 1, 5, 6);
  assert.strictEqual(engine.map.floors[0], first);
  assert.strictEqual(first.props[0], prop);
  assert.strictEqual(first.cashPickups[0], cash);
  assert.strictEqual(first.interactables[0], completed);
  assert.equal(cash.collected, true);
  assert.equal(completed.completed, true);
  assert.equal(first.enemies[0].x, 80);
});

test('Asset rules keep breaker effects timed and alarm cuts mission-wide', () => {
  const fuse = { id: 'fuse', kind: 'fuse_box', tx: 1, ty: 1, value: 0 };
  const alarm = { id: 'alarm', kind: 'alarm_panel', tx: 2, ty: 2, value: 0 };
  const floor = {
    code: '1F',
    tiles: Array.from({ length: 4 }, () => Array(4).fill('floor_wood')),
    interactables: [fuse, alarm],
    hazards: [],
    blackoutTimer: 0,
    alarmsDisabled: false,
    navigationTiles: null,
  };
  const upper = { ...floor, interactables: [], alarmsDisabled: false, code: '2F' };
  const engine = {
    map: { floors: [floor, upper] },
    player: { collectedVaultKeys: [] },
    telemetry: { securityDevicesDisabled: 0, sideActivitiesDone: 0, alarmsSabotaged: false },
    getCurrentFloor: () => floor,
    addFloatText() {},
    emitNoise() {},
    setBanner() {},
    spawnParticles() {},
  };

  resolveCompletedInteractable(engine, fuse);
  assert.equal(fuse.completed, false);
  assert.equal(floor.blackoutTimer, GAME_CONFIG.security.blackoutDurationSec);

  resolveCompletedInteractable(engine, alarm);
  assert.equal(alarm.completed, true);
  assert.equal(floor.alarmsDisabled, true);
  assert.equal(upper.alarmsDisabled, true);
});

test('Generated locations are larger and always contain a reachable primary target', () => {
  const email = generateProceduralEmail(78231, 'financial', 4, 'tier_4');
  const map = generateMissionMap(email);
  assert.equal(map.floors[0].width, GAME_CONFIG.map.width);
  assert.equal(map.floors[0].height, GAME_CONFIG.map.height);
  const primaryFloor = map.floors.find((floor) =>
    floor.interactables.some((item) => item.isPrimary)
  );
  assert.ok(primaryFloor);
  assert.equal(
    map.floors
      .flatMap((floor) => floor.interactables)
      .filter((item) => item.isPrimary).length,
    1
  );
  const originalPixelKinds = new Set([
    'server_rack',
    'file_cart',
    'reception_bench',
    'bar_cart',
  ]);
  assert.ok(
    map.floors.every((floor) =>
      floor.props.some((prop) => originalPixelKinds.has(prop.kind))
    )
  );
  assert.equal(validateMissionMap(map).valid, true);
});

test('Security assets expose explicit lifetimes for debugging', () => {
  assert.equal(getAssetRule('fuse_box').effectLifetime, 'timed');
  assert.equal(getAssetRule('alarm_panel').effectLifetime, 'mission');
  assert.equal(getAssetRule('cctv_terminal').effectLifetime, 'mission');
});

test('The main vault remains hidden until the fourth manual key is collected', () => {
  const target = {
    id: 'primary',
    kind: 'safe',
    tx: 2,
    ty: 2,
    isPrimary: true,
    completed: false,
    label: 'Main Vault',
  };
  const key = {
    id: 'key_4',
    keyId: 'crimson',
    name: 'Crimson Vault Key',
    shortName: 'Crimson Key',
    color: '#EF4444',
    x: 48,
    y: 48,
    collected: false,
  };
  const floor = {
    width: 5,
    height: 5,
    tiles: Array.from({ length: 5 }, () => Array(5).fill('floor_wood')),
    props: [],
    interactables: [target],
    cashPickups: [],
    keycardPickups: [],
    vaultKeyPickups: [key],
    stairs: [],
    enemies: [],
  };
  let isRevealed = false;
  let primaryDraws = 0;
  const safeSprite = { primary: true };
  const keySprite = { primary: false, width: 32, height: 32 };
  const engine = {
    player: {
      x: 48,
      y: 48,
      collectedVaultKeys: ['amber', 'cyan', 'emerald'],
      vaultRevealed: false,
      isHiddenInCabinet: false,
      carryingBodyId: null,
    },
    settings: DEFAULT_SETTINGS,
    inputScheme: 'keyboard',
    map: { extractionZone: [] },
    floorIndex: 0,
    gadgetCounts: {},
    equippedLoadout: [],
    vaultRevealNoticeTimer: 0,
    isPrimaryComplete: () => false,
    isPrimaryVaultRevealed() {
      return isRevealed || this.player.vaultRevealed;
    },
    getCurrentFloor: () => floor,
    addFloatText() {},
    spawnParticles() {},
    setBanner() {},
  };
  const hooks = {
    getMode: () => 'playing',
    getPlayer: () => engine.player,
    getSettings: () => DEFAULT_SETTINGS,
    getInputScheme: () => 'keyboard',
    isPrimaryVaultRevealed: () => engine.isPrimaryVaultRevealed(),
    findNearbyInteractable: () => null,
  };
  const context = {
    drawImage(sprite) { if (sprite?.primary) primaryDraws++; },
    save() {},
    restore() {},
    beginPath() {},
    arc() {},
    stroke() {},
    strokeRect() {},
    fillRect() {},
    fillText() {},
  };

  drawInteractablesAndPickups(
    context,
    {
      props: { safe: safeSprite },
      cashSprites: {},
      keycardSprite: keySprite,
      vaultKeySprites: { crimson: keySprite },
    },
    floor,
    hooks,
    {},
    0
  );
  assert.equal(primaryDraws, 0);
  assert.equal(resolvePrimaryInteraction(engine)?.type, 'pickup');

  handlePrimaryInteract(engine);
  assert.equal(engine.player.vaultRevealed, true);
  assert.ok(engine.vaultRevealNoticeTimer > 0);
  isRevealed = true;
  drawInteractablesAndPickups(
    context,
    {
      props: { safe: safeSprite },
      cashSprites: {},
      keycardSprite: keySprite,
      vaultKeySprites: { crimson: keySprite },
    },
    floor,
    hooks,
    {},
    0
  );
  assert.ok(primaryDraws > 0);
});

test('Generated maps use brick, smooth walls, and multiple floor materials', () => {
  const email = generateProceduralEmail(44556, 'financial', 2, 'tier_3');
  const map = generateMissionMap(email);
  const tiles = map.floors.flatMap((floor) => floor.tiles.flat());
  assert.ok(tiles.includes('wall_brick'));
  assert.ok(tiles.includes('wall_smooth'));
  assert.ok(tiles.includes('floor_tile'));
  assert.ok(
    tiles.some((tile) => tile === 'floor_marble' || tile === 'floor_carpet')
  );
  for (const floor of map.floors) {
    assert.ok(
      floor.interactables
        .filter((item) => item.kind === 'alarm_panel' || item.kind === 'fuse_box')
        .every((item) => isWallTile(floor.tiles[item.ty][item.tx]))
    );
  }
});

test('Generated venue silhouettes are irregular and preserve valid connectivity', () => {
  const email = generateProceduralEmail(55667, 'suburbs', 3, 'tier_4');
  const map = generateMissionMap(email);
  assert.ok(map.footprintProfile);
  assert.ok(map.floors.every(hasIrregularFootprint));
  assert.equal(validateMissionMap(map).valid, true);
});

test('Collectibles and actors render at normalized world-relative scales', () => {
  assert.ok(GAME_CONFIG.rendering.pickupScale < 0.75);
  assert.ok(GAME_CONFIG.rendering.actorScale >= 0.8);
  assert.ok(GAME_CONFIG.rendering.actorScale > GAME_CONFIG.rendering.pickupScale);
});

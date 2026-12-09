import assert from 'node:assert/strict';
import test from 'node:test';
import { GAME_CONFIG } from '../../src/game/data/gameConfig.js';
import { updateEnemiesSystem } from '../../src/game/engine/aiSystem.js';
import { stepEnemyMovement } from '../../src/game/engine/npcMovement.js';
import { handlePrimaryAttack } from '../../src/game/engine/simCombat.js';

function createEngine(enemy, playerPatch = {}) {
  const floor = {
    tiles: Array.from({ length: 4 }, () => Array(4).fill('floor_tile')),
    props: [],
    interactables: [],
    enemies: [enemy],
    hazards: [],
    bloodDecals: [],
    cashPickups: [],
    keycardPickups: [],
    vaultKeyPickups: [],
  };
  return {
    floor,
    player: {
      x: 48,
      y: 48,
      facing: 0,
      weaponState: 'unarmed',
      attackCooldown: 0,
      isHiddenInCabinet: false,
      ...playerPatch,
    },
    floorIndex: 0,
    telemetry: {
      bloodSpilled: 0,
      enemiesNeutralized: 0,
    },
    madmanMods: { damageMult: 1 },
    projectiles: [],
    particles: [],
    ripples: [],
    floatTexts: [],
    recentLoudActionTimer: 0,
    getCurrentFloor() { return this.floor; },
    addFloatText() {},
    spawnParticles() {},
    emitNoise() {},
    setBanner() {},
    authorizeLethalForce() {},
  };
}

test('Melee attacks only damage targets in the facing arc', () => {
  const enemy = {
    id: 'guard',
    x: 72,
    y: 48,
    hp: 45,
    isDown: false,
    alertState: 'unaware',
    facing: 0,
  };
  const engine = createEngine(enemy, { facing: Math.PI });
  handlePrimaryAttack(engine);
  assert.equal(enemy.hp, 45);
  assert.equal(enemy.isDown, false);
});

test('Knife backstabs require the player to be behind the target', () => {
  const enemy = {
    id: 'guard',
    x: 72,
    y: 48,
    hp: 100,
    maxHp: 100,
    isDown: false,
    alertState: 'unaware',
    facing: 0,
    carriesKeycard: false,
    archetype: 'guard',
  };
  const engine = createEngine(enemy, { weaponState: 'knife', facing: 0 });
  handlePrimaryAttack(engine);
  assert.equal(enemy.isDown, true);
  assert.equal(engine.telemetry.enemiesNeutralized, 1);
  assert.equal(engine.telemetry.bloodSpilled, 1);
});

test('Silent dart knockouts wake after their configured duration', () => {
  const enemy = {
    id: 'guard',
    x: 80,
    y: 80,
    hp: 45,
    maxHp: 45,
    isDown: true,
    koTimer: 0.01,
    temporaryKnockout: true,
    hitFlashTimer: 0,
    attackCooldown: 0,
    carriedByPlayer: false,
    isConcealed: false,
    alertState: 'unaware',
    suspicion: 0,
  };
  const floor = {
    enemies: [enemy],
    blackoutTimer: 0,
    bloodDecals: [],
  };
  const player = {
    isCrouching: false,
    isHiddenInCabinet: false,
    hiddenCompromised: false,
    inSmoke: false,
    inShadow: false,
    weaponState: 'unarmed',
    movementState: 'standing',
    recentLoudActionTimer: 0,
    arrestProgress: 0,
  };
  const hooks = {
    getCurrentFloor: () => floor,
    getPlayer: () => player,
    getSkillMods: () => ({ enemyNoticeDistMult: 1 }),
    getMadmanMods: () => ({}),
    getNotorietyTier: () => 0,
    addFloatText() {},
  };

  updateEnemiesSystem(hooks, 0.02);
  assert.equal(enemy.isDown, false);
  assert.equal(enemy.temporaryKnockout, false);
  assert.equal(enemy.alertState, 'suspicious');
});

test('NPCs that spot the player pursue the live player position', () => {
  const floor = {
    width: 5,
    height: 3,
    tiles: Array.from({ length: 3 }, () => Array(5).fill('floor_tile')),
    props: [],
    interactables: [],
    bloodDecals: [],
    enemies: [],
    blackoutTimer: 0,
    doorAnims: {},
  };
  const enemy = {
    id: 'pursuer',
    archetype: 'guard',
    name: 'Guard Pursuer',
    x: 48,
    y: 48,
    vx: 0,
    vy: 0,
    facing: 0,
    hp: 45,
    maxHp: 45,
    speed: 32,
    visionRange: 150,
    visionHalfAngle: 1,
    alertState: 'unaware',
    suspicion: 0.34,
    aggro: 0,
    patrolPoints: [{ tx: 4, ty: 2 }],
    patrolIndex: 0,
    path: [],
    pathRecalcTimer: 0,
    pathGoalKey: null,
    roamGoal: null,
    investigateTarget: null,
    investigateTimer: 0,
    stunTimer: 0,
    koTimer: 0,
    isDown: false,
    hitFlashTimer: 0,
    attackCooldown: 0,
    attackWindup: 0,
    attackTelegraphTarget: null,
    walkCycle: 0,
    waitTimer: 1,
    scanSweepDir: 1,
  };
  floor.enemies.push(enemy);
  const player = {
    x: 112,
    y: 48,
    isCrouching: false,
    isHiddenInCabinet: false,
    hiddenCompromised: false,
    inSmoke: false,
    inShadow: false,
    weaponState: 'unarmed',
    movementState: 'standing',
    recentLoudActionTimer: 0,
    arrestProgress: 0,
    beingArrestedBy: null,
  };
  const hooks = {
    getCurrentFloor: () => floor,
    getPlayer: () => player,
    getSkillMods: () => ({ enemyNoticeDistMult: 1 }),
    getMadmanMods: () => ({ detectSpeedMult: 1, enemySpeedMult: 1 }),
    getNotorietyTier: () => 0,
    isLethalAuthorized: () => false,
    recordUniqueAlert() {},
    addFloatText() {},
    addNotoriety() {},
  };

  updateEnemiesSystem(hooks, 0.1);
  assert.equal(enemy.alertState, 'suspicious');
  assert.deepEqual(enemy.investigateTarget, { x: player.x, y: player.y });
  assert.ok(enemy.x > 48, 'The spotting NPC must advance toward the player');
});

test('NPC path smoothing cannot cross a blocked next tile', () => {
  const floor = {
    width: 5,
    height: 3,
    tiles: Array.from({ length: 3 }, () => Array(5).fill('floor_tile')),
    props: [],
    interactables: [],
    enemies: [],
    doorAnims: {},
  };
  floor.tiles[1][2] = 'wall_brick';
  const enemy = {
    x: 48,
    y: 48,
    vx: 0,
    vy: 0,
    facing: 0,
    path: [{ tx: 2, ty: 1 }],
    pathGoalKey: '2,1',
    pathRecalcTimer: 1,
    roamGoal: { tx: 2, ty: 1 },
    investigateTarget: null,
    alertState: 'unaware',
    patrolPoints: [],
    patrolIndex: 0,
    walkCycle: 0,
    waitTimer: 1,
    scanSweepDir: 1,
  };
  for (let step = 0; step < 20; step++) {
    stepEnemyMovement(floor, enemy, enemy.roamGoal, GAME_CONFIG.enemies.guard.speed, 0.1);
  }
  assert.ok(enemy.x < 64);
  assert.equal(enemy.y, 48);
  assert.equal(enemy.vx, 0);
  assert.equal(enemy.vy, 0);
});

test('A visible guard reaches full arrest alert in two seconds', () => {
  const guard = {
    id: 'guard',
    archetype: 'guard',
    name: 'Response Guard',
    x: 48,
    y: 48,
    vx: 0,
    vy: 0,
    facing: 0,
    hp: 45,
    maxHp: 45,
    speed: 32,
    visionRange: 160,
    visionHalfAngle: 0.8,
    alertState: 'unaware',
    suspicion: 0,
    aggro: 0,
    patrolPoints: [{ tx: 3, ty: 1 }],
    patrolIndex: 0,
    path: [],
    pathRecalcTimer: 0,
    pathGoalKey: null,
    roamGoal: null,
    investigateTarget: null,
    investigateTimer: 0,
    stunTimer: 0,
    koTimer: 0,
    isDown: false,
    hitFlashTimer: 0,
    attackCooldown: 0,
    attackWindup: 0,
    attackTelegraphTarget: null,
    walkCycle: 0,
    waitTimer: 1,
    scanSweepDir: 1,
  };
  const floor = {
    tiles: Array.from({ length: 3 }, () => Array(5).fill('floor_tile')),
    props: [],
    interactables: [],
    bloodDecals: [],
    enemies: [guard],
    blackoutTimer: 0,
    doorAnims: {},
  };
  const player = {
    x: 112,
    y: 48,
    isCrouching: false,
    isHiddenInCabinet: false,
    hiddenCompromised: false,
    inSmoke: false,
    inShadow: false,
    weaponState: 'unarmed',
    movementState: 'standing',
    recentLoudActionTimer: 0,
    arrestProgress: 0,
    beingArrestedBy: null,
  };
  const hooks = {
    getCurrentFloor: () => floor,
    getPlayer: () => player,
    getSkillMods: () => ({ enemyNoticeDistMult: 1 }),
    getMadmanMods: () => ({
      detectSpeedMult: 1,
      startingAggro: 0,
      aggroRateMult: 1,
      tier: 'balanced',
    }),
    getNotorietyTier: () => 0,
    isLethalAuthorized: () => false,
    recordUniqueAlert() {},
    addFloatText() {},
    addNotoriety() {},
    emitNoise() {},
    arrestPlayer() {},
  };

  updateEnemiesSystem(hooks, GAME_CONFIG.combat.guardFullAlertSec);
  assert.equal(guard.alertState, 'combat');
  assert.equal(guard.aggro, 1);
});

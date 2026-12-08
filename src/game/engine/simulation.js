import { gameEventBus } from '../core/eventBus.js';
import { GAME_CONFIG } from '../data/gameConfig.js';
import {
  DEFAULT_SETTINGS,
  PISTOL_MAG_SIZE,
  TILE_SIZE,
  createInitialEmails,
} from '../data/gameData.js';
import {
  evaluateMadmanProfile,
  evaluateSkillModifiers,
} from '../mechanics/rules.js';
import { getSpriteBank } from '../sprites/spriteAtlas.js';
import { generateMissionMap } from '../world/mapGenerator.js';
import { updateEnemiesSystem } from './aiSystem.js';
import { soundEngine } from './audio.js';
import {
  createMissionSnapshot,
  restoreMissionSnapshot,
} from './checkpointSystem.js';
import { updateHazardsSystem } from './hazardSystem.js';
import {
  beginEngineOutroExfil,
  createIntroCinematic,
  skipEngineIntro,
  updateEngineCinematic,
} from './missionCinematics.js';
import { HeistRenderer } from './renderer.js';
import { handlePrimaryAttack, updateProjectilesAndGadgets, useSelectedGadget } from './simCombat.js';
import {
  clampCameraToMap,
  createEmptyTelemetry,
  createSubsystemHooks,
  emitNoiseEvent,
  spawnBurstParticles,
  updateVfxLists,
} from './simHelpers.js';
import { buildHudSnapshot, buildMissionSummary } from './simHudBuilder.js';
import { createInputController } from './simInput.js';
import {
  handlePrimaryInteract,
  triggerTimingHit,
  updateActiveTiming,
} from './simInteract.js';
import {
  createInitialPlayer,
  updatePlayerMovement,
} from './simPlayer.js';

export class HeistSimulationEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;
    this.renderer = new HeistRenderer();
    this.sprites = getSpriteBank(() => this.renderer.invalidateCache());
    this.settings = { ...DEFAULT_SETTINGS };
    this.debugFlags = { enabled: false };

    this.mode = 'title';
    this.inputScheme = 'keyboard';
    this.map = null;
    this.floorIndex = 0;
    this.elapsedTime = 0;
    this.viewWidth = canvas.width || 1280;
    this.viewHeight = canvas.height || 720;
    this.camX = 480;
    this.camY = 360;
    this.zoom = 2.65;
    this.trauma = 0;

    this.player = createInitialPlayer(192, 608, GAME_CONFIG.player.baseHp, 0, 0);
    this.skillMods = evaluateSkillModifiers([]);
    this.madmanMods = evaluateMadmanProfile(GAME_CONFIG.economy.startingMadmanScore);
    this.prevOverallMadmanScore = GAME_CONFIG.economy.startingMadmanScore;
    this.prevMadmanHistoryCount = 0;
    this.isRepeatSeed = false;

    this.equippedLoadout = ['combat_knife', 'lockpick', 'decoy'];
    this.selectedSlotIndex = 0;
    this.gadgetCounts = { lockpick: 2, decoy: 1 };
    this.intelOwned = new Set();
    this.suppressorEquipped = false;

    this.notoriety = 0;
    this.carriedLoot = 0;
    this.looseCashPicked = 0;
    this.bannerText = ''; this.bannerTimer = 0;
    this.cinematic = null; this.lethalAuthorized = false; this.defeatReason = null;
    this.activeTiming = null; this.activeTimingTarget = null;
    this.seenAlertIds = new Set();
    this.telemetry = createEmptyTelemetry();
    this.decoys = []; this.smokes = []; this.projectiles = [];
    this.ripples = []; this.particles = []; this.floatTexts = [];
    this.hudSyncTimer = 0; this.lastFrameTs = 0; this.rafId = null;
    this.checkpointTimer = 30;
    this.currentEmail = null;
    this.lastCheckpointAt = null;
    this.lastCheckpointKind = null;
    this.uiInputOnly = false;
    this.overviewMapOpen = false;

    this.input = createInputController(this);
    this.hooks = createSubsystemHooks(this);
    this.enterTitleShowcase();
    this.startLoop();
  }

  getCurrentFloor() {
    if (!this.map) return null;
    return this.map.floors[this.floorIndex] || this.map.floors[0];
  }

  isSuppressorAttached() {
    return this.suppressorEquipped && this.equippedLoadout.includes('pistol_9mm');
  }

  isPrimaryComplete() {
    if (!this.map) return false;
    return this.map.floors.some((f) => f.interactables.some((i) => i.isPrimary && i.completed));
  }

  isSideComplete() {
    if (!this.map) return false;
    return this.map.floors.some((f) => f.interactables.some((i) => i.isSideObjective && i.completed));
  }
  setSettings(next) {
    this.settings = { ...this.settings, ...next };
    soundEngine.setMasterVolume(this.settings.masterVolume);
    soundEngine.setMuted(this.settings.muted);
    this.pushHud();
  }

  setInputScheme(scheme) {
    if (this.settings.controlPrompts === 'keyboard') {
      this.inputScheme = 'keyboard';
    } else if (this.settings.controlPrompts === 'gamepad') {
      this.inputScheme = 'gamepad';
    } else {
      this.inputScheme = scheme;
    }
  }

  resize(width, height) {
    this.viewWidth = Math.max(320, Math.round(width));
    this.viewHeight = Math.max(240, Math.round(height));
    this.canvas.width = this.viewWidth;
    this.canvas.height = this.viewHeight;
    this.zoom = Math.max(2.35, Math.min(3.05, this.viewWidth / 520));
  }

  enterTitleShowcase() {
    this.mode = 'title';
    this.overviewMapOpen = false;
    const sample = createInitialEmails()[0];
    this.map = generateMissionMap(sample, {});
    this.floorIndex = 0;
    this.renderer.invalidateCache();
    this.camX = 480;
    this.camY = 340;
    this.pushHud();
  }

  startMission({ email, progression, purchasedIntel = {} }) {
    this.currentEmail = { ...email };
    this.overviewMapOpen = false;
    this.skillMods = evaluateSkillModifiers(progression.unlockedSkills || []);
    this.prevOverallMadmanScore = progression.overallMadmanScore ?? GAME_CONFIG.economy.startingMadmanScore;
    this.prevMadmanHistoryCount = progression.madmanHistoryCount ?? 0;
    this.madmanMods = evaluateMadmanProfile(this.prevOverallMadmanScore);
    const completedSeeds = progression.goals?.completedMissionSeeds || [];
    this.isRepeatSeed = completedSeeds.includes(email.seed);
    this.intelOwned = new Set(Object.entries(purchasedIntel).filter(([, v]) => Boolean(v)).map(([k]) => k));
    this.map = generateMissionMap(email, purchasedIntel);
    this.floorIndex = 0;
    this.renderer.invalidateCache();
    this.equippedLoadout = [...(progression.equippedLoadout || ['combat_knife', 'lockpick', 'decoy'])];
    this.selectedSlotIndex = 0;
    this.gadgetCounts = { ...(progression.gadgetStock || {}) };
    this.suppressorEquipped = Boolean(progression.hasSuppressor && progression.equipSuppressor);

    const hasPistol = this.equippedLoadout.includes('pistol_9mm') && progression.hasPistol;
    const totalAmmo = hasPistol ? (progression.ammoReserve || 0) + this.skillMods.startingExtraMags * PISTOL_MAG_SIZE : 0;
    const loadedMag = hasPistol ? Math.min(PISTOL_MAG_SIZE, totalAmmo) : 0;
    const sx = this.map.spawn.tx * TILE_SIZE + 16;
    const sy = this.map.spawn.ty * TILE_SIZE + 16;
    this.player = createInitialPlayer(sx, sy, GAME_CONFIG.player.baseHp + this.skillMods.maxHpBonus, loadedMag, hasPistol ? Math.max(0, totalAmmo - loadedMag) : 0);
    this.notoriety = Math.min(60, this.madmanMods.startingHeat + (this.map.startingHeatBonus || 0));
    this.carriedLoot = 0;
    this.looseCashPicked = 0;
    this.elapsedTime = 0;
    this.activeTiming = null;
    this.activeTimingTarget = null;
    this.seenAlertIds.clear();
    this.telemetry = createEmptyTelemetry();
    this.decoys = []; this.smokes = []; this.projectiles = [];
    this.ripples = []; this.particles = []; this.floatTexts = [];
    this.lethalAuthorized = false; this.defeatReason = null;
    const ex = this.map.extractionZone[0];
    const vanTargetX = ex ? ex.tx * TILE_SIZE : sx - 48;
    const vanTargetY = ex ? ex.ty * TILE_SIZE + 8 : sy - 16;
    this.cinematic = createIntroCinematic(vanTargetX, vanTargetY);
    this.camX = sx; this.camY = sy;
    this.mode = 'intro';
    this.checkpointTimer = 30;
    soundEngine.playVanEngine('arrive');
    this.setBanner(`${this.map.archetypeLabel} - Arrival in Progress`, 1.9);
    this.pushHud();
    this.requestMissionCheckpoint();
  }

  restoreMissionCheckpoint(checkpoint, progression) {
    return restoreMissionSnapshot(this, checkpoint, progression);
  }
  requestMissionCheckpoint(kind = 'auto') {
    const checkpoint = createMissionSnapshot(this, kind);
    if (checkpoint && this.callbacks.onMissionCheckpoint) {
      this.lastCheckpointAt = checkpoint.savedAt;
      this.lastCheckpointKind = kind;
      this.callbacks.onMissionCheckpoint(checkpoint);
    }
    return checkpoint;
  }
  skipIntro() { skipEngineIntro(this); }
  startOutroExfil() { beginEngineOutroExfil(this); }

  authorizeLethalForce(reason) {
    if (this.lethalAuthorized) return;
    this.lethalAuthorized = true;
    this.setBanner(`LETHAL FORCE AUTHORIZED (${reason})! Patrols will open fire!`, 3.4);
    this.pushHud();
  }

  switchFloor(targetFloor, tx, ty, doorTx, doorTy) {
    if (!this.map || !this.map.floors[targetFloor]) return;
    this.floorIndex = targetFloor;
    this.player.x = tx * TILE_SIZE + 16;
    this.player.y = ty * TILE_SIZE + 16;
    this.player.vx = 0; this.player.vy = 0; this.player.stairCooldown = 0.9;
    this.player.arrestProgress = 0; this.player.beingArrestedBy = null;
    if (doorTx !== undefined && doorTy !== undefined) {
      this.player.facing = Math.atan2(ty - doorTy, tx - doorTx);
      const fl = this.getCurrentFloor();
      fl.doorAnims[`${doorTx},${doorTy}`] = { progress: 1, target: 1, closeTimer: 1.6 };
      if (fl.tiles[doorTy]?.[doorTx] === 'door_closed') fl.tiles[doorTy][doorTx] = 'door_open';
    }
    this.camX = this.player.x; this.camY = this.player.y;
    this.decoys = []; this.smokes = []; this.projectiles = []; this.ripples = [];
    const fl = this.getCurrentFloor();
    this.setBanner(`Entered ${fl.name}`, 2.0);
    soundEngine.playDoor(true);
    this.pushHud();
    this.requestMissionCheckpoint();
  }

  setPaused(paused) {
    if (this.mode !== 'playing' && this.mode !== 'paused') return;
    this.mode = paused ? 'paused' : 'playing';
    this.pushHud();
  }

  toggleCrouch() {
    if (this.player.isHiddenInCabinet) return;
    this.player.isCrouching = !this.player.isCrouching;
    this.pushHud();
  }

  selectLoadoutSlot(idx) {
    if (idx < 0 || idx >= this.equippedLoadout.length) return;
    this.selectedSlotIndex = idx;
    const item = this.equippedLoadout[idx];
    if (item === 'combat_knife') {
      this.player.weaponState = this.player.weaponState === 'knife' ? 'unarmed' : 'knife';
      soundEngine.playHolster(this.player.weaponState !== 'unarmed');
    } else if (item === 'pistol_9mm') {
      this.player.weaponState = this.player.weaponState === 'pistol' ? 'unarmed' : 'pistol';
      soundEngine.playHolster(this.player.weaponState !== 'unarmed');
    }
    this.pushHud();
  }

  toggleHolster() {
    if (this.player.weaponState !== 'unarmed') {
      this.player.weaponState = 'unarmed';
      soundEngine.playHolster(false);
    } else if (this.equippedLoadout.includes('pistol_9mm')) {
      this.player.weaponState = 'pistol';
      soundEngine.playHolster(true);
    } else if (this.equippedLoadout.includes('combat_knife')) {
      this.player.weaponState = 'knife';
      soundEngine.playHolster(true);
    }
    this.pushHud();
  }

  triggerManualReload() {
    const p = this.player;
    if (!this.equippedLoadout.includes('pistol_9mm') || p.reloadTimer > 0) return;
    if (p.pistolAmmoInMag >= PISTOL_MAG_SIZE) {
      this.addFloatText(p.x, p.y - 24, 'MAG FULL', '#94A3B8');
      return;
    }
    if (p.pistolAmmoReserve <= 0) {
      soundEngine.playDryFire();
      this.addFloatText(p.x, p.y - 24, 'NO RESERVE AMMO', '#F59E0B');
      return;
    }
    p.reloadTimer = GAME_CONFIG.combat.pistolReloadSec;
    soundEngine.playReload();
    this.addFloatText(p.x, p.y - 24, 'RELOADING...', '#FBBF24');
    this.pushHud();
  }

  triggerSlowTime() {
    const p = this.player;
    if (!this.skillMods.slowTimeUnlocked || p.slowTimeCooldown > 0) return;
    p.slowTimeRemaining = GAME_CONFIG.player.slowTimeDurationSec;
    p.slowTimeCooldown = GAME_CONFIG.player.slowTimeCooldownSec;
    soundEngine.playSlowTime();
    this.addFloatText(p.x, p.y - 26, 'SLOW TIME!', '#38BDF8');
    this.pushHud();
  }

  triggerWhistle() {
    if (this.player.isHiddenInCabinet) return;
    soundEngine.playWhistle();
    this.emitNoise(this.player.x, this.player.y, 'whistle');
    this.addFloatText(this.player.x, this.player.y - 22, 'WHISTLE', '#38BDF8');
  }

  handlePrimaryInteract() { handlePrimaryInteract(this); this.pushHud(); }
  handlePrimaryAttack() { handlePrimaryAttack(this); this.pushHud(); }
  useSelectedGadget() { useSelectedGadget(this); this.pushHud(); }
  triggerTimingHit() { triggerTimingHit(this); this.pushHud(); }
  cancelTiming() { this.activeTiming = null; this.activeTimingTarget = null; this.pushHud(); }
  toggleMute() { this.settings.muted = soundEngine.toggleMute(); this.pushHud(); }
  isMuted() { return soundEngine.isMuted(); }
  toggleDebug() { this.debugFlags.enabled = !this.debugFlags.enabled; this.pushHud(); }
  toggleOverviewMap() { this.overviewMapOpen = !this.overviewMapOpen; this.pushHud(); }
  recordUniqueAlert(enemyId, kind) {
    const key = `${enemyId}_${kind}`;
    if (this.seenAlertIds.has(key)) return;
    this.seenAlertIds.add(key);
    if (kind === 'combat') this.telemetry.combatAlerts++;
    else this.telemetry.suspiciousAlerts++;
  }

  addNotoriety(delta, reason) {
    const mult = this.intelOwned.has('security_codes') ? 0.78 : 1.0;
    this.notoriety = Math.min(100, Math.max(0, this.notoriety + delta * mult));
    gameEventBus.emit('notoriety_changed', { value: this.notoriety, reason });
  }

  triggerAlarm(reason, x, y) {
    this.telemetry.alarmsTriggered++;
    this.setBanner(reason, 3.0);
    this.emitNoise(x, y, 'alarm', '#F87171');
  }

  emitNoise(x, y, source, colorOverride) { emitNoiseEvent(this, x, y, source, colorOverride); }

  damagePlayer(dmg, source) {
    const p = this.player;
    if (p.invulnTimer > 0 || this.mode !== 'playing') return;
    p.hp = Math.max(0, p.hp - dmg);
    p.hitFlash = 0.22;
    p.invulnTimer = GAME_CONFIG.player.invulnAfterHitSec;
    this.trauma = Math.min(1, this.trauma + 0.45);
    soundEngine.playHitPlayer();
    this.spawnParticles(p.x, p.y, 10, '#EF4444', 95, 3);
    this.addFloatText(p.x, p.y - 24, `-${dmg} (${source})`, '#EF4444');
    if (p.hp <= 0) this.completeMission('defeat');
  }

  completeMission(outcome, defeatReason = null, officerName = null) {
    if (this.mode === 'victory' || this.mode === 'defeat') return;
    this.mode = outcome;
    this.defeatReason = defeatReason;
    this.arrestedBy = officerName;
    this.activeTiming = null;
    if (outcome === 'victory') soundEngine.playVictory();
    else soundEngine.playDefeat();
    const summary = buildMissionSummary(this, outcome);
    this.pushHud();
    if (this.callbacks.onMissionComplete) this.callbacks.onMissionComplete(summary);
  }

  setBanner(text, duration = 2.6) { this.bannerText = text; this.bannerTimer = duration; }
  addFloatText(x, y, text, color = '#FDE047') {
    this.floatTexts.push({ x, y, text, color, ttl: 1.25, maxTtl: 1.25 });
    if (this.floatTexts.length > GAME_CONFIG.performance.maxFloatTexts) {
      this.floatTexts.splice(0, this.floatTexts.length - GAME_CONFIG.performance.maxFloatTexts);
    }
  }
  spawnParticles(x, y, count, color, speed, size) { spawnBurstParticles(this.particles, x, y, count, color, speed, size); }
  getHudSnapshot() { return buildHudSnapshot(this); }
  pushHud() { if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(buildHudSnapshot(this)); }
  setBackgroundSuspended(suspended) { this.backgroundSuspended = Boolean(suspended); if (!this.backgroundSuspended) this.lastFrameTs = 0; }
  setUiInputOnly(enabled) { this.uiInputOnly = Boolean(enabled); }

  startLoop() {
    const tick = (ts) => {
      if (!this.backgroundSuspended) {
        const rawDt = this.lastFrameTs ? Math.min(0.05, (ts - this.lastFrameTs) / 1000) : 0.016;
        this.lastFrameTs = ts;
        this.update(rawDt);
        this.draw();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  update(dt) {
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);

    if (this.mode === 'title') {
      this.elapsedTime += dt;
      this.camX = 480 + Math.sin(this.elapsedTime * 0.25) * 90;
      this.camY = 340 + Math.cos(this.elapsedTime * 0.2) * 45;
      clampCameraToMap(this, TILE_SIZE);
      updateHazardsSystem(this.hooks, dt);
      return;
    }

    if (this.mode === 'intro' || this.mode === 'outro') {
      this.elapsedTime += dt;
      updateEngineCinematic(this, dt);
      return;
    }

    if (this.mode !== 'playing') return;

    this.elapsedTime += dt;
    const p = this.player;
    if (p.slowTimeCooldown > 0) p.slowTimeCooldown = Math.max(0, p.slowTimeCooldown - dt);
    if (p.slowTimeRemaining > 0) p.slowTimeRemaining = Math.max(0, p.slowTimeRemaining - dt);
    const worldDt = dt * (p.slowTimeRemaining > 0 ? GAME_CONFIG.player.slowTimeWorldScale : 1.0);

    if (this.activeTiming) {
      updateActiveTiming(this, dt);
    } else {
      const { moveX, moveY, holdingRun, mouse } = this.input.pollMovementAndGamepad();
      if (mouse.inside && this.inputScheme === 'keyboard' && Math.hypot(moveX, moveY) < 0.01) {
        const wx = this.camX + (mouse.x - this.viewWidth / 2) / this.zoom;
        const wy = this.camY + (mouse.y - this.viewHeight / 2) / this.zoom;
        p.facing = Math.atan2(wy - p.y, wx - p.x);
      }
      updatePlayerMovement(this, moveX, moveY, holdingRun, dt);
    }

    updateHazardsSystem(this.hooks, worldDt);
    updateEnemiesSystem(this.hooks, worldDt);
    updateProjectilesAndGadgets(this, worldDt);
    updateVfxLists(this, dt);

    this.camX += (p.x - this.camX) * Math.min(1, dt * 8);
    this.camY += (p.y - this.camY) * Math.min(1, dt * 8);
    clampCameraToMap(this, TILE_SIZE);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.pushHud();
    }

    this.checkpointTimer -= dt;
    if (this.checkpointTimer <= 0) {
      this.checkpointTimer = 30;
      const floor = this.getCurrentFloor();
      const safe = floor?.enemies.every(
        (enemy) =>
          enemy.isDown ||
          !['alerted', 'combat', 'reporting'].includes(enemy.alertState)
      );
      if (safe && !p.beingArrestedBy) this.requestMissionCheckpoint();
    }
  }

  draw() {
    if (!this.ctx) return;
    this.renderer.render(this.ctx, this.sprites, this.hooks, {
      viewWidth: this.viewWidth,
      viewHeight: this.viewHeight,
      camX: this.camX,
      camY: this.camY,
      zoom: this.zoom,
      trauma: this.trauma,
      primaryDone: this.isPrimaryComplete(),
      inputScheme: this.inputScheme,
    });
  }

  destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.input.destroy();
  }
}

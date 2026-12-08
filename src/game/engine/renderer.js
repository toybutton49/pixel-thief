import { GAME_CONFIG } from '../data/gameConfig.js';
import { TILE_SIZE } from '../data/gameData.js';
import {
  drawDecoysAndSoundWaves,
  drawVisionConesAndPaths,
  drawYSortedActorsAndProps,
} from './renderEntities.js';
import {
  drawBloodDecals,
  drawCachedFloor,
  drawHazards,
  drawInteractablesAndPickups,
  drawStairsAndVan,
} from './renderWorld.js';
import {
  drawScreenAtmosphere,
  drawWorldLightingAndEffects,
} from './renderAtmosphere.js';
import { drawMinimap } from './renderMinimap.js';
import { drawMissionOverview } from './renderOverview.js';
import { drawInteractionMarkers } from './renderInteractions.js';
import { drawWorldFog } from './fogOfWar.js';

/**
 * Top-level Canvas2D 32x32 Renderer coordinating world, entities, VFX, vignettes, and minimap.
 */

export class HeistRenderer {
  constructor() {
    this.floorCache = new Map();
  }

  invalidateCache() {
    this.floorCache.clear();
  }

  render(ctx, sprites, hooks, view) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0E1422';
    ctx.fillRect(0, 0, view.viewWidth, view.viewHeight);
    const map = hooks.getMap();
    const floor = hooks.getCurrentFloor();
    if (!map || !floor) return;

    const mode = hooks.getMode();
    const elapsed = hooks.getElapsedTime();
    const player = hooks.getPlayer();
    const settings = hooks.getSettings();
    const skillMods = hooks.getSkillMods();

    const shakeMag = settings.screenShake ? view.trauma * view.trauma * 9 : 0;
    const shakeX = (Math.random() * 2 - 1) * shakeMag;
    const shakeY = (Math.random() * 2 - 1) * shakeMag;

    ctx.save();
    ctx.translate(
      Math.round(view.viewWidth / 2 + shakeX),
      Math.round(view.viewHeight / 2 + shakeY)
    );
    ctx.scale(view.zoom, view.zoom);
    ctx.translate(-Math.round(view.camX), -Math.round(view.camY));

    const tileSprites = sprites.tiles[map.district] || sprites.tiles.suburbs;
    drawCachedFloor(ctx, this.floorCache, map, floor, tileSprites);
    drawStairsAndVan(ctx, sprites, map, floor, hooks, view, elapsed);
    drawBloodDecals(ctx, floor);
    drawHazards(ctx, floor, elapsed, skillMods.enemyNoticeDistMult, skillMods.plateGraceBonus > 0);
    drawInteractablesAndPickups(ctx, sprites, floor, hooks, view, elapsed);

    const inBlackout = floor.blackoutTimer > 0;
    const visionScale =
      (inBlackout ? GAME_CONFIG.stealth.blackoutVisionMult : 1.0) *
      skillMods.enemyNoticeDistMult;
    drawVisionConesAndPaths(ctx, floor, hooks, visionScale);
    drawDecoysAndSoundWaves(ctx, hooks);
    drawYSortedActorsAndProps(ctx, sprites, floor, hooks, elapsed, inBlackout);
    drawWorldLightingAndEffects(
      ctx,
      map,
      floor,
      elapsed,
      inBlackout,
      hooks.isPrimaryVaultRevealed?.()
    );

    for (const pr of hooks.getProjectiles()) {
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const sm of hooks.getSmokes()) {
      const a = Math.min(0.75, sm.ttl * 0.25);
      ctx.fillStyle = `rgba(148, 163, 184, ${a})`;
      ctx.beginPath();
      ctx.arc(sm.x, sm.y, sm.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(203, 213, 225, ${a * 0.55})`;
      ctx.beginPath();
      ctx.arc(sm.x - 14, sm.y - 8, sm.radius * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const p of hooks.getParticles()) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.ttl / p.maxTtl);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    if (inBlackout) {
      ctx.fillStyle = 'rgba(7, 13, 28, 0.42)';
      ctx.fillRect(0, 0, floor.width * TILE_SIZE, floor.height * TILE_SIZE);
    }

    ctx.font = 'bold 9px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    for (const f of hooks.getFloatTexts()) {
      ctx.globalAlpha = Math.max(0, f.ttl / f.maxTtl);
      ctx.fillStyle = '#090D16';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    if (mode !== 'title') drawWorldFog(ctx, floor);
    drawInteractionMarkers(ctx, floor, hooks, elapsed);
    ctx.restore();

    drawScreenAtmosphere(ctx, map, view, elapsed);

    if (mode === 'playing' && player.slowTimeRemaining > 0) {
      const grad = ctx.createRadialGradient(
        view.viewWidth / 2,
        view.viewHeight / 2,
        view.viewHeight * 0.34,
        view.viewWidth / 2,
        view.viewHeight / 2,
        view.viewWidth * 0.68
      );
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0.24)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, view.viewWidth, view.viewHeight);
    }

    if (mode === 'playing' && player.hp <= player.maxHp * 0.35) {
      const grad = ctx.createRadialGradient(
        view.viewWidth / 2,
        view.viewHeight / 2,
        view.viewHeight * 0.3,
        view.viewWidth / 2,
        view.viewHeight / 2,
        view.viewWidth * 0.65
      );
      grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
      grad.addColorStop(1, 'rgba(220, 38, 38, 0.38)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, view.viewWidth, view.viewHeight);
    }

    if (mode === 'playing' && settings.showMinimap) {
      drawMinimap(ctx, hooks, view.viewWidth, view.viewHeight);
    }

    if (mode === 'intro' || mode === 'outro') {
      ctx.fillStyle = 'rgba(7, 10, 18, 0.94)';
      ctx.fillRect(0, 0, view.viewWidth, 34);
      ctx.fillRect(0, view.viewHeight - 34, view.viewWidth, 34);
      ctx.fillStyle = '#B67E2E';
      ctx.fillRect(0, 34, view.viewWidth, 2);
      ctx.fillRect(0, view.viewHeight - 36, view.viewWidth, 2);
    }

    drawMissionOverview(ctx, hooks, view.viewWidth, view.viewHeight);
  }
}

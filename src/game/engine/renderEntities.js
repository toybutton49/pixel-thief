import { TILE_SIZE } from '../data/gameData.js';
import {
  ARREST_DURATION_SEC,
  castVisionRay,
  isSecurityArchetype,
} from '../mechanics/rules.js';

/**
 * Renders raycast-clipped vision cones, visible sound waves, Y-sorted props/actors,
 * projectiles, smoke clouds, particles, and floor minimap.
 */

export function drawVisionConesAndPaths(ctx, floor, hooks, visionScale) {
  for (const enemy of floor.enemies) {
    if (enemy.isDown) continue;
    const range = enemy.visionRange * visionScale;
    const rays = 16;
    const startA = enemy.facing - enemy.visionHalfAngle;
    const endA = enemy.facing + enemy.visionHalfAngle;

    const isSecurity = isSecurityArchetype(enemy.archetype);
    const highAlert = enemy.alertState === 'combat' || enemy.alertState === 'alerted' || enemy.alertState === 'reporting';
    const palette = isSecurity
      ? highAlert
        ? { inner: 'rgba(239, 68, 68, 0.42)', outer: 'rgba(239, 68, 68, 0.08)', edge: 'rgba(252, 165, 165, 0.9)' }
        : enemy.alertState === 'suspicious'
          ? { inner: 'rgba(239, 68, 68, 0.34)', outer: 'rgba(239, 68, 68, 0.06)', edge: 'rgba(248, 113, 113, 0.85)' }
          : { inner: 'rgba(220, 38, 38, 0.25)', outer: 'rgba(220, 38, 38, 0.04)', edge: 'rgba(248, 113, 113, 0.7)' }
      : highAlert
        ? { inner: 'rgba(59, 130, 246, 0.4)', outer: 'rgba(59, 130, 246, 0.07)', edge: 'rgba(147, 197, 253, 0.9)' }
        : enemy.alertState === 'suspicious'
          ? { inner: 'rgba(59, 130, 246, 0.32)', outer: 'rgba(59, 130, 246, 0.05)', edge: 'rgba(96, 165, 250, 0.84)' }
          : { inner: 'rgba(37, 99, 235, 0.24)', outer: 'rgba(37, 99, 235, 0.04)', edge: 'rgba(96, 165, 250, 0.72)' };

    const grad = ctx.createRadialGradient(enemy.x, enemy.y, 6, enemy.x, enemy.y, Math.max(12, range));
    grad.addColorStop(0, palette.inner);
    grad.addColorStop(1, palette.outer);

    const conePoints = [];
    for (let i = 0; i <= rays; i++) {
      const a = startA + ((endA - startA) * i) / rays;
      conePoints.push(castVisionRay(floor.tiles, { x: enemy.x, y: enemy.y }, a, range));
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    for (const pt of conePoints) ctx.lineTo(pt.x, pt.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Live inner suspicion fill wedge so detection climbing 0 -> 1 is readable in-world
    if (enemy.suspicion > 0.06 && enemy.alertState !== 'combat') {
      const fillRatio = Math.min(1, enemy.suspicion);
      ctx.fillStyle = isSecurity ? 'rgba(239, 68, 68, 0.38)' : 'rgba(59, 130, 246, 0.36)';
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      for (const pt of conePoints) {
        ctx.lineTo(enemy.x + (pt.x - enemy.x) * fillRatio, enemy.y + (pt.y - enemy.y) * fillRatio);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Crisp directional chevron at guard's feet
    const cx = enemy.x + Math.cos(enemy.facing) * 14;
    const cy = enemy.y + 4 + Math.sin(enemy.facing) * 14;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(enemy.facing);
    ctx.fillStyle = palette.edge;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(-2.5, -3);
    ctx.lineTo(-2.5, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (enemy.alertState === 'reporting' && enemy.reportingTargetId) {
      const officer = floor.enemies.find((e) => e.id === enemy.reportingTargetId && !e.isDown);
      if (officer) {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.8)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(enemy.x, enemy.y);
        ctx.lineTo(officer.x, officer.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
}

export function drawDecoysAndSoundWaves(ctx, hooks) {
  const mode = hooks.getMode();
  const debug = hooks.getDebugFlags();
  const settings = hooks.getSettings();

  for (const d of hooks.getDecoys()) {
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const highWave = settings.soundWaveContrast === 'high' || debug.enabled;
  for (const r of hooks.getRipples()) {
    if (mode !== 'playing' && !debug.enabled) continue;
    const isLoud =
      r.source === 'gunshot' ||
      r.source === 'breach' ||
      r.source === 'alarm' ||
      r.source === 'motion_sensor';
    const baseAlpha = highWave ? 0.92 : isLoud ? 0.8 : 0.56;
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = Math.max(0, r.alpha * baseAlpha);
    ctx.lineWidth = isLoud || highWave ? 2.0 : 1.3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();

    if (r.radius > 14) {
      ctx.globalAlpha = Math.max(0, r.alpha * baseAlpha * 0.45);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(4, r.radius * 0.72), 0, Math.PI * 2);
      ctx.stroke();
    }

    if (r.maxRadius >= 36) {
      ctx.globalAlpha = Math.max(0, r.alpha * (highWave ? 0.45 : 0.22));
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.maxRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.globalAlpha = 1;
  }
}

function drawPlayerActor(ctx, sprites, hooks) {
  const p = hooks.getPlayer();
  const frame = Math.floor(p.walkDist / 16) % sprites.playerFrames.length;
  const sprite = sprites.playerFrames[frame];

  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));
  ctx.fillStyle = 'rgba(10, 12, 22, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 9, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const crouchSquash = p.isCrouching ? 0.86 : 1.0;
  ctx.scale(p.scaleX, p.scaleY * crouchSquash);
  if (p.inShadow || p.inSmoke) {
    ctx.globalAlpha = 0.65;
  }
  ctx.drawImage(sprite, -16, -20);
  if (p.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillRect(-10, -16, 20, 26);
  }
  ctx.restore();

  if (p.weaponState === 'pistol') {
    ctx.save();
    ctx.translate(p.x, p.y - 2);
    ctx.rotate(p.facing);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(8, -2, 8, 4);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(9, -1, 6, 2);
    if (hooks.isSuppressorAttached()) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(16, -1.5, 5, 3);
    }
    ctx.restore();
  } else if (p.weaponState === 'knife') {
    ctx.save();
    ctx.translate(p.x, p.y - 2);
    ctx.rotate(p.facing);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(7, -1.5, 4, 3);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(11, -1, 7, 2);
    ctx.restore();
  }

  if (p.strikeSwingTimer > 0) {
    ctx.strokeStyle = p.weaponState === 'knife' ? '#E2E8F0' : '#FDE047';
    ctx.lineWidth = p.weaponState === 'knife' ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, p.facing - 0.85, p.facing + 0.85);
    ctx.stroke();
  }

  const ax = p.x + Math.cos(p.facing) * 18;
  const ay = p.y + Math.sin(p.facing) * 18;
  if (p.muzzleFlashTimer > 0) {
    ctx.fillStyle = hooks.isSuppressorAttached() ? '#94A3B8' : '#FEF08A';
    ctx.beginPath();
    ctx.arc(ax, ay, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = p.isCrouching
    ? '#38BDF8'
    : p.weaponState === 'pistol'
      ? '#FBBF24'
      : p.weaponState === 'knife'
        ? '#E2E8F0'
        : '#34D399';
  ctx.beginPath();
  ctx.arc(ax, ay, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Diegetic 3-second Arrest Gauge above the player when an officer grabs them
  if ((p.arrestProgress || 0) > 0.05) {
    const frac = Math.min(1, p.arrestProgress / ARREST_DURATION_SEC);
    const bw = 34;
    const bx = Math.round(p.x - bw / 2);
    const by = Math.round(p.y - 31);
    ctx.fillStyle = '#090D16';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(bx, by, bw, 5);
    ctx.fillStyle = frac > 0.65 ? '#EF4444' : '#F59E0B';
    ctx.fillRect(bx, by, Math.round(bw * frac), 5);
    ctx.font = 'bold 7px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FCA5A5';
    ctx.fillText(`ARREST ${(ARREST_DURATION_SEC - p.arrestProgress).toFixed(1)}s`, p.x, by - 3);
  }
}

function drawEnemyActor(ctx, sprites, hooks, enemy, elapsed) {
  const frames = sprites.enemyFrames[enemy.archetype] || sprites.enemyFrames.guard;
  const sprite = frames[Math.floor(enemy.walkCycle) % frames.length];
  const player = hooks.getPlayer();
  const isIdle = Math.hypot(enemy.vx, enemy.vy) < 3 && !enemy.isDown;
  const idleBob = isIdle ? Math.round(Math.sin(elapsed * 2.4 + enemy.x) * 0.7) : 0;

  if (enemy.attackWindup > 0 && !enemy.isDown) {
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, 18 + Math.sin(elapsed * 28) * 3, 0, Math.PI * 2);
    ctx.stroke();
    if (enemy.attackTelegraphTarget) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.lineTo(player.x, player.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  ctx.save();
  ctx.translate(Math.round(enemy.x), Math.round(enemy.y + idleBob));
  if (!enemy.isDown) {
    ctx.fillStyle = 'rgba(10, 12, 22, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 9, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (enemy.isDown) {
    ctx.rotate(Math.PI / 2);
    ctx.globalAlpha = 0.65;
  }
  ctx.drawImage(sprite, -16, -20);
  if (enemy.hitFlashTimer > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillRect(-10, -16, 20, 26);
  }
  ctx.restore();

  if (!enemy.isDown) {
    if (enemy.archetype === 'clerk' && isIdle && enemy.alertState === 'unaware') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(enemy.x + 7, enemy.y - 10 + idleBob, 7, 9);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(enemy.x + 8, enemy.y - 9 + idleBob, 5, 6);
    }
    if (enemy.archetype !== 'clerk' && enemy.aggro > 0.02) {
      const bw = 28;
      const bx = Math.round(enemy.x - bw / 2);
      const by = Math.round(enemy.y - 30);
      ctx.fillStyle = '#090D16';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillStyle =
        enemy.aggro >= 0.99 ? '#EF4444' : enemy.aggro >= 0.55 ? '#F97316' : '#FBBF24';
      ctx.fillRect(bx, by, Math.round(bw * Math.min(1, enemy.aggro)), 4);
    }

    let badgeGlyph = null;
    let badgeBg = null;
    if (enemy.stunTimer > 0) {
      badgeGlyph = '*';
      badgeBg = '#38BDF8';
    } else if (enemy.alertState === 'reporting') {
      badgeGlyph = '>>';
      badgeBg = '#F59E0B';
    } else if (enemy.alertState === 'combat') {
      badgeGlyph = '!!';
      badgeBg = '#EF4444';
    } else if (enemy.alertState === 'alerted') {
      badgeGlyph = '!';
      badgeBg = '#F97316';
    } else if (enemy.alertState === 'suspicious') {
      badgeGlyph = '?';
      badgeBg = '#F59E0B';
    }
    if (badgeGlyph) {
      const bx = Math.round(enemy.x - 8);
      const by = Math.round(enemy.y - 43);
      ctx.fillStyle = '#090D16';
      ctx.fillRect(bx - 1, by - 1, 18, 13);
      ctx.fillStyle = badgeBg;
      ctx.fillRect(bx, by, 16, 11);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090D16';
      ctx.font = 'bold 9px "Silkscreen", monospace';
      ctx.fillText(badgeGlyph, enemy.x, by + 9);
    }
    if (enemy.carriesKeycard) {
      ctx.fillStyle = '#090D16';
      ctx.fillRect(Math.round(enemy.x + 8), Math.round(enemy.y - 20), 6, 6);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(Math.round(enemy.x + 9), Math.round(enemy.y - 19), 4, 4);
    }

    if (enemy.hp < enemy.maxHp) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(enemy.x - 12, enemy.y - 24, 24, 3);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(enemy.x - 12, enemy.y - 24, (enemy.hp / enemy.maxHp) * 24, 3);
    }
  }
}

export function drawYSortedActorsAndProps(ctx, sprites, floor, hooks, elapsed, inBlackout) {
  const mode = hooks.getMode();
  const player = hooks.getPlayer();
  const drawList = [];

  for (const prop of floor.props) {
    drawList.push({
      y: prop.ty * TILE_SIZE + (prop.blocksMovement ? 22 : 10),
      draw: () => {
        const sp = sprites.envProps[prop.kind] || sprites.envProps.plant;
        if (prop.broken) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
          ctx.fillRect(prop.tx * TILE_SIZE + 3, prop.ty * TILE_SIZE + 22, 26, 5);
          ctx.fillStyle = '#BAE6FD';
          for (let shard = 0; shard < 5; shard++) {
            ctx.fillRect(
              prop.tx * TILE_SIZE + 5 + shard * 5,
              prop.ty * TILE_SIZE + 19 + (shard % 2) * 5,
              3,
              2
            );
          }
        } else {
          ctx.drawImage(sp, prop.tx * TILE_SIZE, prop.ty * TILE_SIZE);
        }
        if (prop.kind === 'lamp' && !inBlackout) {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
          ctx.beginPath();
          ctx.arc(prop.tx * TILE_SIZE + 16, prop.ty * TILE_SIZE + 10, 30, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    });
  }

  const cin = hooks.getCinematicState ? hooks.getCinematicState() : null;
  const insideVan = Boolean(cin && cin.phase !== 'none' && cin.playerInsideVan);
  if (mode !== 'title' && !player.isHiddenInCabinet && !insideVan) {
    drawList.push({
      y: player.y,
      draw: () => drawPlayerActor(ctx, sprites, hooks),
    });
  }

  for (const enemy of floor.enemies) {
    if (enemy.isConcealed) continue;
    drawList.push({
      y: enemy.y,
      draw: () => drawEnemyActor(ctx, sprites, hooks, enemy, elapsed),
    });
  }

  drawList.sort((a, b) => a.y - b.y);
  for (const item of drawList) item.draw();
}

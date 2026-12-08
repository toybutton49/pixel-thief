import { GAME_CONFIG } from '../data/gameConfig.js';
import { isWallTile } from '../data/tileMaterials.js';
import { TILE_SIZE, XBOX_BUTTON_LABELS } from '../data/gameData.js';
import { VAULT_KEYS } from '../data/vaultKeys.js';
import { isHidingSpotKind } from '../mechanics/rules.js';
import { drawArchitecturalPolish } from './renderAtmosphere.js';
import {
  buildClippedConePoints,
  drawClippedVisionCone,
} from './visionRendering.js';
import { drawCenteredPixelSprite } from './spriteDrawing.js';

function interactionKey(hooks) {
  const settings = hooks.getSettings();
  if (hooks.getInputScheme() === 'gamepad') {
    return XBOX_BUTTON_LABELS[settings.gamepadBindings?.interact ?? 0];
  }
  return (settings.keyBindings?.interact || 'KeyE')
    .replace('Key', '')
    .replace('Digit', '');
}

/**
 * Renders cached tile floor layer, doors, stairs, extraction van, blood decals,
 * security hazards, interactables, loose cash, and keycards.
 */

export function drawCachedFloor(ctx, floorCache, map, floor, tileSprites) {
  const cacheKey = `${map.missionId}_${map.seed}_${floor.index}`;
  let cachedCanvas = floorCache.get(cacheKey);
  if (!cachedCanvas) {
    cachedCanvas = document.createElement('canvas');
    cachedCanvas.width = floor.width * TILE_SIZE;
    cachedCanvas.height = floor.height * TILE_SIZE;
    const mctx = cachedCanvas.getContext('2d');
    mctx.imageSmoothingEnabled = false;
    for (let y = 0; y < floor.height; y++) {
      for (let x = 0; x < floor.width; x++) {
        const sprite = tileSprites[floor.tiles[y][x]] || tileSprites.void;
        mctx.drawImage(sprite, x * TILE_SIZE, y * TILE_SIZE);
      }
    }
    drawArchitecturalPolish(mctx, floor, map.district, map.venueKind);
    floorCache.set(cacheKey, cachedCanvas);
  }
  ctx.drawImage(cachedCanvas, 0, 0);

  for (let y = 0; y < floor.height; y++) {
    for (let x = 0; x < floor.width; x++) {
      const tile = floor.tiles[y][x];
      if (tile === 'door_locked' || tile === 'shutter_closed') {
        ctx.drawImage(tileSprites[tile], x * TILE_SIZE, y * TILE_SIZE);
      } else if (tile === 'door_open' || tile === 'door_closed') {
        const anim = floor.doorAnims?.[`${x},${y}`];
        const progress = anim ? anim.progress : tile === 'door_open' ? 1 : 0;
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        ctx.drawImage(tileSprites.floor_wood || tileSprites.door_open, px, py);
        const leftWall = isWallTile(floor.tiles[y]?.[x - 1]);
        const rightWall = isWallTile(floor.tiles[y]?.[x + 1]);
        const topWall = isWallTile(floor.tiles[y - 1]?.[x]);
        const bottomWall = isWallTile(floor.tiles[y + 1]?.[x]);
        const isVerticalWall = !(leftWall && rightWall) && (topWall || bottomWall);

        ctx.save();
        if (isVerticalWall) {
          // Top & bottom door jambs on vertical partition
          ctx.fillStyle = '#3B2314';
          ctx.fillRect(px + 11, py, 10, 4);
          ctx.fillRect(px + 11, py + TILE_SIZE - 4, 10, 4);
          ctx.translate(px + 16, py + 3);
          ctx.rotate(-progress * 1.32);
          ctx.fillStyle = '#3B2314';
          ctx.fillRect(-3.5, 0, 7, TILE_SIZE - 6);
          ctx.fillStyle = '#9A6234';
          ctx.fillRect(-2.5, 1, 5, TILE_SIZE - 8);
          ctx.fillStyle = '#F0AB26';
          ctx.fillRect(0, TILE_SIZE - 12, 2, 3);
        } else {
          // Left & right door jambs on horizontal wall
          ctx.fillStyle = '#3B2314';
          ctx.fillRect(px, py + 11, 4, 10);
          ctx.fillRect(px + TILE_SIZE - 4, py + 11, 4, 10);
          ctx.translate(px + 3, py + 16);
          ctx.rotate(-progress * 1.32);
          ctx.fillStyle = '#3B2314';
          ctx.fillRect(0, -3.5, TILE_SIZE - 6, 7);
          ctx.fillStyle = '#9A6234';
          ctx.fillRect(1, -2.5, TILE_SIZE - 8, 5);
          ctx.fillStyle = '#F0AB26';
          ctx.fillRect(TILE_SIZE - 12, 0, 3, 2);
        }
        ctx.restore();
      }
    }
  }
}

export function drawStairsAndVan(ctx, sprites, map, floor, hooks, view, elapsed) {
  for (const st of floor.stairs) {
    const sx = st.tx * TILE_SIZE;
    const sy = st.ty * TILE_SIZE;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
    ctx.strokeStyle =
      st.direction === 'up'
        ? `rgba(52, 211, 153, ${0.45 + pulse * 0.45})`
        : `rgba(251, 191, 36, ${0.45 + pulse * 0.45})`;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx + 1, sy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
  }

  const extractFloorIdx = map.extractionFloorIndex !== undefined ? map.extractionFloorIndex : 0;
  if (floor.index === extractFloorIdx) {
    const ex = map.extractionZone[0];
    if (ex) {
      const cin = hooks.getCinematicState ? hooks.getCinematicState() : null;
      const cinActive = Boolean(cin && cin.phase !== 'none');
      const vanX = cinActive ? cin.vanX : ex.tx * TILE_SIZE;
      const vanY = ex.ty * TILE_SIZE + 8 + (cinActive ? cin.engineBounce : 0);

      // Headlight cones extending forward from the van
      const beamAlpha = cinActive ? cin.headlightAlpha : view.primaryDone ? 0.55 : 0.22;
      if (beamAlpha > 0.04) {
        ctx.save();
        const grad = ctx.createLinearGradient(vanX + 60, vanY + 19, vanX + 148, vanY + 19);
        grad.addColorStop(0, `rgba(254, 240, 138, ${beamAlpha * 0.58})`);
        grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(vanX + 60, vanY + 11);
        ctx.lineTo(vanX + 146, vanY - 8);
        ctx.lineTo(vanX + 146, vanY + 46);
        ctx.lineTo(vanX + 60, vanY + 28);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (cinActive && cin.braking) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
        ctx.fillRect(Math.round(vanX - 3), Math.round(vanY + 9), 5, 6);
        ctx.fillRect(Math.round(vanX - 3), Math.round(vanY + 24), 5, 6);
      }

      ctx.drawImage(sprites.vanSprite, Math.round(vanX), Math.round(vanY));

      if (view.primaryDone && !cinActive) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 6);
        ctx.strokeStyle = `rgba(52, 211, 153, ${0.45 + pulse * 0.5})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(
          ex.tx * TILE_SIZE - 2,
          ex.ty * TILE_SIZE - 2,
          TILE_SIZE * 4 + 4,
          TILE_SIZE * 2 + 4
        );
        ctx.font = 'bold 8px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#34D399';
        const keyTxt = interactionKey(hooks);
        ctx.fillText(`PRESS [${keyTxt}] TO EXFIL`, (ex.tx + 2) * TILE_SIZE, ex.ty * TILE_SIZE - 5);
      }
    }
  }
}

export function drawBloodDecals(ctx, floor) {
  for (const decal of floor.bloodDecals) {
    ctx.save();
    ctx.translate(decal.x, decal.y);
    ctx.rotate(decal.angle);
    ctx.fillStyle = 'rgba(127, 29, 29, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0, 0, decal.radius, decal.radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(220, 38, 38, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-2, -1, decal.radius * 0.55, decal.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawHazards(ctx, floor, elapsed, noticeMult, hasSpoofer) {
  for (const hz of floor.hazards) {
    const x = hz.tx * TILE_SIZE;
    const y = hz.ty * TILE_SIZE;
    const cx = x + 16;
    const cy = y + 16;

    if (hz.kind === 'laser') {
      const half = (hz.beamLengthPx || 54) / 2;
      const isVert = hz.orient === 'v';
      const x1 = isVert ? cx : cx - half;
      const y1 = isVert ? cy - half : cy;
      const x2 = isVert ? cx : cx + half;
      const y2 = isVert ? cy + half : cy;
      ctx.fillStyle = '#334155';
      ctx.fillRect(x1 - 3, y1 - 3, 6, 6);
      ctx.fillRect(x2 - 3, y2 - 3, 6, 6);
      if (hz.active) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(254, 202, 202, 0.9)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    } else if (hz.kind === 'camera') {
      const originX = hz.lensX !== undefined ? hz.lensX : cx;
      const originY = hz.lensY !== undefined ? hz.lensY : cy;
      if (hz.active) {
        const camRange = Math.round((hz.range || GAME_CONFIG.security.cameraBaseRangePx) * noticeMult);
        const halfA = GAME_CONFIG.security.cameraHalfAngleRad;
        const origin = { x: originX, y: originY };
        const conePts = buildClippedConePoints(
          floor.tiles,
          origin,
          hz.angle,
          halfA,
          camRange
        );
        drawClippedVisionCone(ctx, origin, camRange, conePts, {
          inner: 'rgba(239, 68, 68, 0.3)',
          outer: 'rgba(239, 68, 68, 0.04)',
          edge: 'rgba(248, 113, 113, 0.72)',
        });

        if ((hz.spotProgress || 0) > 0.05) {
          const frac = Math.min(1, hz.spotProgress);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.42)';
          ctx.beginPath();
          ctx.moveTo(originX, originY);
          for (const pt of conePts) {
            ctx.lineTo(originX + (pt.x - originX) * frac, originY + (pt.y - originY) * frac);
          }
          ctx.closePath();
          ctx.fill();
        }
      }

      // Mount and lens share one fixed origin so the cone cannot detach while sweeping.
      ctx.save();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(originX, originY);
      ctx.stroke();
      ctx.translate(originX, originY);
      ctx.rotate(hz.angle);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-10, -5, 14, 10);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-9, -4, 12, 8);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-4, -3, 8, 6);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(0, -2, 4, 4);
      ctx.fillStyle = hz.active ? (Math.sin(elapsed * 7) > 0 ? '#EF4444' : '#991B1B') : '#64748B';
      ctx.fillRect(3, -1.5, 3, 3);
      ctx.restore();
    } else if (hz.kind === 'motion_sensor') {
      const radius = hasSpoofer
        ? GAME_CONFIG.security.motionSensorRadiusSpoofed
        : hz.radiusPx || GAME_CONFIG.security.motionSensorRadiusDefault;
      if (hz.active) {
        const pulse = (elapsed * 0.9 + (hz.phase || 0)) % 1;
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = `rgba(251, 191, 36, ${0.65 * (1 - pulse)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(4, pulse * radius), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(cx - 5, cy - 5, 10, 10);
      ctx.fillStyle = hz.active ? '#F59E0B' : '#64748B';
      ctx.fillRect(cx - 3, cy - 3, 6, 6);
    } else if (hz.kind === 'pressure_plate') {
      ctx.fillStyle = hz.active ? '#D97706' : '#475569';
      ctx.fillRect(x + 5, y + 5, 22, 22);
      ctx.fillStyle = hz.active ? '#FEF08A' : '#64748B';
      ctx.fillRect(x + 9, y + 9, 14, 14);
    } else if (hz.kind === 'tripwire') {
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 2, y + 13, 4, 6);
      ctx.fillRect(x + 26, y + 13, 4, 6);
      if (hz.active) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 16);
        ctx.lineTo(x + 28, y + 16);
        ctx.stroke();
      }
    }
  }
}

export function drawInteractablesAndPickups(ctx, sprites, floor, hooks, view, elapsed) {
  const mode = hooks.getMode();
  const player = hooks.getPlayer();
  const nearbyInteract = mode === 'playing' ? hooks.findNearbyInteractable() : null;

  for (const item of floor.interactables) {
    if (item.isPrimary && !hooks.isPrimaryVaultRevealed?.()) continue;
    const isHideSpot = isHidingSpotKind(item.kind);
    if (item.completed && !isHideSpot) continue;
    if (item.kind === 'locked_door') continue;
    const ix = item.tx * TILE_SIZE;
    const iy = item.ty * TILE_SIZE;
    const sprite = sprites.props[item.kind] || sprites.props.safe;
    ctx.drawImage(sprite, ix, iy);

    if (isHideSpot) {
      const playerInside = player.isHiddenInCabinet && player.hiddenCabinetId === item.id;
      if (playerInside) {
        const pulse = 0.55 + 0.45 * Math.sin(elapsed * 5);
        ctx.strokeStyle = player.hiddenCompromised
          ? `rgba(239, 68, 68, ${pulse})`
          : `rgba(56, 189, 248, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(ix + 1, iy + 1, TILE_SIZE - 2, TILE_SIZE - 2);

        ctx.fillStyle = '#090D16';
        ctx.fillRect(ix + 9, iy + 12, 14, 5);
        ctx.fillStyle = player.hiddenCompromised ? '#F87171' : '#56E39F';
        ctx.fillRect(ix + 11, iy + 13, 3, 3);
        ctx.fillRect(ix + 18, iy + 13, 3, 3);

        const keyTxt = interactionKey(hooks);
        ctx.fillStyle = '#090D16';
        ctx.fillRect(ix + 2, iy - 15, 28, 12);
        ctx.font = 'bold 7px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = player.hiddenCompromised ? '#F87171' : '#38BDF8';
        ctx.fillText(player.hiddenCompromised ? 'SPOTTED!' : `[${keyTxt}] OUT`, ix + 16, iy - 6);
      } else {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
        ctx.fillRect(ix + 24, iy + 4, 4, 4);
      }
    }

    if (item.isPrimary || item.isSideObjective) {
      const glow = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
      ctx.strokeStyle = item.isPrimary
        ? `rgba(240, 171, 38, ${0.5 + glow * 0.5})`
        : `rgba(79, 179, 255, ${0.5 + glow * 0.5})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ix + 2, iy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      if (item.isPrimary) {
        const collected = player.collectedVaultKeys || [];
        ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
        ctx.fillRect(ix + 2, iy + TILE_SIZE - 7, 28, 6);
        for (let k = 0; k < VAULT_KEYS.length; k++) {
          const spec = VAULT_KEYS[k];
          const hasIt = collected.includes(spec.id);
          ctx.fillStyle = hasIt ? spec.color : '#334155';
          ctx.fillRect(ix + 4 + k * 6, iy + TILE_SIZE - 6, 4, 4);
        }
      }
    }

    if (!player.isHiddenInCabinet && nearbyInteract && nearbyInteract.id === item.id) {
      const keyTxt = interactionKey(hooks);
      ctx.fillStyle = '#140C08';
      ctx.fillRect(ix + 8, iy - 15, 16, 13);
      ctx.fillStyle = isHideSpot ? '#38BDF8' : '#F0AB26';
      ctx.fillRect(ix + 9, iy - 14, 14, 11);
      ctx.font = 'bold 8px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1D110A';
      ctx.fillText(keyTxt, ix + 16, iy - 6);
    }
  }

  for (const cash of floor.cashPickups) {
    if (cash.collected) continue;
    const cashSprite = sprites.cashSprites[cash.kind] || sprites.cashSprites.bill_stack;
    drawCenteredPixelSprite(
      ctx,
      cashSprite,
      cash.x,
      cash.y,
      GAME_CONFIG.rendering.pickupScale
    );
  }

  for (const kc of floor.keycardPickups) {
    if (kc.collected) continue;
    drawCenteredPixelSprite(
      ctx,
      sprites.keycardSprite,
      kc.x,
      kc.y,
      GAME_CONFIG.rendering.pickupScale
    );
  }

  for (const vk of floor.vaultKeyPickups || []) {
    if (vk.collected) continue;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.5 + vk.y * 0.1);
    ctx.save();
    ctx.strokeStyle = vk.color;
    ctx.globalAlpha = 0.45 + pulse * 0.45;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(vk.x, vk.y + 4, 10 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const keySprite = sprites.vaultKeySprites?.[vk.keyId] || sprites.keycardSprite;
    drawCenteredPixelSprite(
      ctx,
      keySprite,
      vk.x,
      vk.y,
      GAME_CONFIG.rendering.pickupScale
    );
  }
}

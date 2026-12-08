import { ATMOSPHERE_MOODS, TILE_SIZE } from '../data/gameData.js';
import { isWallTile } from '../data/tileMaterials.js';

/**
 * Architectural 3/4 depth pass (wall drop-shadows, facade windows, street crosswalks)
 * and dynamic atmospheric lighting + weather overlay (rain, fireflies, mist, embers, glints).
 */

function tileHash(x, y) {
  return Math.abs(((x * 73856093) ^ (y * 19349663)) % 1009);
}

export function drawArchitecturalPolish(mctx, floor, district, venueKind = 'mansion') {
  const w = floor.width;
  const h = floor.height;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tile = floor.tiles[y][x];
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;

      // 1. Soft 3/4 wall drop-shadow onto floor tiles directly south of solid walls
      if (!isWallTile(tile) && tile !== 'void') {
        const north = y > 0 ? floor.tiles[y - 1][x] : null;
        if (isWallTile(north)) {
          mctx.fillStyle = 'rgba(10, 8, 18, 0.30)';
          mctx.fillRect(px, py, TILE_SIZE, 6);
          mctx.fillStyle = 'rgba(10, 8, 18, 0.14)';
          mctx.fillRect(px, py + 6, TILE_SIZE, 4);
        }
        const west = x > 0 ? floor.tiles[y][x - 1] : null;
        if (isWallTile(west)) {
          mctx.fillStyle = 'rgba(10, 8, 18, 0.16)';
          mctx.fillRect(px, py, 3, TILE_SIZE);
        }
      }

      // 2. Venue-distinct south facade architecture overlooking the street
      const facadeRow = h - 5;
      if (isWallTile(tile) && y === facadeRow && x >= 3 && x <= w - 4) {
        const south = floor.tiles[y + 1]?.[x];
        if (south === 'street' || south === 'sidewalk') {
          if (venueKind === 'storefront' && x % 2 === 0) {
            // Wide glass shop display window + striped boutique awning
            mctx.fillStyle = '#0F172A';
            mctx.fillRect(px + 2, py + 11, 28, 16);
            mctx.fillStyle = '#38BDF8';
            mctx.fillRect(px + 4, py + 13, 24, 12);
            mctx.fillStyle = '#E0F2FE';
            mctx.fillRect(px + 6, py + 14, 5, 9);
            mctx.fillStyle = '#FDE047';
            mctx.fillRect(px + 14, py + 18, 6, 5);
            for (let s = 0; s < 4; s++) {
              mctx.fillStyle = s % 2 === 0 ? '#DC2626' : '#FEF3C7';
              mctx.fillRect(px + 2 + s * 7, py + 6, 7, 6);
            }
          } else if (venueKind === 'docks' && x % 3 === 1) {
            // Industrial corrugated shutter + amber dock hazard stripes
            mctx.fillStyle = '#1E293B';
            mctx.fillRect(px + 4, py + 9, 24, 18);
            mctx.fillStyle = '#475569';
            for (let r = 0; r < 4; r++) mctx.fillRect(px + 6, py + 11 + r * 4, 20, 2);
            mctx.fillStyle = '#F59E0B';
            mctx.fillRect(px + 4, py + 25, 24, 3);
          } else if ((venueKind === 'bank' || venueKind === 'citadel') && x % 3 === 1) {
            // Classical granite columns + brass lintel window
            mctx.fillStyle = '#CBD5E1';
            mctx.fillRect(px + 2, py + 6, 5, 24);
            mctx.fillRect(px + 25, py + 6, 5, 24);
            mctx.fillStyle = '#1E293B';
            mctx.fillRect(px + 9, py + 11, 14, 14);
            mctx.fillStyle = district === 'citadel' ? '#38BDF8' : '#FDE047';
            mctx.fillRect(px + 11, py + 13, 10, 10);
            mctx.fillStyle = '#D97706';
            mctx.fillRect(px + 2, py + 6, 28, 3);
          } else if (x % 3 === 1) {
            // Mansion / gallery warm mullioned parlor window
            mctx.fillStyle = '#1E1410';
            mctx.fillRect(px + 6, py + 11, 20, 14);
            mctx.fillStyle = '#FDE047';
            mctx.fillRect(px + 8, py + 13, 7, 10);
            mctx.fillRect(px + 17, py + 13, 7, 10);
            mctx.fillStyle = '#FEF9C3';
            mctx.fillRect(px + 9, py + 14, 3, 4);
            mctx.fillRect(px + 18, py + 14, 3, 4);
            mctx.fillStyle = '#4A2C16';
            mctx.fillRect(px + 5, py + 24, 22, 3);
          }
        }
      }

      // 3. Venue-specific exterior surroundings (Harbor water & pilings for docks, shrubs/plaza elsewhere)
      const hash = tileHash(x, y);
      if (tile === 'void') {
        if (venueKind === 'docks' && y < h - 8) {
          mctx.fillStyle = '#0C3559';
          mctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          if ((x + y) % 2 === 0) {
            mctx.fillStyle = 'rgba(125, 211, 252, 0.25)';
            mctx.fillRect(px + 4, py + 10 + (hash % 10), 14, 2);
            mctx.fillRect(px + 14, py + 22, 10, 2);
          }
          if (hash % 7 === 0) {
            mctx.fillStyle = '#5C3A21';
            mctx.fillRect(px + 11, py + 10, 10, 10);
            mctx.fillStyle = '#92400E';
            mctx.fillRect(px + 13, py + 12, 6, 6);
          }
        } else if (hash % 5 === 0) {
          mctx.fillStyle = venueKind === 'storefront' ? '#64748B' : district === 'suburbs' ? '#86EFAC' : '#334155';
          mctx.fillRect(px + (hash % 20) + 4, py + ((hash >> 3) % 18) + 6, 3, 2);
        }
      } else if (tile === 'street' && y === h - 3 && x >= Math.floor(w / 2) - 5 && x <= Math.floor(w / 2) - 2) {
        mctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
        mctx.fillRect(px + 4, py + 4, 24, 4);
        mctx.fillRect(px + 4, py + 14, 24, 4);
        mctx.fillRect(px + 4, py + 24, 24, 4);
      } else if (tile === 'floor_carpet' && hash % 7 === 0) {
        mctx.fillStyle = 'rgba(255, 235, 160, 0.16)';
        mctx.fillRect(px + 12, py + 12, 8, 8);
      }
    }
  }
}

export function drawWorldLightingAndEffects(
  ctx,
  map,
  floor,
  elapsed,
  inBlackout,
  primaryVaultRevealed
) {
  // 1. Warm facade window light spill onto sidewalk on 1F
  if (floor.index === 0 && !inBlackout) {
    const facadeRow = floor.height - 5;
    for (let x = 4; x <= floor.width - 5; x++) {
      if (x % 3 !== 1 || !isWallTile(floor.tiles[facadeRow]?.[x])) continue;
      const gx = x * TILE_SIZE + 16;
      const gy = (facadeRow + 1) * TILE_SIZE + 8;
      ctx.fillStyle =
        map.district === 'citadel'
          ? 'rgba(56, 189, 248, 0.10)'
          : 'rgba(253, 224, 71, 0.12)';
      ctx.beginPath();
      ctx.ellipse(gx, gy, 18, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Animated fireplace ember glow & fountain water sparkles
  for (const prop of floor.props) {
    const cx = prop.tx * TILE_SIZE + 16;
    const cy = prop.ty * TILE_SIZE + 16;
    if (prop.kind === 'fireplace' && !inBlackout) {
      const flicker = 0.13 + Math.sin(elapsed * 9 + cx) * 0.04;
      ctx.fillStyle = `rgba(251, 146, 60, ${flicker})`;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 34, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'fountain') {
      const sparkle = (elapsed * 3.2 + prop.tx) % 1;
      ctx.fillStyle = `rgba(224, 242, 254, ${0.85 * (1 - sparkle)})`;
      ctx.fillRect(cx - 5 + Math.round(sparkle * 10), cy - 3, 2, 2);
      ctx.fillRect(cx + 3 - Math.round(sparkle * 8), cy + 2, 2, 2);
    }
  }

  // 3. Treasure glint sparkles on primary/side objectives & gold pickups
  for (const item of floor.interactables) {
    if (item.completed || (!item.isPrimary && !item.isSideObjective)) continue;
    if (item.isPrimary && !primaryVaultRevealed) continue;
    const phase = (elapsed * 1.4 + item.tx * 0.7) % 1;
    if (phase < 0.35) {
      const a = Math.sin((phase / 0.35) * Math.PI);
      const sx = item.tx * TILE_SIZE + 22;
      const sy = item.ty * TILE_SIZE + 8;
      ctx.fillStyle = `rgba(254, 249, 195, ${a})`;
      ctx.fillRect(sx - 3, sy, 7, 1);
      ctx.fillRect(sx, sy - 3, 1, 7);
    }
  }
}

export function drawScreenAtmosphere(ctx, map, view, elapsed) {
  const mood =
    ATMOSPHERE_MOODS.find((m) => m.id === map.atmosphereId) || ATMOSPHERE_MOODS[0];

  // Subtle ambient time-of-day color grade
  ctx.fillStyle = mood.tint;
  ctx.fillRect(0, 0, view.viewWidth, view.viewHeight);

  if (mood.particleKind === 'rain') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 197 + elapsed * 140) % (view.viewWidth + 80)) - 40;
      const ry = ((i * 131 + elapsed * 420) % (view.viewHeight + 40)) - 20;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 14);
    }
    ctx.stroke();
  } else if (mood.particleKind === 'firefly') {
    for (let i = 0; i < 18; i++) {
      const fx = ((i * 157 + Math.sin(elapsed * 0.6 + i) * 45) % view.viewWidth + view.viewWidth) % view.viewWidth;
      const fy = ((i * 97 + Math.cos(elapsed * 0.5 + i * 1.3) * 35) % view.viewHeight + view.viewHeight) % view.viewHeight;
      const glow = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 2.8 + i * 2.1));
      ctx.fillStyle = `rgba(253, 224, 71, ${glow})`;
      ctx.fillRect(Math.round(fx), Math.round(fy), 3, 3);
    }
  } else if (mood.particleKind === 'mist') {
    ctx.fillStyle = 'rgba(203, 213, 225, 0.05)';
    for (let i = 0; i < 6; i++) {
      const mx = ((i * 290 + elapsed * 18) % (view.viewWidth + 240)) - 120;
      const my = 120 + i * 125;
      ctx.beginPath();
      ctx.ellipse(mx, my, 150, 32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 16; i++) {
      const dx = ((i * 173 + elapsed * 14) % view.viewWidth);
      const dy = ((i * 109 + Math.sin(elapsed * 0.7 + i) * 20) % view.viewHeight + view.viewHeight) % view.viewHeight;
      ctx.fillStyle = 'rgba(254, 215, 170, 0.28)';
      ctx.fillRect(Math.round(dx), Math.round(dy), 2, 2);
    }
  }
}

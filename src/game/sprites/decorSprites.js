import { TILE_SIZE } from '../data/gameData.js';
import { VAULT_KEYS } from '../data/vaultKeys.js';

/**
 * Hand-authored 16-bit 32x32 sprites for rich room landmarks, Vault Keys, and interactive stations:
 * Air-Vent Crawlway, First-Aid Cabinet, Fountain, Fireplace, Statue, Display Case,
 * Dining Table, Vault Pillar, Crate Stack, and 4 color-coded Break-the-Safe Vault Keys.
 */

function makeSprite(drawFn, w = TILE_SIZE, h = TILE_SIZE) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx);
  return c;
}

export function createVaultKeySprites() {
  const out = {};
  for (const spec of VAULT_KEYS) {
    out[spec.id] = makeSprite((ctx) => {
      // Soft shadow beneath floating key
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.fillRect(8, 25, 16, 3);
      // Dark outline for key bow (left ring) and shaft
      ctx.fillStyle = '#090D16';
      ctx.fillRect(4, 9, 12, 12);
      ctx.fillRect(14, 12, 14, 6);
      ctx.fillRect(20, 17, 3, 5);
      ctx.fillRect(25, 17, 3, 6);
      // Colored key bow and rim
      ctx.fillStyle = spec.rim;
      ctx.fillRect(5, 10, 10, 10);
      ctx.fillStyle = spec.color;
      ctx.fillRect(6, 11, 8, 8);
      // Cutout hole inside key bow
      ctx.fillStyle = '#090D16';
      ctx.fillRect(8, 13, 4, 4);
      // Shaft and teeth
      ctx.fillStyle = spec.color;
      ctx.fillRect(14, 13, 13, 4);
      ctx.fillRect(21, 17, 2, 4);
      ctx.fillRect(25, 17, 2, 5);
      // Crisp 16-bit specular highlights
      ctx.fillStyle = spec.highlight;
      ctx.fillRect(6, 11, 5, 2);
      ctx.fillRect(15, 13, 11, 1);
      ctx.fillRect(25, 19, 1, 2);
    });
  }
  return out;
}

export function createExtraInteractiveSprites() {
  const ventGrate = makeSprite((ctx) => {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(3, 5, 26, 22);
    ctx.fillStyle = '#475569';
    ctx.fillRect(4, 6, 24, 20);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(6, 8, 20, 16);
    for (let y = 10; y <= 20; y += 4) {
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(7, y, 18, 2);
      ctx.fillStyle = '#090D16';
      ctx.fillRect(7, y + 2, 18, 1);
    }
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(5, 7, 2, 2);
    ctx.fillRect(25, 7, 2, 2);
    ctx.fillRect(5, 23, 2, 2);
    ctx.fillRect(25, 23, 2, 2);
  });

  const medkitStation = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(5, 26, 22, 4);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(5, 5, 22, 22);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(7, 7, 18, 18);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(7, 21, 18, 4);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(14, 10, 4, 12);
    ctx.fillRect(10, 14, 12, 4);
    ctx.fillStyle = '#34D399';
    ctx.fillRect(21, 9, 2, 2);
  });

  return {
    vent_grate: ventGrate,
    medkit_station: medkitStation,
  };
}

export function createLandmarkDecorSprites() {
  const fountain = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(2, 25, 28, 5);
    ctx.fillStyle = '#475569';
    ctx.fillRect(3, 7, 26, 20);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(4, 8, 24, 18);
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(6, 10, 20, 13);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(8, 12, 16, 9);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(10, 13, 5, 2);
    ctx.fillRect(18, 18, 4, 2);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(13, 7, 6, 9);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(14, 5, 4, 4);
  });

  const fireplace = makeSprite((ctx) => {
    ctx.fillStyle = '#291D18';
    ctx.fillRect(2, 4, 28, 25);
    ctx.fillStyle = '#6B4423';
    ctx.fillRect(3, 5, 26, 5);
    ctx.fillStyle = '#A16207';
    ctx.fillRect(4, 6, 24, 2);
    ctx.fillStyle = '#7C5440';
    ctx.fillRect(4, 10, 24, 18);
    ctx.fillStyle = '#1C1412';
    ctx.fillRect(9, 14, 14, 13);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(11, 20, 10, 6);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(13, 18, 6, 6);
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(15, 20, 2, 3);
  });

  const statue = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(6, 26, 20, 4);
    ctx.fillStyle = '#475569';
    ctx.fillRect(7, 17, 18, 11);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(9, 18, 14, 9);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(10, 10, 12, 8);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(11, 5, 10, 11);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(12, 6, 4, 4);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(12, 16, 8, 2);
  });

  const displayCase = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fillRect(4, 26, 24, 4);
    ctx.fillStyle = '#451A03';
    ctx.fillRect(4, 16, 24, 12);
    ctx.fillStyle = '#92400E';
    ctx.fillRect(6, 18, 20, 8);
    ctx.fillStyle = '#1E3A5F';
    ctx.fillRect(5, 5, 22, 13);
    ctx.fillStyle = '#7F1D1D';
    ctx.fillRect(7, 13, 18, 4);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(13, 9, 6, 6);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(14, 10, 3, 2);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
    ctx.fillRect(6, 6, 20, 11);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(8, 7, 3, 7);
  });

  const diningTable = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fillRect(2, 23, 28, 5);
    ctx.fillStyle = '#3F1D0B';
    ctx.fillRect(2, 8, 28, 16);
    ctx.fillStyle = '#7C3A16';
    ctx.fillRect(4, 10, 24, 12);
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(6, 13, 20, 6);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(14, 13, 4, 5);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(15, 11, 2, 2);
  });

  const vaultPillar = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(5, 26, 22, 4);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(6, 3, 20, 25);
    ctx.fillStyle = '#475569';
    ctx.fillRect(8, 5, 16, 21);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(10, 6, 4, 19);
    ctx.fillRect(17, 6, 3, 19);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(7, 4, 18, 3);
    ctx.fillRect(7, 24, 18, 3);
  });

  const crateStack = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    ctx.fillRect(3, 26, 26, 4);
    ctx.fillStyle = '#451A03';
    ctx.fillRect(4, 10, 24, 18);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(6, 12, 20, 14);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(6, 18, 20, 2);
    ctx.fillRect(15, 12, 2, 14);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(9, 4, 14, 9);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(11, 6, 10, 5);
  });

  const serverRack = makeSprite((ctx) => {
    ctx.fillStyle = '#020617';
    ctx.fillRect(5, 2, 22, 28);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(7, 4, 18, 24);
    for (let row = 0; row < 4; row++) {
      const y = 6 + row * 5;
      ctx.fillStyle = '#334155';
      ctx.fillRect(9, y, 14, 3);
      ctx.fillStyle = row % 2 === 0 ? '#22D3EE' : '#34D399';
      ctx.fillRect(19, y + 1, 2, 1);
    }
    ctx.fillStyle = '#475569';
    ctx.fillRect(7, 28, 18, 2);
  });

  const fileCart = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fillRect(4, 27, 25, 3);
    ctx.fillStyle = '#475569';
    ctx.fillRect(5, 7, 22, 19);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(7, 9, 18, 14);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(9, 11, 14, 4);
    ctx.fillRect(9, 17, 14, 4);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(8, 11, 2, 2);
    ctx.fillRect(8, 17, 2, 2);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(7, 25, 4, 4);
    ctx.fillRect(21, 25, 4, 4);
  });

  const receptionBench = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    ctx.fillRect(2, 26, 28, 3);
    ctx.fillStyle = '#312E81';
    ctx.fillRect(3, 8, 26, 17);
    ctx.fillStyle = '#6D28D9';
    ctx.fillRect(5, 10, 22, 12);
    ctx.fillStyle = '#A78BFA';
    ctx.fillRect(6, 11, 9, 7);
    ctx.fillRect(17, 11, 9, 7);
    ctx.fillStyle = '#111827';
    ctx.fillRect(5, 24, 3, 5);
    ctx.fillRect(24, 24, 3, 5);
  });

  const barCart = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fillRect(4, 27, 24, 3);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(5, 7, 22, 20);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(7, 9, 18, 5);
    ctx.fillRect(7, 19, 18, 5);
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(10, 11, 3, 3);
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(17, 11, 3, 3);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(10, 21, 8, 2);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(6, 25, 4, 4);
    ctx.fillRect(22, 25, 4, 4);
  });

  return {
    fountain,
    fireplace,
    statue,
    display_case: displayCase,
    dining_table: diningTable,
    vault_pillar: vaultPillar,
    crate_stack: crateStack,
    server_rack: serverRack,
    file_cart: fileCart,
    reception_bench: receptionBench,
    bar_cart: barCart,
  };
}

import { TILE_SIZE } from '../data/gameData.js';

/**
 * 16-bit interactive props, hiding spots, loot pickups, street decor, and getaway van
 * with dark pixel outlines, highlights, and drop shadows.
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

export function createPropSprites() {
  const safe = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(4, 27, 24, 3);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(3, 3, 26, 26);
    ctx.fillStyle = '#475569';
    ctx.fillRect(5, 5, 22, 22);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(5, 5, 22, 3);
    ctx.fillStyle = '#334155';
    ctx.fillRect(7, 8, 18, 17);
    // Steel door hinges
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(5, 9, 2, 4);
    ctx.fillRect(5, 19, 2, 4);
    // Brass combination dial & spoke handle
    ctx.fillStyle = '#B45309';
    ctx.fillRect(12, 12, 8, 8);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(13, 13, 6, 6);
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(14, 14, 2, 2);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(15, 15, 2, 2);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(22, 11, 2, 10);
  });

  const vaultTerminal = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(4, 27, 24, 3);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(3, 2, 26, 27);
    ctx.fillStyle = '#334155';
    ctx.fillRect(5, 4, 22, 23);
    ctx.fillStyle = '#475569';
    ctx.fillRect(5, 4, 22, 2);
    // Glowing emerald CRT screen with scanlines
    ctx.fillStyle = '#064E3B';
    ctx.fillRect(7, 6, 18, 12);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(8, 7, 16, 10);
    ctx.fillStyle = '#065F46';
    ctx.fillRect(8, 9, 16, 1);
    ctx.fillRect(8, 12, 16, 1);
    ctx.fillRect(8, 15, 16, 1);
    ctx.fillStyle = '#A7F3D0';
    ctx.fillRect(9, 8, 9, 1);
    ctx.fillRect(9, 11, 12, 1);
    // Keyboard deck + status LED
    ctx.fillStyle = '#64748B';
    ctx.fillRect(7, 20, 18, 5);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(8, 21, 12, 2);
    ctx.fillStyle = '#34D399';
    ctx.fillRect(22, 21, 2, 2);
  });

  const paintingSafe = makeSprite((ctx) => {
    ctx.fillStyle = '#451A03';
    ctx.fillRect(2, 3, 28, 24);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(3, 4, 26, 22);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(5, 6, 22, 18);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(5, 6, 22, 1);
    // 16-bit sky + harbor painting inside gilt frame
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(7, 8, 18, 9);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(7, 12, 18, 5);
    ctx.fillStyle = '#059669';
    ctx.fillRect(7, 17, 18, 5);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(19, 9, 3, 3);
  });

  const lootCase = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(5, 25, 22, 3);
    ctx.fillStyle = '#290E02';
    ctx.fillRect(4, 7, 24, 19);
    ctx.fillStyle = '#92400E';
    ctx.fillRect(6, 9, 20, 15);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(6, 9, 20, 3);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(6, 15, 20, 2);
    ctx.fillRect(14, 13, 4, 5);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(12, 5, 8, 2);
  });

  const documentStash = makeSprite((ctx) => {
    ctx.fillStyle = '#451A03';
    ctx.fillRect(3, 6, 26, 20);
    ctx.fillStyle = '#92400E';
    ctx.fillRect(5, 8, 22, 16);
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(7, 9, 12, 14);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(13, 11, 12, 13);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(15, 14, 8, 2);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(15, 18, 7, 1);
    ctx.fillRect(15, 20, 5, 1);
  });

  const fuseBox = makeSprite((ctx) => {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(5, 3, 22, 26);
    ctx.fillStyle = '#475569';
    ctx.fillRect(7, 5, 18, 22);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(7, 5, 18, 2);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(14, 9, 4, 6);
    ctx.fillRect(12, 14, 4, 6);
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(15, 10, 2, 2);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(20, 8, 3, 3);
  });

  const alarmPanel = makeSprite((ctx) => {
    ctx.fillStyle = '#2B0606';
    ctx.fillRect(5, 4, 22, 24);
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(7, 6, 18, 20);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(7, 6, 18, 3);
    ctx.fillStyle = '#F87171';
    ctx.fillRect(11, 10, 10, 6);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(9, 19, 14, 3);
  });

  const cctvTerminal = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(3, 26, 26, 3);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(2, 4, 28, 23);
    ctx.fillStyle = '#334155';
    ctx.fillRect(4, 6, 24, 19);
    // Dual CRT monitors
    ctx.fillStyle = '#020617';
    ctx.fillRect(5, 7, 10, 9);
    ctx.fillRect(17, 7, 10, 9);
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(6, 8, 8, 7);
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(18, 8, 8, 7);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(7, 9, 4, 2);
    ctx.fillRect(19, 9, 4, 2);
    // Blinking REC dot & desk console
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(23, 13, 2, 2);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(6, 18, 20, 6);
  });

  const hidingCabinet = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(4, 28, 24, 3);
    ctx.fillStyle = '#291203';
    ctx.fillRect(3, 1, 26, 29);
    ctx.fillStyle = '#713F12';
    ctx.fillRect(5, 3, 10, 25);
    ctx.fillRect(17, 3, 10, 25);
    ctx.fillStyle = '#A16207';
    ctx.fillRect(5, 3, 10, 2);
    ctx.fillRect(17, 3, 10, 2);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(13, 14, 2, 4);
    ctx.fillRect(17, 14, 2, 4);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(7, 6, 3, 2);
  });

  const hidingDesk = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(2, 25, 28, 3);
    ctx.fillStyle = '#2B1002';
    ctx.fillRect(1, 5, 30, 21);
    ctx.fillStyle = '#92400E';
    ctx.fillRect(3, 7, 26, 15);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(3, 7, 26, 2);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(10, 14, 12, 10);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(13, 10, 6, 2);
  });

  const hidingCurtain = makeSprite((ctx) => {
    ctx.fillStyle = '#854D0E';
    ctx.fillRect(2, 2, 28, 4);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(3, 3, 26, 1);
    ctx.fillStyle = '#7F1D1D';
    ctx.fillRect(4, 6, 24, 24);
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(6, 6, 4, 24);
    ctx.fillRect(14, 6, 4, 24);
    ctx.fillRect(22, 6, 4, 24);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(7, 6, 1, 24);
    ctx.fillRect(15, 6, 1, 24);
    ctx.fillRect(23, 6, 1, 24);
  });

  return {
    safe,
    vault_terminal: vaultTerminal,
    painting_safe: paintingSafe,
    loot_case: lootCase,
    document_stash: documentStash,
    fuse_box: fuseBox,
    alarm_panel: alarmPanel,
    alarm_box: alarmPanel,
    cctv_terminal: cctvTerminal,
    hiding_cabinet: hidingCabinet,
    hiding_desk: hidingDesk,
    hiding_curtain: hidingCurtain,
    locked_door: safe,
  };
}

export function createEnvPropSprites() {
  const plant = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(9, 27, 14, 3);
    ctx.fillStyle = '#7C2D12';
    ctx.fillRect(9, 17, 14, 12);
    ctx.fillStyle = '#C2410C';
    ctx.fillRect(10, 18, 12, 10);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(9, 16, 14, 3);
    ctx.fillStyle = '#14532D';
    ctx.fillRect(6, 7, 20, 11);
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(8, 5, 16, 11);
    ctx.fillStyle = '#4ADE80';
    ctx.fillRect(10, 4, 10, 6);
  });

  const bookshelf = makeSprite((ctx) => {
    ctx.fillStyle = '#290E02';
    ctx.fillRect(2, 1, 28, 30);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(4, 3, 24, 26);
    const colors = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#A855F7'];
    for (let row = 0; row < 3; row++) {
      ctx.fillStyle = '#451A03';
      ctx.fillRect(5, 11 + row * 8, 22, 2);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = colors[(i + row) % colors.length];
        ctx.fillRect(6 + i * 4, 5 + row * 8, 3, 6);
      }
    }
  });

  const desk = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(2, 24, 28, 3);
    ctx.fillStyle = '#290E02';
    ctx.fillRect(1, 6, 30, 19);
    ctx.fillStyle = '#A16207';
    ctx.fillRect(3, 8, 26, 15);
    ctx.fillStyle = '#CA8A04';
    ctx.fillRect(3, 8, 26, 2);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(17, 11, 8, 6);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(18, 13, 6, 1);
  });

  const sofa = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(3, 24, 26, 3);
    ctx.fillStyle = '#450A0A';
    ctx.fillRect(2, 7, 28, 18);
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(4, 9, 24, 14);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(6, 11, 9, 8);
    ctx.fillRect(17, 11, 9, 8);
    ctx.fillStyle = '#FCA5A5';
    ctx.fillRect(7, 11, 7, 2);
    ctx.fillRect(18, 11, 7, 2);
  });

  const tree = makeSprite((ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(7, 26, 18, 4);
    ctx.fillStyle = '#451A03';
    ctx.fillRect(12, 18, 8, 11);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(13, 18, 5, 11);
    ctx.fillStyle = '#052E16';
    ctx.fillRect(4, 5, 24, 15);
    ctx.fillStyle = '#15803D';
    ctx.fillRect(6, 3, 20, 15);
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(8, 4, 15, 10);
    ctx.fillStyle = '#86EFAC';
    ctx.fillRect(10, 5, 7, 4);
  });

  const lamp = makeSprite((ctx) => {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(14, 12, 4, 17);
    ctx.fillRect(10, 27, 12, 3);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(10, 4, 12, 9);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(11, 5, 10, 7);
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(13, 6, 6, 4);
  });

  return { plant, bookshelf, desk, sofa, tree, lamp };
}

export function createPickupAndVanSprites() {
  const billStack = makeSprite((ctx) => {
    ctx.fillStyle = '#022C22';
    ctx.fillRect(6, 10, 20, 13);
    ctx.fillStyle = '#059669';
    ctx.fillRect(7, 11, 18, 11);
    ctx.fillStyle = '#34D399';
    ctx.fillRect(8, 12, 16, 8);
    ctx.fillStyle = '#A7F3D0';
    ctx.fillRect(9, 13, 14, 2);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(14, 11, 4, 11);
  });

  const coinJar = makeSprite((ctx) => {
    ctx.fillStyle = '#451A03';
    ctx.fillRect(9, 9, 14, 15);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(10, 10, 12, 13);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(11, 11, 10, 10);
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(12, 12, 3, 4);
  });

  const goldBar = makeSprite((ctx) => {
    ctx.fillStyle = '#451A03';
    ctx.fillRect(5, 11, 22, 12);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(6, 12, 20, 10);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(8, 13, 16, 7);
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(10, 14, 10, 2);
  });

  const keycardSprite = makeSprite((ctx) => {
    ctx.fillStyle = '#082F49';
    ctx.fillRect(6, 9, 20, 14);
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(7, 10, 18, 12);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(8, 11, 16, 9);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(10, 14, 5, 4);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(17, 13, 5, 2);
  });

  const vanSprite = makeSprite((ctx) => {
    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(3, 33, 58, 5);
    // Pixel tires protruding at wheel wells
    ctx.fillStyle = '#090D16';
    ctx.fillRect(11, 4, 10, 4);
    ctx.fillRect(43, 4, 10, 4);
    ctx.fillRect(11, 32, 10, 4);
    ctx.fillRect(43, 32, 10, 4);
    // Van outer body + 1px dark outline
    ctx.fillStyle = '#090D16';
    ctx.fillRect(3, 6, 58, 28);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(5, 8, 54, 24);
    // Roof panel + metallic highlight
    ctx.fillStyle = '#334155';
    ctx.fillRect(7, 10, 35, 20);
    ctx.fillStyle = '#475569';
    ctx.fillRect(9, 11, 31, 3);
    // Side mirrors
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(44, 4, 3, 3);
    ctx.fillRect(44, 33, 3, 3);
    // Angled cyan windshield with pixel glare
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(44, 10, 11, 20);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(45, 11, 9, 18);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(46, 12, 3, 8);
    ctx.fillRect(50, 18, 2, 8);
    // Emerald getaway stripe
    ctx.fillStyle = '#10B981';
    ctx.fillRect(11, 18, 27, 4);
    ctx.fillStyle = '#6EE7B7';
    ctx.fillRect(11, 18, 27, 1);
    // Warm front headlights & red rear brake lights
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(58, 9, 3, 5);
    ctx.fillRect(58, 26, 3, 5);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(3, 9, 2, 5);
    ctx.fillRect(3, 26, 2, 5);
  }, 64, 40);

  return {
    cashSprites: {
      bill_stack: billStack,
      coin_jar: coinJar,
      gold_bar: goldBar,
      bills: billStack,
      coins: coinJar,
      gems: goldBar,
    },
    keycardSprite,
    vanSprite,
  };
}

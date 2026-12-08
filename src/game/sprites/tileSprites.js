import { TILE_SIZE } from '../data/gameData.js';

/**
 * Crisp 8-bit/16-bit flattened 3/4 tile generator (32x32).
 * Built with dark pixel outlines, bevel highlights, dithering, and architectural depth.
 */

function makeTile(drawFn) {
  const c = document.createElement('canvas');
  c.width = TILE_SIZE;
  c.height = TILE_SIZE;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx);
  return c;
}

const DISTRICT_PALETTES = {
  suburbs: {
    wallCap: '#3E251A',
    wallCapHi: '#734530',
    wallTop: '#965A3D',
    wallFace: '#BD7148',
    wallFaceLit: '#D4875B',
    wallFaceDim: '#A35C37',
    wallMortar: '#47281B',
    carpetBase: '#196B50',
    carpetLight: '#289470',
    carpetDark: '#124D3A',
    carpetGold: '#F4C44E',
    voidGrass: '#1D4435',
    voidGrassDark: '#163529',
    voidBlade: '#2F6E56',
    voidBladeHi: '#429172',
  },
  financial: {
    wallCap: '#1E293B',
    wallCapHi: '#475569',
    wallTop: '#5B708A',
    wallFace: '#768AA6',
    wallFaceLit: '#93A7C2',
    wallFaceDim: '#5E718A',
    wallMortar: '#263345',
    carpetBase: '#781A36',
    carpetLight: '#A6284D',
    carpetDark: '#521024',
    carpetGold: '#F5C451',
    voidGrass: '#182B3A',
    voidGrassDark: '#11202C',
    voidBlade: '#27465C',
    voidBladeHi: '#3A627D',
  },
  citadel: {
    wallCap: '#131929',
    wallCapHi: '#354263',
    wallTop: '#3E4D73',
    wallFace: '#51628C',
    wallFaceLit: '#6A7EAD',
    wallFaceDim: '#3F4E73',
    wallMortar: '#182033',
    carpetBase: '#452463',
    carpetLight: '#683894',
    carpetDark: '#2E1645',
    carpetGold: '#FACC15',
    voidGrass: '#141E30',
    voidGrassDark: '#0E1524',
    voidBlade: '#22334F',
    voidBladeHi: '#334C73',
  },
};

export function createDistrictTiles(district) {
  const p = DISTRICT_PALETTES[district] || DISTRICT_PALETTES.suburbs;

  const voidTile = makeTile((ctx) => {
    ctx.fillStyle = p.voidGrass;
    ctx.fillRect(0, 0, 32, 32);
    // Subtle 16-bit checkerboard dither
    ctx.fillStyle = p.voidGrassDark;
    for (let y = 0; y < 32; y += 8) {
      for (let x = (y % 16 === 0 ? 0 : 4); x < 32; x += 8) {
        ctx.fillRect(x, y, 4, 4);
      }
    }
    // Layered grass tufts
    const tufts = [
      [4, 6],
      [20, 17],
      [11, 24],
      [25, 5],
    ];
    for (const [tx, ty] of tufts) {
      ctx.fillStyle = p.voidBlade;
      ctx.fillRect(tx, ty, 2, 4);
      ctx.fillRect(tx + 2, ty + 1, 2, 3);
      ctx.fillStyle = p.voidBladeHi;
      ctx.fillRect(tx, ty, 1, 2);
    }
    if (district === 'suburbs') {
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(25, 9, 2, 2);
      ctx.fillStyle = '#FEF9C3';
      ctx.fillRect(25, 9, 1, 1);
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(7, 22, 2, 2);
    }
  });

  const wall = makeTile((ctx) => {
    // 3/4 Top roof cap with pixel bevel
    ctx.fillStyle = p.wallCap;
    ctx.fillRect(0, 0, 32, 11);
    ctx.fillStyle = p.wallCapHi;
    ctx.fillRect(0, 1, 32, 2);
    ctx.fillStyle = p.wallTop;
    ctx.fillRect(1, 3, 30, 6);
    ctx.fillStyle = p.wallCap;
    ctx.fillRect(0, 9, 32, 2);

    // Brick wall front face
    ctx.fillStyle = p.wallFace;
    ctx.fillRect(0, 11, 32, 18);

    // Alternating shaded bricks for tactile 16-bit texture
    ctx.fillStyle = p.wallFaceDim;
    ctx.fillRect(11, 12, 13, 6);
    ctx.fillRect(0, 20, 4, 6);
    ctx.fillRect(19, 20, 13, 6);

    // Top-edge brick specular highlights
    ctx.fillStyle = p.wallFaceLit;
    ctx.fillRect(1, 12, 8, 1);
    ctx.fillRect(25, 12, 6, 1);
    ctx.fillRect(6, 20, 11, 1);
    ctx.fillRect(2, 27, 9, 1);
    ctx.fillRect(16, 27, 12, 1);

    // Crisp mortar seams
    ctx.fillStyle = p.wallMortar;
    ctx.fillRect(0, 11, 32, 1);
    ctx.fillRect(0, 18, 32, 2);
    ctx.fillRect(0, 26, 32, 1);
    ctx.fillRect(10, 11, 2, 7);
    ctx.fillRect(24, 11, 2, 7);
    ctx.fillRect(4, 19, 2, 7);
    ctx.fillRect(18, 19, 2, 7);
    ctx.fillRect(12, 26, 2, 4);

    // Ground contact shadow
    ctx.fillStyle = '#0B0F19';
    ctx.fillRect(0, 29, 32, 3);
  });

  const floorWood = makeTile((ctx) => {
    ctx.fillStyle = '#C48A52';
    ctx.fillRect(0, 0, 32, 32);
    // Warm alternating plank bands
    ctx.fillStyle = '#D9A46A';
    ctx.fillRect(0, 1, 32, 6);
    ctx.fillRect(0, 17, 32, 6);
    ctx.fillStyle = '#B87E48';
    ctx.fillRect(0, 9, 32, 6);
    ctx.fillRect(0, 25, 32, 6);
    // Highlight grain streaks
    ctx.fillStyle = '#E8BE8B';
    ctx.fillRect(2, 2, 8, 1);
    ctx.fillRect(18, 18, 9, 1);
    ctx.fillRect(6, 11, 6, 1);
    ctx.fillRect(22, 27, 7, 1);
    // Plank groove lines
    ctx.fillStyle = '#87572E';
    ctx.fillRect(0, 0, 32, 1);
    ctx.fillRect(0, 8, 32, 1);
    ctx.fillRect(0, 16, 32, 1);
    ctx.fillRect(0, 24, 32, 1);
    // Staggered vertical joints + pixel nails
    const joints = [
      [14, 0],
      [26, 8],
      [8, 16],
      [22, 24],
    ];
    for (const [jx, jy] of joints) {
      ctx.fillStyle = '#87572E';
      ctx.fillRect(jx, jy, 1, 8);
      ctx.fillStyle = '#5E3B1D';
      ctx.fillRect(jx - 2, jy + 3, 1, 1);
      ctx.fillRect(jx + 2, jy + 5, 1, 1);
    }
  });

  const floorMarble = makeTile((ctx) => {
    ctx.fillStyle = '#E8E1D3';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#D4CAB6';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillRect(16, 16, 16, 16);
    // Specular tile bevels
    ctx.fillStyle = '#FAF7F0';
    ctx.fillRect(1, 1, 13, 2);
    ctx.fillRect(1, 1, 2, 13);
    ctx.fillRect(17, 17, 13, 2);
    ctx.fillRect(17, 17, 2, 13);
    // Subtle diagonal marble veining
    ctx.fillStyle = '#C4B9A3';
    ctx.fillRect(5, 8, 3, 1);
    ctx.fillRect(8, 9, 3, 1);
    ctx.fillRect(21, 5, 4, 1);
    ctx.fillRect(24, 6, 3, 1);
    // Tile grout
    ctx.fillStyle = '#A89D88';
    ctx.fillRect(0, 15, 32, 1);
    ctx.fillRect(15, 0, 1, 32);
    ctx.fillRect(0, 31, 32, 1);
    ctx.fillRect(31, 0, 1, 32);
  });

  const floorCarpet = makeTile((ctx) => {
    ctx.fillStyle = p.carpetDark;
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = p.carpetBase;
    ctx.fillRect(1, 1, 30, 30);
    ctx.fillStyle = p.carpetLight;
    ctx.fillRect(3, 3, 26, 26);
    ctx.fillStyle = p.carpetBase;
    ctx.fillRect(6, 6, 20, 20);
    // Woven gold trim + ornate pixel corner diamonds
    ctx.fillStyle = p.carpetGold;
    ctx.fillRect(3, 3, 26, 1);
    ctx.fillRect(3, 28, 26, 1);
    ctx.fillRect(3, 3, 1, 26);
    ctx.fillRect(28, 3, 1, 26);
    ctx.fillRect(15, 13, 2, 6);
    ctx.fillRect(13, 15, 6, 2);
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(15, 15, 2, 2);
  });

  const floorVault = makeTile((ctx) => {
    ctx.fillStyle = '#526178';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#7587A1';
    ctx.fillRect(1, 1, 30, 30);
    ctx.fillStyle = '#92A5BF';
    ctx.fillRect(1, 1, 29, 2);
    ctx.fillRect(1, 1, 2, 29);
    // Diamond-plate tread ticks
    ctx.fillStyle = '#5C6D85';
    for (let y = 7; y <= 23; y += 8) {
      for (let x = 7; x <= 23; x += 8) {
        ctx.fillRect(x, y, 4, 2);
      }
    }
    // Steel seams & bright corner rivets
    ctx.fillStyle = '#394557';
    ctx.fillRect(0, 30, 32, 2);
    ctx.fillRect(30, 0, 2, 32);
    const rivets = [
      [3, 3],
      [27, 3],
      [3, 27],
      [27, 27],
    ];
    for (const [rx, ry] of rivets) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx, ry, 2, 2);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(rx, ry, 1, 1);
    }
  });

  const creakyFloor = makeTile((ctx) => {
    ctx.drawImage(floorWood, 0, 0);
    ctx.fillStyle = '#4A2A12';
    ctx.fillRect(4, 10, 24, 2);
    ctx.fillRect(8, 21, 16, 2);
    ctx.fillRect(14, 12, 2, 5);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(6, 12, 4, 1);
    ctx.fillRect(20, 23, 4, 1);
  });

  const shadowCover = makeTile((ctx) => {
    ctx.drawImage(district === 'suburbs' ? floorWood : floorVault, 0, 0);
    ctx.fillStyle = 'rgba(8, 14, 30, 0.58)';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.fillRect(2, 2, 5, 1);
    ctx.fillRect(2, 2, 1, 5);
    ctx.fillRect(25, 29, 5, 1);
    ctx.fillRect(29, 25, 1, 5);
  });

  const street = makeTile((ctx) => {
    ctx.fillStyle = '#2F3645';
    ctx.fillRect(0, 0, 32, 32);
    // Asphalt speckle dither
    ctx.fillStyle = '#3A4354';
    ctx.fillRect(4, 12, 2, 2);
    ctx.fillRect(18, 16, 2, 2);
    ctx.fillRect(26, 25, 2, 2);
    ctx.fillRect(10, 27, 2, 2);
    // Raised sidewalk curb with bevel
    ctx.fillStyle = '#64748B';
    ctx.fillRect(0, 0, 32, 6);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(1, 1, 13, 2);
    ctx.fillRect(17, 1, 13, 2);
    ctx.fillStyle = '#475569';
    ctx.fillRect(15, 0, 1, 6);
    ctx.fillStyle = '#1E2430';
    ctx.fillRect(0, 6, 32, 2);
    // Crisp road dash
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(5, 20, 11, 2);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(5, 20, 11, 1);
  });

  const extraction = makeTile((ctx) => {
    ctx.drawImage(street, 0, 0);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
    ctx.fillRect(2, 2, 28, 28);
    ctx.fillStyle = '#34D399';
    ctx.fillRect(2, 2, 8, 2);
    ctx.fillRect(2, 2, 2, 8);
    ctx.fillRect(22, 2, 8, 2);
    ctx.fillRect(28, 2, 2, 8);
    ctx.fillRect(2, 28, 8, 2);
    ctx.fillRect(2, 22, 2, 8);
    ctx.fillRect(22, 28, 8, 2);
    ctx.fillRect(28, 22, 2, 8);
  });

  const sidewalk = makeTile((ctx) => {
    ctx.fillStyle = '#A8B2BF';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#CBD5DF';
    ctx.fillRect(0, 1, 32, 2);
    ctx.fillStyle = '#718096';
    ctx.fillRect(0, 14, 32, 2);
    ctx.fillRect(0, 28, 32, 4);
    ctx.fillStyle = '#8F9DAC';
    ctx.fillRect(15, 0, 2, 14);
    ctx.fillRect(7, 16, 2, 12);
    ctx.fillRect(24, 16, 2, 12);
  });

  const doorOpen = makeTile((ctx) => {
    ctx.drawImage(district === 'suburbs' ? floorWood : floorMarble, 0, 0);
    ctx.fillStyle = '#2B170A';
    ctx.fillRect(0, 0, 4, 32);
    ctx.fillRect(28, 0, 4, 32);
    ctx.fillStyle = '#7C4B24';
    ctx.fillRect(1, 1, 2, 30);
    ctx.fillRect(29, 1, 2, 30);
    // Swung-open door leaf tucked against left jamb
    ctx.fillStyle = '#A66A38';
    ctx.fillRect(4, 2, 3, 26);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(5, 24, 2, 2);
  });

  const doorClosed = makeTile((ctx) => {
    ctx.drawImage(floorWood, 0, 0);
    ctx.fillStyle = '#261409';
    ctx.fillRect(1, 1, 30, 30);
    ctx.fillStyle = '#6B3E1C';
    ctx.fillRect(2, 2, 28, 28);
    ctx.fillStyle = '#9C6232';
    ctx.fillRect(4, 4, 24, 24);
    ctx.fillStyle = '#B87A45';
    ctx.fillRect(4, 4, 24, 2);
    // Recessed 16-bit door panels
    ctx.fillStyle = '#754520';
    ctx.fillRect(7, 8, 18, 7);
    ctx.fillRect(7, 18, 18, 7);
    ctx.fillStyle = '#543014';
    ctx.fillRect(7, 8, 18, 1);
    ctx.fillRect(7, 18, 18, 1);
    // Iron hinges + brass doorknob
    ctx.fillStyle = '#334155';
    ctx.fillRect(3, 7, 2, 4);
    ctx.fillRect(3, 21, 2, 4);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(22, 14, 4, 5);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(23, 15, 3, 3);
  });

  const doorLocked = makeTile((ctx) => {
    ctx.drawImage(doorClosed, 0, 0);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(3, 11, 26, 6);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(4, 12, 24, 3);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(11, 10, 10, 10);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(12, 11, 8, 8);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(15, 13, 2, 4);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(24, 7, 3, 3);
  });

  const shutterClosed = makeTile((ctx) => {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 0, 32, 32);
    for (let y = 2; y < 30; y += 5) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(2, y, 28, 4);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(2, y, 28, 1);
    }
    ctx.fillStyle = '#7F1D1D';
    ctx.fillRect(12, 12, 8, 8);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(13, 13, 6, 6);
    ctx.fillStyle = '#FCA5A5';
    ctx.fillRect(14, 14, 2, 2);
  });

  const stairsUp = makeTile((ctx) => {
    ctx.fillStyle = '#24150C';
    ctx.fillRect(0, 0, 32, 32);
    // Side oak handrails
    ctx.fillStyle = '#6B3F1E';
    ctx.fillRect(1, 1, 3, 30);
    ctx.fillRect(28, 1, 3, 30);
    ctx.fillStyle = '#B87A45';
    ctx.fillRect(2, 2, 1, 28);
    ctx.fillRect(29, 2, 1, 28);
    // 5 Ascending steps (brighter near top)
    const tones = ['#F0C58A', '#DFAD6E', '#C99557', '#B27E43', '#966531'];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = tones[i];
      ctx.fillRect(4, 3 + i * 5, 24, 4);
      ctx.fillStyle = '#422512';
      ctx.fillRect(4, 7 + i * 5, 24, 1);
    }
    // Crisp 8-bit green UP chevron
    ctx.fillStyle = '#064E3B';
    ctx.fillRect(11, 8, 10, 12);
    ctx.fillStyle = '#34D399';
    ctx.fillRect(15, 9, 2, 10);
    ctx.fillRect(13, 11, 6, 2);
    ctx.fillRect(12, 13, 8, 2);
  });

  const stairsDown = makeTile((ctx) => {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 32, 32);
    // Steel side rails
    ctx.fillStyle = '#475569';
    ctx.fillRect(1, 1, 3, 30);
    ctx.fillRect(28, 1, 3, 30);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(2, 2, 1, 28);
    ctx.fillRect(29, 2, 1, 28);
    // 5 Descending steps (darker deeper down)
    const tones = ['#94A3B8', '#7B8CA3', '#64748B', '#4E5D73', '#364357'];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = tones[i];
      ctx.fillRect(4, 3 + i * 5, 24, 4);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(4, 7 + i * 5, 24, 1);
    }
    // Crisp 8-bit gold DOWN chevron
    ctx.fillStyle = '#451A03';
    ctx.fillRect(11, 10, 10, 12);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(15, 11, 2, 10);
    ctx.fillRect(12, 16, 8, 2);
    ctx.fillRect(13, 18, 6, 2);
  });

  return {
    void: voidTile,
    wall,
    floor_wood: floorWood,
    floor_marble: floorMarble,
    floor_carpet: floorCarpet,
    floor_vault: floorVault,
    creaky_floor: creakyFloor,
    shadow_cover: shadowCover,
    street,
    sidewalk,
    extraction,
    door_open: doorOpen,
    door_closed: doorClosed,
    door_locked: doorLocked,
    shutter_closed: shutterClosed,
    stairs_up: stairsUp,
    stairs_down: stairsDown,
  };
}

import { TILE_SIZE } from '../data/gameData.js';

/**
 * 16-bit flattened 3/4 pixel-art character sprites (4 walk frames per actor)
 * with 1px dark outlines, two-tone shading, animated limbs, and role accessories.
 */

function makeActorFrame(spec, stepIndex) {
  const c = document.createElement('canvas');
  c.width = TILE_SIZE;
  c.height = TILE_SIZE;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const bob = stepIndex % 2 === 1 ? -1 : 0;
  const leftFootY = stepIndex === 1 ? 25 : 27;
  const rightFootY = stepIndex === 3 ? 25 : 27;
  const leftArmY = stepIndex === 3 ? 16 : 18;
  const rightArmY = stepIndex === 1 ? 16 : 18;

  // Ground shadow ellipse (pixelated)
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(9, 28, 14, 3);
  ctx.fillRect(11, 27, 10, 4);

  // Boots / Trousers
  ctx.fillStyle = '#090D16';
  ctx.fillRect(9, leftFootY, 6, 4);
  ctx.fillRect(17, rightFootY, 6, 4);
  ctx.fillStyle = spec.pants;
  ctx.fillRect(10, leftFootY, 4, 2);
  ctx.fillRect(18, rightFootY, 4, 2);
  ctx.fillStyle = spec.boots;
  ctx.fillRect(10, leftFootY + 2, 4, 2);
  ctx.fillRect(18, rightFootY + 2, 4, 2);

  // Swinging pixel arms
  ctx.fillStyle = spec.outline;
  ctx.fillRect(5, leftArmY + bob, 4, 8);
  ctx.fillRect(23, rightArmY + bob, 4, 8);
  ctx.fillStyle = spec.bodyDark;
  ctx.fillRect(6, leftArmY + 1 + bob, 2, 4);
  ctx.fillRect(24, rightArmY + 1 + bob, 2, 4);
  ctx.fillStyle = spec.glove || spec.skin;
  ctx.fillRect(6, leftArmY + 5 + bob, 2, 2);
  ctx.fillRect(24, rightArmY + 5 + bob, 2, 2);

  // Torso outline + two-tone shaded jacket/uniform
  ctx.fillStyle = spec.outline;
  ctx.fillRect(8, 14 + bob, 16, 13);
  ctx.fillStyle = spec.body;
  ctx.fillRect(9, 15 + bob, 14, 11);
  ctx.fillStyle = spec.bodyLight;
  ctx.fillRect(10, 15 + bob, 12, 3);
  ctx.fillStyle = spec.bodyDark;
  ctx.fillRect(9, 23 + bob, 14, 3);

  // Belt & buckle
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(9, 22 + bob, 14, 2);
  ctx.fillStyle = spec.beltBuckle || '#FACC15';
  ctx.fillRect(15, 22 + bob, 2, 2);

  // Role chest accents (scarf, badge, vest, tie)
  if (spec.role === 'thief') {
    // Emerald bandana scarf + utility pouch
    ctx.fillStyle = '#10B981';
    ctx.fillRect(10, 14 + bob, 12, 3);
    ctx.fillStyle = '#6EE7B7';
    ctx.fillRect(11, 14 + bob, 6, 1);
    ctx.fillStyle = '#34D399';
    ctx.fillRect(19, 17 + bob, 3, 2);
  } else if (spec.role === 'cop') {
    // Gold police star badge + collar + silver trim
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(13, 15 + bob, 6, 3);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(18, 17 + bob, 3, 3);
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(19, 18 + bob, 1, 1);
  } else if (spec.role === 'guard') {
    // Yellow shoulder tabs + silver flashlight at belt
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(9, 15 + bob, 3, 2);
    ctx.fillRect(20, 15 + bob, 3, 2);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(10, 21 + bob, 2, 3);
  } else if (spec.role === 'enforcer') {
    // Heavy armor chestplate + crimson stripe
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(10, 16 + bob, 12, 6);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(11, 17 + bob, 10, 2);
    ctx.fillStyle = '#FCA5A5';
    ctx.fillRect(14, 17 + bob, 4, 1);
  } else if (spec.role === 'clerk') {
    // Civilian / Staff shirt collar & teal tie
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(13, 15 + bob, 6, 7);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(15, 16 + bob, 2, 5);
  }

  // Head + crisp pixel outline + face shading
  ctx.fillStyle = spec.outline;
  ctx.fillRect(9, 3 + bob, 14, 12);
  ctx.fillStyle = spec.skin;
  ctx.fillRect(10, 6 + bob, 12, 8);
  ctx.fillStyle = spec.skinShade;
  ctx.fillRect(10, 12 + bob, 12, 2);

  // Headgear / Hair per role
  ctx.fillStyle = spec.hat;
  ctx.fillRect(9, 2 + bob, 14, 5);
  ctx.fillStyle = spec.hatHi;
  ctx.fillRect(11, 3 + bob, 10, 1);
  ctx.fillStyle = spec.hatTrim;
  ctx.fillRect(10, 6 + bob, 12, 2);

  if (spec.role === 'cop') {
    // Peaked cap gold crest
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(15, 4 + bob, 2, 2);
  } else if (spec.role === 'thief') {
    // Dark eye-mask strip
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(10, 9 + bob, 12, 3);
  } else if (spec.role === 'enforcer') {
    // Armored visor slit
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(10, 8 + bob, 12, 4);
    ctx.fillStyle = '#F87171';
    ctx.fillRect(11, 9 + bob, 10, 2);
  }

  // Expressive 16-bit eyes
  if (spec.role !== 'enforcer') {
    ctx.fillStyle = spec.eye;
    ctx.fillRect(12, 9 + bob, 2, 2);
    ctx.fillRect(18, 9 + bob, 2, 2);
    if (spec.eyeGlint) {
      ctx.fillStyle = spec.eyeGlint;
      ctx.fillRect(12, 9 + bob, 1, 1);
      ctx.fillRect(18, 9 + bob, 1, 1);
    }
  }

  return c;
}

function buildWalkSet(spec) {
  return [0, 1, 2, 3].map((i) => makeActorFrame(spec, i));
}

export function createActorSprites() {
  const playerFrames = buildWalkSet({
    role: 'thief',
    outline: '#070A12',
    body: '#1F2937',
    bodyLight: '#374151',
    bodyDark: '#111827',
    pants: '#1E293B',
    boots: '#0F172A',
    glove: '#0F172A',
    beltBuckle: '#34D399',
    skin: '#FCD5B5',
    skinShade: '#E0AF89',
    hat: '#111827',
    hatHi: '#374151',
    hatTrim: '#10B981',
    eye: '#F8FAFC',
    eyeGlint: '#6EE7B7',
  });

  const enemyFrames = {
    guard: buildWalkSet({
      role: 'guard',
      outline: '#090D16',
      body: '#475569',
      bodyLight: '#64748B',
      bodyDark: '#334155',
      pants: '#334155',
      boots: '#0F172A',
      beltBuckle: '#FACC15',
      skin: '#F5CBA7',
      skinShade: '#D9A87E',
      hat: '#334155',
      hatHi: '#64748B',
      hatTrim: '#F59E0B',
      eye: '#0F172A',
    }),
    cop: buildWalkSet({
      role: 'cop',
      outline: '#070B14',
      body: '#1D4ED8',
      bodyLight: '#3B82F6',
      bodyDark: '#1E3A8A',
      pants: '#1E3A8A',
      boots: '#090D16',
      beltBuckle: '#FDE047',
      skin: '#F8C4A0',
      skinShade: '#D9A079',
      hat: '#1E3A8A',
      hatHi: '#3B82F6',
      hatTrim: '#FACC15',
      eye: '#0F172A',
    }),
    enforcer: buildWalkSet({
      role: 'enforcer',
      outline: '#070A12',
      body: '#7F1D1D',
      bodyLight: '#B91C1C',
      bodyDark: '#450A0A',
      pants: '#1E293B',
      boots: '#090D16',
      glove: '#1E293B',
      beltBuckle: '#EF4444',
      skin: '#94A3B8',
      skinShade: '#64748B',
      hat: '#1E293B',
      hatHi: '#475569',
      hatTrim: '#EF4444',
      eye: '#FEF08A',
    }),
    clerk: buildWalkSet({
      role: 'clerk',
      outline: '#162032',
      body: '#0E7490',
      bodyLight: '#06B6D4',
      bodyDark: '#155E75',
      pants: '#334155',
      boots: '#1E293B',
      beltBuckle: '#94A3B8',
      skin: '#FCD5B5',
      skinShade: '#E0AF89',
      hat: '#78350F',
      hatHi: '#B45309',
      hatTrim: '#92400E',
      eye: '#0F172A',
    }),
  };

  return { playerFrames, enemyFrames };
}

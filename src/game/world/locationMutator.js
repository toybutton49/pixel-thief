import { GAME_CONFIG } from '../data/gameConfig.js';
import { isInteriorFloorTile } from './floorBuilder.js';

/**
 * Procedural Location Mutator:
 * - Applies optional horizontal interior mirroring (50% of seeds) while preserving exterior van zone
 * - Guarantees a connected floor Air-Vent pair + First-Aid Medkit Station on every floor
 * - Applies seed-rolled Location Twists (extra stashes, extra security, rich themed furniture)
 */

const MAP_W = GAME_CONFIG.map.width;

function mirrorX(tx) {
  return MAP_W - 1 - tx;
}

function mirrorPoint(pt) {
  return { ...pt, tx: mirrorX(pt.tx) };
}

function mirrorAngleHorizontal(angle) {
  return Math.PI - angle;
}

function cloneLayout(layout) {
  return {
    ...layout,
    stairMain: { ...layout.stairMain },
    stairService: { ...layout.stairService },
    primaryAnchor: { ...layout.primaryAnchor },
    sideAnchor: { ...layout.sideAnchor },
    bonusSafes: layout.bonusSafes.map((p) => ({ ...p })),
    panels: {
      fuse: { ...layout.panels.fuse },
      alarm: { ...layout.panels.alarm },
      cctv: { ...layout.panels.cctv },
    },
    hidingSpots: layout.hidingSpots.map((h) => ({ ...h })),
    patrolLoops: layout.patrolLoops.map((loop) => loop.map((wp) => ({ ...wp }))),
    hazardAnchors: layout.hazardAnchors.map((hz) => ({ ...hz })),
    cashSpots: layout.cashSpots.map((c) => ({ ...c })),
    keycardSpot: layout.keycardSpot ? { ...layout.keycardSpot } : null,
    decorProps: layout.decorProps.map((d) => ({ ...d })),
    ventPair: layout.ventPair ? layout.ventPair.map((v) => ({ ...v })) : null,
    medkitSpot: layout.medkitSpot ? { ...layout.medkitSpot } : null,
  };
}

function mirrorInteriorRows(tiles) {
  // Rows 0..17 contain the building interior + roof + facade wall; rows 18..21 hold street & van.
  for (let y = 0; y <= 17; y++) {
    const row = tiles[y];
    for (let x = 0; x < Math.floor(MAP_W / 2); x++) {
      const opp = mirrorX(x);
      const tmp = row[x];
      row[x] = row[opp];
      row[opp] = tmp;
    }
  }
}

function mirrorLayoutCoords(layout) {
  return {
    ...layout,
    mirrored: true,
    stairMain: mirrorPoint(layout.stairMain),
    stairService: mirrorPoint(layout.stairService),
    primaryAnchor: mirrorPoint(layout.primaryAnchor),
    sideAnchor: mirrorPoint(layout.sideAnchor),
    bonusSafes: layout.bonusSafes.map(mirrorPoint),
    panels: {
      fuse: mirrorPoint(layout.panels.fuse),
      alarm: mirrorPoint(layout.panels.alarm),
      cctv: mirrorPoint(layout.panels.cctv),
    },
    hidingSpots: layout.hidingSpots.map(mirrorPoint),
    patrolLoops: layout.patrolLoops.map((loop) => loop.map(mirrorPoint)),
    hazardAnchors: layout.hazardAnchors.map((hz) => ({
      ...hz,
      tx: mirrorX(hz.tx),
      angle: typeof hz.angle === 'number' ? mirrorAngleHorizontal(hz.angle) : hz.angle,
    })),
    cashSpots: layout.cashSpots.map(mirrorPoint),
    keycardSpot: layout.keycardSpot ? mirrorPoint(layout.keycardSpot) : null,
    decorProps: layout.decorProps.map(mirrorPoint),
    ventPair: layout.ventPair ? layout.ventPair.map(mirrorPoint) : null,
    medkitSpot: layout.medkitSpot ? mirrorPoint(layout.medkitSpot) : null,
  };
}

function findInteriorTileNear(tiles, tx, ty, avoidSet) {
  for (let r = 0; r <= 4; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const cx = tx + dx;
        const cy = ty + dy;
        const key = `${cx},${cy}`;
        if (!avoidSet.has(key) && isInteriorFloorTile(tiles[cy]?.[cx])) {
          return { tx: cx, ty: cy };
        }
      }
    }
  }
  return null;
}

function enrichThemedFurniture(tiles, layout, district, rng) {
  const landmarkByDistrict = {
    suburbs: ['fireplace', 'dining_table', 'statue', 'plant'],
    financial: ['fountain', 'display_case', 'vault_pillar', 'statue'],
    citadel: ['vault_pillar', 'statue', 'display_case', 'crate_stack'],
  };
  const pool = landmarkByDistrict[district] || landmarkByDistrict.suburbs;
  const avoid = new Set();
  avoid.add(`${layout.stairMain.tx},${layout.stairMain.ty}`);
  avoid.add(`${layout.stairService.tx},${layout.stairService.ty}`);
  avoid.add(`${layout.primaryAnchor.tx},${layout.primaryAnchor.ty}`);
  avoid.add(`${layout.sideAnchor.tx},${layout.sideAnchor.ty}`);
  for (const d of layout.decorProps) avoid.add(`${d.tx},${d.ty}`);
  for (const h of layout.hidingSpots) avoid.add(`${h.tx},${h.ty}`);

  const candidateSpots = [
    { tx: 7, ty: 4 },
    { tx: 14, ty: 11 },
    { tx: 22, ty: 4 },
    { tx: 12, ty: 16 },
    { tx: 17, ty: 16 },
  ];

  let added = 0;
  for (let i = 0; i < candidateSpots.length && added < 3; i++) {
    const spot = candidateSpots[i];
    if (isInteriorFloorTile(tiles[spot.ty]?.[spot.tx]) && !avoid.has(`${spot.tx},${spot.ty}`)) {
      const kind = pool[Math.floor(rng() * pool.length)];
      layout.decorProps.push({ tx: spot.tx, ty: spot.ty, kind });
      avoid.add(`${spot.tx},${spot.ty}`);
      added++;
    }
  }
}

export function applyProceduralMutations({
  tiles,
  rawLayout,
  shouldMirror,
  district,
  twistId,
  rng,
}) {
  let layout = cloneLayout(rawLayout);

  if (shouldMirror) {
    mirrorInteriorRows(tiles);
    layout = mirrorLayoutCoords(layout);
  } else {
    layout.mirrored = false;
  }

  // Guarantee a floor Air-Vent stealth shortcut pair on every archetype
  const avoid = new Set([
    `${layout.stairMain.tx},${layout.stairMain.ty}`,
    `${layout.stairService.tx},${layout.stairService.ty}`,
    `${layout.primaryAnchor.tx},${layout.primaryAnchor.ty}`,
    `${layout.sideAnchor.tx},${layout.sideAnchor.ty}`,
  ]);

  if (!layout.ventPair) {
    const leftVent = findInteriorTileNear(tiles, 6, 13, avoid);
    if (leftVent) avoid.add(`${leftVent.tx},${leftVent.ty}`);
    const rightVent = findInteriorTileNear(tiles, 23, 7, avoid);
    if (leftVent && rightVent) {
      layout.ventPair = [leftVent, rightVent];
      avoid.add(`${rightVent.tx},${rightVent.ty}`);
    }
  }

  // Guarantee an interior First-Aid Medkit Station on every floor
  if (!layout.medkitSpot) {
    const kit = findInteriorTileNear(tiles, 15, 14, avoid) || findInteriorTileNear(tiles, 8, 8, avoid);
    if (kit) {
      layout.medkitSpot = kit;
      avoid.add(`${kit.tx},${kit.ty}`);
    }
  }

  // Apply seed-driven Location Twist
  if (twistId === 'extra_stash') {
    const extraA = findInteriorTileNear(tiles, 14, 13, avoid);
    const extraB = findInteriorTileNear(tiles, 20, 7, avoid);
    if (extraA) layout.cashSpots.push(extraA);
    if (extraB) layout.cashSpots.push(extraB);
  } else if (twistId === 'vent_shortcut' && layout.ventPair && layout.ventPair[1]) {
    const v = layout.ventPair[1];
    if (isInteriorFloorTile(tiles[v.ty]?.[v.tx + 1])) {
      tiles[v.ty][v.tx + 1] = 'shadow_cover';
    }
  } else if (twistId === 'heavy_grid') {
    const extraHz = findInteriorTileNear(tiles, 14, 9, avoid);
    if (extraHz) {
      layout.hazardAnchors.push({ tx: extraHz.tx, ty: extraHz.ty, kind: 'motion_sensor' });
    }
  }

  enrichThemedFurniture(tiles, layout, district, rng);
  return layout;
}

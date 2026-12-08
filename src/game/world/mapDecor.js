import { GAME_CONFIG } from '../data/gameConfig.js';
import {
  buildCashPickup,
  isInteriorFloorTile,
  makeEnemy,
  tileCenter,
} from './floorBuilder.js';
import { isBlockingProp } from './astar.js';
import { placeFloorHazards } from './hazardPlacer.js';

/**
 * Populates a carved procedural floor with props, hiding spots, vents, medkits, loose cash,
 * keycards, security panels, hazards, and Robintown patrols while preventing overlaps.
 */

const GUARD_NAMES = [
  'Officer Miller',
  'Guard Hayes',
  'Patrolman Shaw',
  'Officer Vance',
  'Sgt. Brooks',
  'Guard Sato',
  'Watchman Diaz',
  'Clerk Nolan',
];

function coordKey(tx, ty) {
  return `${tx},${ty}`;
}

function createProp(tx, ty, kind, exterior = false) {
  const prop = {
    tx,
    ty,
    kind,
    blocksMovement: isBlockingProp({ kind }),
    breakable: kind === 'display_case',
    broken: false,
  };
  if (exterior) prop.blocksMovement = false;
  return prop;
}

function canPlaceInterior(floor, tx, ty, reserved) {
  const tile = floor.tiles[ty]?.[tx];
  return isInteriorFloorTile(tile) && !reserved.has(coordKey(tx, ty));
}

function findNearbyInterior(floor, originTx, originTy, reserved) {
  for (let r = 0; r <= 3; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = originTx + dx;
        const ty = originTy + dy;
        if (canPlaceInterior(floor, tx, ty, reserved)) {
          return { tx, ty };
        }
      }
    }
  }
  return null;
}

function findNearbyWallInterior(floor, originTx, originTy, reserved) {
  for (let r = 0; r <= 4; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = originTx + dx;
        const ty = originTy + dy;
        if (!canPlaceInterior(floor, tx, ty, reserved)) continue;
        const besideWall =
          floor.tiles[ty - 1]?.[tx] === 'wall' ||
          floor.tiles[ty + 1]?.[tx] === 'wall' ||
          floor.tiles[ty]?.[tx - 1] === 'wall' ||
          floor.tiles[ty]?.[tx + 1] === 'wall';
        if (besideWall) return { tx, ty };
      }
    }
  }
  return null;
}

export function populateFloorEntities({
  floor,
  layout,
  email,
  tier,
  isGround,
  rng,
  reserved,
}) {
  const sec = tier ? tier.rank : email.securityLevel;
  const floorPrefix = isGround ? 'f1' : 'f2';

  // 1. Exterior Street Decor on 1F (non-blocking trees, streetlamps, and curbs)
  if (isGround) {
    const streetDecor = [
      { tx: 1, ty: 18, kind: 'tree' },
      { tx: 9, ty: 18, kind: 'lamp' },
      { tx: 19, ty: 18, kind: 'lamp' },
      { tx: 27, ty: 18, kind: 'tree' },
      { tx: 28, ty: 20, kind: 'tree' },
    ];
    for (const d of streetDecor) {
      floor.props.push(createProp(d.tx, d.ty, d.kind, true));
    }
  }

  // 2. Interior Props (never overlap stairs, interactables, or reserved tiles)
  const occupiedProp = new Set();
  for (const p of layout.decorProps) {
    if (canPlaceInterior(floor, p.tx, p.ty, reserved)) {
      occupiedProp.add(coordKey(p.tx, p.ty));
      reserved.add(coordKey(p.tx, p.ty));
      floor.props.push(createProp(p.tx, p.ty, p.kind));
    }
  }

  // 2b. Seed-varied venue & district interior landmarks/furniture near room walls (clear of doors/stairs)
  const venueKind = email.venueKind || (email.district === 'citadel' ? 'citadel' : email.district === 'financial' ? 'bank' : 'mansion');
  const districtPool =
    venueKind === 'docks'
      ? ['crate_stack', 'crate_stack', 'desk', 'lamp', 'vault_pillar']
      : venueKind === 'storefront'
        ? ['display_case', 'display_case', 'desk', 'bookshelf', 'plant', 'lamp']
        : venueKind === 'gallery'
          ? ['statue', 'display_case', 'fountain', 'plant', 'vault_pillar']
          : venueKind === 'bank' || venueKind === 'citadel'
            ? ['vault_pillar', 'statue', 'display_case', 'desk', 'bookshelf', 'lamp']
            : ['sofa', 'dining_table', 'fireplace', 'bookshelf', 'plant', 'lamp'];
  const cornerSpots = [];
  for (let y = 3; y < floor.height - 4; y++) {
    for (let x = 3; x < floor.width - 3; x++) {
      if (!canPlaceInterior(floor, x, y, reserved) || occupiedProp.has(coordKey(x, y))) continue;
      const adjWall =
        floor.tiles[y - 1]?.[x] === 'wall' ||
        floor.tiles[y + 1]?.[x] === 'wall' ||
        floor.tiles[y]?.[x - 1] === 'wall' ||
        floor.tiles[y]?.[x + 1] === 'wall';
      if (!adjWall) continue;
      let nearDoorOrStair = false;
      for (let dy = -1; dy <= 1 && !nearDoorOrStair; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nt = floor.tiles[y + dy]?.[x + dx];
          if (nt === 'door_closed' || nt === 'door_open' || nt === 'door_locked' || nt === 'stairs_up' || nt === 'stairs_down') {
            nearDoorOrStair = true;
            break;
          }
        }
      }
      if (!nearDoorOrStair) cornerSpots.push({ tx: x, ty: y });
    }
  }
  const extraPropTarget = 5;
  for (let i = 0; i < extraPropTarget && cornerSpots.length > 0; i++) {
    const pickIdx = Math.floor(rng() * cornerSpots.length);
    const spot = cornerSpots.splice(pickIdx, 1)[0];
    const tooClose = floor.props.some((fp) => Math.hypot(fp.tx - spot.tx, fp.ty - spot.ty) < 3);
    if (tooClose) continue;
    occupiedProp.add(coordKey(spot.tx, spot.ty));
    reserved.add(coordKey(spot.tx, spot.ty));
    floor.props.push(createProp(
      spot.tx,
      spot.ty,
      districtPool[Math.floor(rng() * districtPool.length)]
    ));
  }

  // 3. Hiding Spots (guaranteed minimum 3 per floor)
  let placedHiding = 0;
  for (let i = 0; i < layout.hidingSpots.length; i++) {
    const spot = layout.hidingSpots[i];
    const pos =
      spot.kind === 'hiding_curtain'
        ? findNearbyWallInterior(floor, spot.tx, spot.ty, reserved)
        : findNearbyInterior(floor, spot.tx, spot.ty, reserved);
    if (!pos) continue;
    reserved.add(coordKey(pos.tx, pos.ty));
    floor.interactables.push({
      id: `${floorPrefix}_hide_${i}`,
      kind: spot.kind,
      tx: pos.tx,
      ty: pos.ty,
      label: spot.label,
      value: 0,
      difficulty: 0,
      pinsRequired: 0,
      completed: false,
      requiresTool: null,
      isPrimary: false,
      isSideObjective: false,
    });
    placedHiding++;
  }

  if (placedHiding < GAME_CONFIG.map.minHidingSpotsPerFloor) {
    for (let y = 4; y <= 15 && placedHiding < GAME_CONFIG.map.minHidingSpotsPerFloor; y += 2) {
      for (let x = 4; x <= 25 && placedHiding < GAME_CONFIG.map.minHidingSpotsPerFloor; x += 3) {
        if (canPlaceInterior(floor, x, y, reserved)) {
          reserved.add(coordKey(x, y));
          floor.interactables.push({
            id: `${floorPrefix}_hide_extra_${placedHiding}`,
            kind: 'hiding_cabinet',
            tx: x,
            ty: y,
            label: 'Supply Cabinet',
            value: 0,
            difficulty: 0,
            pinsRequired: 0,
            completed: false,
            requiresTool: null,
            isPrimary: false,
            isSideObjective: false,
          });
          placedHiding++;
        }
      }
    }
  }

  // 4. Security Panels (Fuse Box, Alarm Panel, CCTV Desk)
  const panelSpecs = [
    {
      spot: layout.panels.fuse,
      kind: 'fuse_box',
      label: 'Breaker Box',
      difficulty: 1,
      pins: 2,
    },
    {
      spot: layout.panels.alarm,
      kind: 'alarm_panel',
      label: 'Alarm Junction',
      difficulty: sec,
      pins: 2 + (sec > 2 ? 1 : 0),
    },
    {
      spot: layout.panels.cctv,
      kind: 'cctv_terminal',
      label: 'CCTV Console',
      difficulty: Math.min(3, sec),
      pins: 2,
    },
  ];

  for (const ps of panelSpecs) {
    const pos = findNearbyInterior(floor, ps.spot.tx, ps.spot.ty, reserved);
    if (!pos) continue;
    reserved.add(coordKey(pos.tx, pos.ty));
    floor.interactables.push({
      id: `${floorPrefix}_${ps.kind}`,
      kind: ps.kind,
      tx: pos.tx,
      ty: pos.ty,
      label: ps.label,
      value: 0,
      difficulty: ps.difficulty,
      pinsRequired: ps.pins,
      completed: false,
      requiresTool: null,
      isPrimary: false,
      isSideObjective: false,
    });
  }

  // 4b. Paired Floor Air-Vent Crawlway Shortcut (silent stealth bypass between wings)
  if (layout.ventPair && layout.ventPair.length === 2) {
    const ventA = findNearbyInterior(floor, layout.ventPair[0].tx, layout.ventPair[0].ty, reserved);
    if (ventA) reserved.add(coordKey(ventA.tx, ventA.ty));
    const ventB = findNearbyInterior(floor, layout.ventPair[1].tx, layout.ventPair[1].ty, reserved);
    if (ventA && ventB) {
      reserved.add(coordKey(ventB.tx, ventB.ty));
      floor.interactables.push(
        {
          id: `${floorPrefix}_vent_a`,
          kind: 'vent_grate',
          tx: ventA.tx,
          ty: ventA.ty,
          targetTx: ventB.tx,
          targetTy: ventB.ty,
          label: 'Air-Vent Crawlway',
          value: 0,
          difficulty: 0,
          pinsRequired: 0,
          completed: false,
          requiresTool: null,
          isPrimary: false,
          isSideObjective: false,
        },
        {
          id: `${floorPrefix}_vent_b`,
          kind: 'vent_grate',
          tx: ventB.tx,
          ty: ventB.ty,
          targetTx: ventA.tx,
          targetTy: ventA.ty,
          label: 'Air-Vent Crawlway',
          value: 0,
          difficulty: 0,
          pinsRequired: 0,
          completed: false,
          requiresTool: null,
          isPrimary: false,
          isSideObjective: false,
        }
      );
    }
  }

  // 4c. Field First-Aid Medkit Station
  if (layout.medkitSpot) {
    const kitPos = findNearbyInterior(floor, layout.medkitSpot.tx, layout.medkitSpot.ty, reserved);
    if (kitPos) {
      reserved.add(coordKey(kitPos.tx, kitPos.ty));
      floor.interactables.push({
        id: `${floorPrefix}_medkit`,
        kind: 'medkit_station',
        tx: kitPos.tx,
        ty: kitPos.ty,
        label: 'First-Aid Cabinet',
        value: 0,
        difficulty: 0,
        pinsRequired: 0,
        completed: false,
        requiresTool: null,
        isPrimary: false,
        isSideObjective: false,
      });
    }
  }

  // 5. Loose Cash Pickups (unrevealed value until manual [E] pickup)
  const cashKinds = ['bill_stack', 'coin_jar', 'gold_bar'];
  for (let i = 0; i < layout.cashSpots.length; i++) {
    const cs = layout.cashSpots[i];
    const cashKey = coordKey(cs.tx, cs.ty);
    if (!isInteriorFloorTile(floor.tiles[cs.ty]?.[cs.tx]) || reserved.has(cashKey)) continue;
    reserved.add(cashKey);
    const baseVal = 65 + sec * 45 + Math.floor(rng() * 90);
    const kind = sec >= 3 && i === 0 ? 'gold_bar' : cashKinds[i % 2];
    floor.cashPickups.push(buildCashPickup(`${floorPrefix}_cash_${i}`, cs.tx, cs.ty, baseVal, kind));
  }

  // 6. Keycard Pickup on 1F
  if (
    isGround &&
    layout.keycardSpot &&
    isInteriorFloorTile(floor.tiles[layout.keycardSpot.ty]?.[layout.keycardSpot.tx]) &&
    !reserved.has(coordKey(layout.keycardSpot.tx, layout.keycardSpot.ty))
  ) {
    reserved.add(coordKey(layout.keycardSpot.tx, layout.keycardSpot.ty));
    const kc = tileCenter(layout.keycardSpot.tx, layout.keycardSpot.ty);
    floor.keycardPickups.push({
      id: `${floorPrefix}_keycard`,
      x: kc.x,
      y: kc.y,
      label: 'Security Keycard',
      collected: false,
    });
  }

  // 7. Wall-Mounted Cameras & Non-Blocking Interior Hazards
  placeFloorHazards({ floor, layout, sec, tier, isGround, rng, reserved });

  // 8. Balanced Robintown Patrol Units (scaled cleanly across Difficulty Tiers 1-4)
  const enemyCount = tier
    ? isGround
      ? tier.enemyCountGround
      : tier.enemyCountUpper
    : Math.min(3, 1 + sec);
  const loopPool = [...layout.patrolLoops];
  if (loopPool.length < enemyCount && layout.patrolLoops.length > 0) {
    loopPool.push([...layout.patrolLoops[0]].reverse());
  }
  const speedMult = tier ? tier.enemySpeedMult : 1.0;
  const visionMult = tier ? tier.enemyVisionMult : 1.0;

  for (let i = 0; i < Math.min(loopPool.length, enemyCount); i++) {
    const rawLoop = loopPool[i];
    const validLoop = rawLoop.filter((wp) => isInteriorFloorTile(floor.tiles[wp.ty]?.[wp.tx]));
    if (validLoop.length === 0) continue;

    let archetype = 'guard';
    if (isGround && i === 0) archetype = 'clerk';
    else if (sec >= 4 && i >= 2) archetype = 'enforcer';
    else if (!isGround && i === 2 && sec >= 3) archetype = 'enforcer';
    else if (i === 1 || sec >= 2) archetype = 'cop';

    const staffLabel =
      venueKind === 'docks'
        ? 'Dock Worker'
        : venueKind === 'storefront'
          ? 'Shop Clerk'
          : venueKind === 'mansion'
            ? 'Homeowner'
            : venueKind === 'bank'
              ? 'Bank Staff'
              : 'Night Staff';
    const nameIdx = Math.floor(rng() * GUARD_NAMES.length);
    const label = archetype === 'clerk' ? staffLabel : GUARD_NAMES[(nameIdx + i) % GUARD_NAMES.length];
    const unit = makeEnemy(`${floorPrefix}_npc_${i}`, archetype, label, validLoop, rng() * Math.PI * 2);
    unit.speed = Math.round(unit.speed * speedMult);
    unit.visionRange = Math.round(unit.visionRange * visionMult);
    unit.waitTimer = 0.5 + rng() * 2.8;
    unit.pathRecalcTimer = rng() * 0.7;
    unit.pathGoalKey = null;
    if (archetype !== 'clerk' && (i === 1 || email.twistId === 'patrol_shift')) {
      unit.carriesKeycard = true;
    }
    floor.enemies.push(unit);
  }
}

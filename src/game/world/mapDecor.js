import { GAME_CONFIG } from '../data/gameConfig.js';
import { isWallTile } from '../data/tileMaterials.js';
import { applyAssetRule } from '../data/assetRules.js';
import {
  buildCashPickup,
  isInteriorFloorTile,
  makeEnemy,
  tileCenter,
} from './floorBuilder.js';
import { isBlockingProp } from './astar.js';
import { placeFloorHazards } from './hazardPlacer.js';
import {
  canPlaceInterior,
  coordKey,
  findNearbyInterior,
  findNearbyWallInterior,
  findNearbyWallMount,
  hasDoorwayClearance,
} from './placementRules.js';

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

function createProp(tx, ty, kind, exterior = false) {
  return applyAssetRule({
    id: `prop_${kind}_${tx}_${ty}`,
    tx,
    ty,
    kind,
    blocksMovement: isBlockingProp({ kind }),
    broken: false,
    exterior,
  });
}

export function populateFloorEntities({
  floor,
  layout,
  email,
  tier,
  missionProfile,
  isGround,
  rng,
  reserved,
}) {
  const sec = tier ? tier.rank : email.securityLevel;
  const floorPrefix = `f${floor.index + 1}`;
  const floorRole = floor.role || 'Operations Wing';
  const roleHazardDelta =
    floorRole === 'Restricted Archive'
      ? 1
      : floorRole === 'Vault Core'
        ? 1
        : floorRole === 'Service Level'
          ? -1
          : 0;
  const roleEnemyDelta = floorRole === 'Vault Core' ? 1 : 0;
  const roleHidingDelta = floorRole === 'Service Level' ? 2 : 0;
  const roleCashMult =
    floorRole === 'Operations Wing' ? 1.12 : floorRole === 'Vault Core' ? 1.08 : 1;

  // 1. Exterior Street Decor on 1F (non-blocking trees, streetlamps, and curbs)
  if (isGround) {
    const streetY = floor.height - 4;
    const streetDecor = [
      { tx: 1, ty: streetY, kind: 'tree' },
      { tx: 9, ty: streetY, kind: 'lamp' },
      { tx: floor.width - 11, ty: streetY, kind: 'lamp' },
      { tx: floor.width - 3, ty: streetY, kind: 'tree' },
    ];
    for (const d of streetDecor) {
      floor.props.push(createProp(d.tx, d.ty, d.kind, true));
    }
  }

  // 2. Interior Props (never overlap stairs, interactables, or reserved tiles)
  const occupiedProp = new Set();
  for (const p of layout.decorProps) {
    const rule = applyAssetRule({ kind: p.kind });
    const pos = rule.placement === 'wall_adjacent'
      ? findNearbyWallInterior(floor, p.tx, p.ty, reserved)
      : canPlaceInterior(floor, p.tx, p.ty, reserved)
        ? { tx: p.tx, ty: p.ty }
        : findNearbyInterior(floor, p.tx, p.ty, reserved);
    if (pos) {
      occupiedProp.add(coordKey(pos.tx, pos.ty));
      reserved.add(coordKey(pos.tx, pos.ty));
      floor.props.push(createProp(pos.tx, pos.ty, p.kind));
    }
  }

  // 2b. Seed-varied venue & district interior landmarks/furniture near room walls (clear of doors/stairs)
  const venueKind = email.venueKind || (email.district === 'citadel' ? 'citadel' : email.district === 'financial' ? 'bank' : 'mansion');
  const districtPool =
    venueKind === 'docks'
      ? ['crate_stack', 'crate_stack', 'desk', 'cabinet', 'bar_cart', 'lamp', 'vault_pillar']
      : venueKind === 'storefront'
        ? ['display_case', 'display_case', 'desk', 'reception_bench', 'file_cart', 'bar_cart', 'bookshelf', 'plant', 'lamp']
        : venueKind === 'gallery'
          ? ['statue', 'display_case', 'fountain', 'file_cart', 'reception_bench', 'plant', 'vault_pillar']
          : venueKind === 'bank' || venueKind === 'citadel'
            ? ['vault_pillar', 'statue', 'display_case', 'desk', 'server_rack', 'file_cart', 'cabinet', 'bookshelf', 'lamp']
            : ['sofa', 'dining_table', 'fireplace', 'bookshelf', 'reception_bench', 'file_cart', 'cabinet', 'plant', 'lamp'];
  const cornerSpots = [];
  for (let y = 3; y < floor.height - 4; y++) {
    for (let x = 3; x < floor.width - 3; x++) {
      if (!canPlaceInterior(floor, x, y, reserved) || occupiedProp.has(coordKey(x, y))) continue;
      const adjWall =
        isWallTile(floor.tiles[y - 1]?.[x]) ||
        isWallTile(floor.tiles[y + 1]?.[x]) ||
        isWallTile(floor.tiles[y]?.[x - 1]) ||
        isWallTile(floor.tiles[y]?.[x + 1]);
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
  const extraPropTarget =
    GAME_CONFIG.map.extraPropTarget + (missionProfile?.extraProps || 0);
  const signatureKind =
    missionProfile?.focusAsset ||
    (venueKind === 'bank' || venueKind === 'citadel'
      ? 'server_rack'
      : venueKind === 'storefront'
        ? 'bar_cart'
        : venueKind === 'gallery'
          ? 'reception_bench'
          : venueKind === 'docks'
            ? 'file_cart'
            : 'reception_bench');
  for (let i = 0; i < extraPropTarget && cornerSpots.length > 0; i++) {
    const pickIdx = Math.floor(rng() * cornerSpots.length);
    const spot = cornerSpots.splice(pickIdx, 1)[0];
    const tooClose = floor.props.some((fp) => Math.hypot(fp.tx - spot.tx, fp.ty - spot.ty) < 3);
    if (tooClose && i > 0) continue;
    occupiedProp.add(coordKey(spot.tx, spot.ty));
    reserved.add(coordKey(spot.tx, spot.ty));
    floor.props.push(createProp(
      spot.tx,
      spot.ty,
      i === 0 ? signatureKind : districtPool[Math.floor(rng() * districtPool.length)]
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

  const hidingTarget =
    GAME_CONFIG.map.minHidingSpotsPerFloor +
    (missionProfile?.extraHiding || 0) +
    roleHidingDelta;
  if (placedHiding < hidingTarget) {
    for (let y = 4; y <= floor.height - 5 && placedHiding < hidingTarget; y += 2) {
      for (let x = 4; x <= floor.width - 5 && placedHiding < hidingTarget; x += 3) {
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

  // 4. Security panels are mounted on walls, or attached to a physical desk.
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
    let pos;
    let attachedToPropId = null;
    if (ps.kind === 'cctv_terminal') {
      const desk = floor.props
        .filter((prop) => prop.kind === 'desk')
        .sort((a, b) =>
          Math.hypot(a.tx - ps.spot.tx, a.ty - ps.spot.ty) -
          Math.hypot(b.tx - ps.spot.tx, b.ty - ps.spot.ty)
        )[0];
      if (desk) {
        pos = { tx: desk.tx, ty: desk.ty };
        attachedToPropId = desk.id;
      } else {
        pos = findNearbyInterior(floor, ps.spot.tx, ps.spot.ty, reserved);
        if (pos) {
          const deskProp = createProp(pos.tx, pos.ty, 'desk');
          floor.props.push(deskProp);
          attachedToPropId = deskProp.id;
          reserved.add(coordKey(pos.tx, pos.ty));
        }
      }
    } else {
      pos = findNearbyWallMount(floor, ps.spot.tx, ps.spot.ty, reserved);
      if (pos) reserved.add(coordKey(pos.tx, pos.ty));
    }
    if (!pos) continue;
    floor.interactables.push({
      id: `${floorPrefix}_${ps.kind}`,
      kind: ps.kind,
      tx: pos.tx,
      ty: pos.ty,
      approachTx: pos.approachTx,
      approachTy: pos.approachTy,
      wallDx: pos.wallDx,
      wallDy: pos.wallDy,
      attachedToPropId,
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
    const ventA = findNearbyWallMount(
      floor,
      layout.ventPair[0].tx,
      layout.ventPair[0].ty,
      reserved
    );
    if (ventA) reserved.add(coordKey(ventA.tx, ventA.ty));
    const ventB = findNearbyWallMount(
      floor,
      layout.ventPair[1].tx,
      layout.ventPair[1].ty,
      reserved
    );
    if (ventA && ventB) {
      reserved.add(coordKey(ventB.tx, ventB.ty));
      floor.interactables.push(
        {
          id: `${floorPrefix}_vent_a`,
          kind: 'vent_grate',
          tx: ventA.tx,
          ty: ventA.ty,
          targetTx: ventB.approachTx,
          targetTy: ventB.approachTy,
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
          targetTx: ventA.approachTx,
          targetTy: ventA.approachTy,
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
    const kitPos = findNearbyWallMount(
      floor,
      layout.medkitSpot.tx,
      layout.medkitSpot.ty,
      reserved
    );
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

  // 5. Loose cash is placed on reachable interior tiles and collected on contact.
  const cashKinds = ['bill_stack', 'coin_jar', 'gold_bar'];
  const cashSpots = [...layout.cashSpots];
  for (let i = 0; i < (missionProfile?.extraCash || 0); i++) {
    for (let attempt = 0; attempt < 20; attempt++) {
      const spot = findNearbyInterior(
        floor,
        4 + Math.floor(rng() * (floor.width - 8)),
        4 + Math.floor(rng() * (floor.height - 8)),
        reserved,
        5
      );
      if (spot) {
        cashSpots.push(spot);
        reserved.add(coordKey(spot.tx, spot.ty));
        break;
      }
    }
  }
  for (let i = 0; i < cashSpots.length; i++) {
    const cs = cashSpots[i];
    const isExtraSpot = i >= layout.cashSpots.length;
    const cashKey = coordKey(cs.tx, cs.ty);
    if (
      !isInteriorFloorTile(floor.tiles[cs.ty]?.[cs.tx]) ||
      !hasDoorwayClearance(floor, cs.tx, cs.ty) ||
      (reserved.has(cashKey) && !isExtraSpot)
    ) continue;
    reserved.add(cashKey);
    const baseVal = Math.round(
      (65 + sec * 45 + Math.floor(rng() * 90)) *
      (missionProfile?.cashMult || 1) *
      roleCashMult
    );
    const kind = sec >= 3 && i === 0 ? 'gold_bar' : cashKinds[i % 2];
    floor.cashPickups.push(buildCashPickup(`${floorPrefix}_cash_${i}`, cs.tx, cs.ty, baseVal, kind));
  }

  // 6. Keycard Pickup on 1F
  if (
    isGround &&
    layout.keycardSpot &&
    isInteriorFloorTile(floor.tiles[layout.keycardSpot.ty]?.[layout.keycardSpot.tx]) &&
    hasDoorwayClearance(floor, layout.keycardSpot.tx, layout.keycardSpot.ty) &&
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
  placeFloorHazards({
  floor,
  layout,
  sec,
  tier,
  isGround,
  rng,
  reserved,
  hazardDelta: (missionProfile?.hazardDelta || 0) + roleHazardDelta,
  });

  // 8. Balanced Robintown Patrol Units (scaled cleanly across Difficulty Tiers 1-4)
  const baseEnemyCount = tier
    ? isGround
      ? tier.enemyCountGround
      : tier.enemyCountUpper
    : Math.min(3, 1 + sec);
  const enemyCount = Math.max(
    1,
    baseEnemyCount + (missionProfile?.enemyDelta || 0) + roleEnemyDelta
  );
  const loopPool = [...layout.patrolLoops];
  while (loopPool.length < enemyCount && layout.patrolLoops.length > 0) {
    const baseLoop = layout.patrolLoops[loopPool.length % layout.patrolLoops.length];
    loopPool.push([...baseLoop].reverse());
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

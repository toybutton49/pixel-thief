import { GAME_CONFIG } from '../data/gameConfig.js';
import { drawWallBox, fillTiles, isInteriorFloorTile, setTileSafe } from './floorBuilder.js';
import { paintExteriorStreet } from './exteriorBuilder.js';

/**
 * True BSP Procedural Building Architect for Robintown Heists.
 * Generates unique, sealed multi-room building layouts per seed with guaranteed
 * room connectivity, stealth loop doors, deep vault chambers, and interior-only anchors.
 */

function randInt(rng, min, max) {
  if (max <= min) return min;
  return min + Math.floor(rng() * (max - min + 1));
}

function splitLeaf(leaf, rng, minW, minH, preferHorizBias) {
  const w = leaf.x2 - leaf.x1 + 1;
  const h = leaf.y2 - leaf.y1 + 1;
  const canV = w >= minW * 2 + 1;
  const canH = h >= minH * 2 + 1;
  if (!canV && !canH) return null;

  let splitHorizontal = false;
  if (canH && canV) {
    if (w > h * 1.45) splitHorizontal = false;
    else if (h > w * 1.15) splitHorizontal = true;
    else splitHorizontal = rng() < preferHorizBias;
  } else {
    splitHorizontal = canH;
  }

  if (splitHorizontal) {
    const wy = randInt(rng, leaf.y1 + minH, leaf.y2 - minH);
    return {
      wall: { orient: 'h', pos: wy, a: leaf.x1, b: leaf.x2 },
      children: [
        { x1: leaf.x1, y1: leaf.y1, x2: leaf.x2, y2: wy - 1 },
        { x1: leaf.x1, y1: wy + 1, x2: leaf.x2, y2: leaf.y2 },
      ],
    };
  }

  const wx = randInt(rng, leaf.x1 + minW, leaf.x2 - minW);
  return {
    wall: { orient: 'v', pos: wx, a: leaf.y1, b: leaf.y2 },
    children: [
      { x1: leaf.x1, y1: leaf.y1, x2: wx - 1, y2: leaf.y2 },
      { x1: wx + 1, y1: leaf.y1, x2: leaf.x2, y2: leaf.y2 },
    ],
  };
}

function findSharedWalls(rooms) {
  const edges = [];
  for (let i = 0; i < rooms.length; i++) {
    for (let j = i + 1; j < rooms.length; j++) {
      const a = rooms[i];
      const b = rooms[j];
      // Vertical shared wall: a.x2 + 2 === b.x1 or b.x2 + 2 === a.x1
      if (a.x2 + 2 === b.x1 || b.x2 + 2 === a.x1) {
        const wx = a.x2 + 2 === b.x1 ? a.x2 + 1 : b.x2 + 1;
        const yMin = Math.max(a.y1, b.y1);
        const yMax = Math.min(a.y2, b.y2);
        if (yMax - yMin >= 1) {
          edges.push({ a: i, b: j, orient: 'v', wallPos: wx, min: yMin, max: yMax });
        }
      }
      // Horizontal shared wall: a.y2 + 2 === b.y1 or b.y2 + 2 === a.y1
      if (a.y2 + 2 === b.y1 || b.y2 + 2 === a.y1) {
        const wy = a.y2 + 2 === b.y1 ? a.y2 + 1 : b.y2 + 1;
        const xMin = Math.max(a.x1, b.x1);
        const xMax = Math.min(a.x2, b.x2);
        if (xMax - xMin >= 1) {
          edges.push({ a: i, b: j, orient: 'h', wallPos: wy, min: xMin, max: xMax });
        }
      }
    }
  }
  return edges;
}

function roomCenter(r) {
  return {
    tx: Math.floor((r.x1 + r.x2) / 2),
    ty: Math.floor((r.y1 + r.y2) / 2),
  };
}

function roomPoint(r, dx, dy) {
  const tx = Math.max(r.x1, Math.min(r.x2, r.x1 + dx));
  const ty = Math.max(r.y1, Math.min(r.y2, r.y1 + dy));
  return { tx, ty };
}

function computeRoomDistances(roomCount, edges, startIdx) {
  const adj = Array.from({ length: roomCount }, () => []);
  for (const e of edges) {
    adj[e.a].push(e.b);
    adj[e.b].push(e.a);
  }
  const dist = Array(roomCount).fill(99);
  dist[startIdx] = 0;
  const queue = [startIdx];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const nxt of adj[cur]) {
      if (dist[nxt] > dist[cur] + 1) {
        dist[nxt] = dist[cur] + 1;
        queue.push(nxt);
      }
    }
  }
  return dist;
}

function buildPatrolLoopInRoom(r) {
  const x1 = r.x1 + (r.x2 - r.x1 >= 3 ? 1 : 0);
  const x2 = r.x2 - (r.x2 - r.x1 >= 3 ? 1 : 0);
  const y1 = r.y1 + (r.y2 - r.y1 >= 3 ? 1 : 0);
  const y2 = r.y2 - (r.y2 - r.y1 >= 3 ? 1 : 0);
  return [
    { tx: x1, ty: y1 },
    { tx: x2, ty: y1 },
    { tx: x2, ty: y2 },
    { tx: x1, ty: y2 },
  ];
}

export function buildBspProceduralFloor({
  archetypeId,
  tiles,
  isGround,
  base,
  accent,
  rng,
  lockedDoorsRatio = 0.35,
  footprint = null,
}) {
  const height = tiles.length;
  const width = tiles[0]?.length || 0;
  // 1. Choose a larger sealed footprint while retaining an exterior street apron.
  const bx1 = footprint ? footprint.x1 : randInt(rng, 2, 4);
  const bx2 = footprint ? footprint.x2 : randInt(rng, width - 7, width - 3);
  const by1 = footprint ? footprint.y1 : randInt(rng, 2, 4);
  const by2 = footprint ? footprint.y2 : height - 5;

  const targetRooms =
    archetypeId === 'bsp_fortress'
      ? randInt(rng, GAME_CONFIG.map.roomTargetMin + 2, GAME_CONFIG.map.roomTargetMax)
      : archetypeId === 'bsp_depository'
        ? randInt(rng, GAME_CONFIG.map.roomTargetMin, GAME_CONFIG.map.roomTargetMax - 1)
        : randInt(rng, GAME_CONFIG.map.roomTargetMin, GAME_CONFIG.map.roomTargetMax);
  const horizBias = archetypeId === 'bsp_depository' ? 0.58 : archetypeId === 'bsp_atelier' ? 0.35 : 0.48;
  const minW = archetypeId === 'bsp_fortress' ? 4 : 4;
  const minH = 3;

  // 2. Partition interior rectangle into unique rooms via BSP
  const rooms = [{ x1: bx1 + 1, y1: by1 + 1, x2: bx2 - 1, y2: by2 - 1 }];
  const internalWalls = [];

  for (let step = 0; step < 24 && rooms.length < targetRooms; step++) {
    let bestIdx = -1;
    let bestArea = -1;
    for (let i = 0; i < rooms.length; i++) {
      const r = rooms[i];
      const w = r.x2 - r.x1 + 1;
      const h = r.y2 - r.y1 + 1;
      if (w >= minW * 2 + 1 || h >= minH * 2 + 1) {
        const area = w * h + rng() * 14;
        if (area > bestArea) {
          bestArea = area;
          bestIdx = i;
        }
      }
    }
    if (bestIdx === -1) break;
    const picked = rooms[bestIdx];
    const res = splitLeaf(picked, rng, minW, minH, horizBias);
    if (!res) break;
    rooms.splice(bestIdx, 1, res.children[0], res.children[1]);
    internalWalls.push(res.wall);
  }

  // 3. Carve sealed perimeter walls, interior floors, and internal wall partitions
  drawWallBox(tiles, bx1, by1, bx2, by2);
  fillTiles(tiles, bx1 + 1, by1 + 1, bx2 - 1, by2 - 1, base);
  for (const w of internalWalls) {
    if (w.orient === 'h') fillTiles(tiles, w.a, w.pos, w.b, w.pos, 'wall');
    else fillTiles(tiles, w.pos, w.a, w.pos, w.b, 'wall');
  }

  // 4. Identify foyer (south room) and compute room graph
  const southRooms = rooms
    .map((r, idx) => ({ r, idx }))
    .filter((item) => item.r.y2 === by2 - 1);
  const foyerIdx =
    southRooms.length > 0
      ? southRooms[Math.floor(rng() * southRooms.length)].idx
      : 0;

  const allEdges = findSharedWalls(rooms);
  // Build randomized spanning tree so every single room is guaranteed reachable
  const inTree = new Set([foyerIdx]);
  const openEdges = [];
  const remaining = [...allEdges];

  while (inTree.size < rooms.length) {
    const frontier = remaining.filter((e) => inTree.has(e.a) !== inTree.has(e.b));
    if (frontier.length === 0) break;
    const pick = frontier[Math.floor(rng() * frontier.length)];
    openEdges.push(pick);
    inTree.add(pick.a);
    inTree.add(pick.b);
    const remIdx = remaining.indexOf(pick);
    if (remIdx >= 0) remaining.splice(remIdx, 1);
  }

  // Add 1-2 extra stealth loop doorways for multi-route infiltration
  const extraLoops = Math.min(remaining.length, randInt(rng, 1, 2));
  for (let i = 0; i < extraLoops; i++) {
    const idx = Math.floor(rng() * remaining.length);
    openEdges.push(remaining[idx]);
    remaining.splice(idx, 1);
  }

  const dists = computeRoomDistances(rooms.length, openEdges, foyerIdx);
  const sortedByDepth = rooms
    .map((r, idx) => ({ r, idx, depth: dists[idx] }))
    .sort((a, b) => b.depth - a.depth);

  const vaultIdx = sortedByDepth[0] ? sortedByDepth[0].idx : rooms.length - 1;
  const sideIdx =
    sortedByDepth.length > 1 && sortedByDepth[1].idx !== foyerIdx
      ? sortedByDepth[1].idx
      : sortedByDepth[sortedByDepth.length - 1].idx;

  // Style vault room & accent gallery/lounge rooms
  const vaultRoom = rooms[vaultIdx];
  fillTiles(
    tiles,
    vaultRoom.x1,
    vaultRoom.y1,
    vaultRoom.x2,
    vaultRoom.y2,
    !isGround ? 'floor_vault' : accent
  );
  if (rooms[foyerIdx] && foyerIdx !== vaultIdx) {
    const fr = rooms[foyerIdx];
    if (fr.x2 - fr.x1 >= 3 && fr.y2 - fr.y1 >= 3) {
      fillTiles(tiles, fr.x1 + 1, fr.y1 + 1, fr.x2 - 1, fr.y2 - 1, accent);
    }
  }

  // Carve interior doorways (vault door locked on upper floor or higher tiers)
  for (let i = 0; i < openEdges.length; i++) {
    const e = openEdges[i];
    const span = e.max - e.min;
    const mid = e.min + (span >= 2 ? randInt(rng, 1, span - 1) : Math.floor(span / 2));
    const touchesVault = e.a === vaultIdx || e.b === vaultIdx;
    let doorTile = 'door_open';
    if (touchesVault && (!isGround || rng() < lockedDoorsRatio + 0.2)) {
      doorTile = 'door_locked';
    } else if (rng() < lockedDoorsRatio * 0.45) {
      doorTile = 'door_locked';
    } else if (rng() < 0.55) {
      doorTile = 'door_closed';
    }
    if (e.orient === 'v') setTileSafe(tiles, e.wallPos, mid, doorTile);
    else setTileSafe(tiles, mid, e.wallPos, doorTile);
  }

  // 5. Exterior street + sealed facade doors on 1F
  if (isGround) {
    paintExteriorStreet(tiles);
    const foyer = rooms[foyerIdx];
    const mainDoorX = Math.floor((foyer.x1 + foyer.x2) / 2);
    setTileSafe(tiles, mainDoorX, by2, 'door_open');
    if (foyer.x2 - foyer.x1 >= 4) {
      setTileSafe(tiles, Math.min(foyer.x2 - 1, mainDoorX + 1), by2, 'door_open');
    }
    const altSouth = southRooms.find((s) => s.idx !== foyerIdx);
    if (altSouth) {
      const svcX = Math.floor((altSouth.r.x1 + altSouth.r.x2) / 2);
      setTileSafe(tiles, svcX, by2, 'door_locked');
    } else if (foyer.x2 - foyer.x1 >= 6) {
      setTileSafe(tiles, foyer.x1 + 1, by2, 'door_locked');
    }
  }

  // 6. Shadow alcoves and creaky floorboards strictly inside room interiors
  for (let i = 0; i < rooms.length; i++) {
    const r = rooms[i];
    if (i % 2 === 0 && isInteriorFloorTile(tiles[r.y1]?.[r.x1])) {
      setTileSafe(tiles, r.x1, r.y1, 'shadow_cover');
      if (r.x2 - r.x1 >= 3) setTileSafe(tiles, r.x1 + 1, r.y1, 'shadow_cover');
    }
    if (rng() > 0.55 && r.x2 - r.x1 >= 2 && r.y2 - r.y1 >= 2) {
      const c = roomCenter(r);
      if (isInteriorFloorTile(tiles[c.ty]?.[c.tx])) {
        setTileSafe(tiles, c.tx, c.ty, 'creaky_floor');
      }
    }
  }

  // 7. Compute guaranteed interior anchors from real carved rooms
  const roomOrder = [foyerIdx, ...sortedByDepth.map((s) => s.idx).filter((i) => i !== foyerIdx)];
  const pickRoom = (slot) => rooms[roomOrder[slot % roomOrder.length]];

  const stairMainRoom = rooms[foyerIdx];
  const stairSvcRoom = pickRoom(Math.max(1, Math.floor(rooms.length / 2)));
  const stairMain = roomPoint(stairMainRoom, 1, 1);
  const stairService = roomPoint(stairSvcRoom, stairSvcRoom.x2 - stairSvcRoom.x1 - 1, 1);

  const primaryAnchor = roomCenter(rooms[vaultIdx]);
  const sideAnchor = roomCenter(rooms[sideIdx]);
  const bonusSafes = [
    roomPoint(pickRoom(2), 1, 1),
    roomPoint(pickRoom(3), 2, 1),
  ];

  const panels = {
    fuse: roomPoint(pickRoom(0), 0, Math.max(0, pickRoom(0).y2 - pickRoom(0).y1 - 1)),
    alarm: roomPoint(pickRoom(1), 1, 0),
    cctv: roomPoint(pickRoom(2), 0, 1),
  };

  const hidingKinds = ['hiding_cabinet', 'hiding_desk', 'hiding_curtain', 'hiding_cabinet'];
  const hidingLabels = ['Oak Wardrobe', 'Security Desk', 'Velvet Curtain', 'Archive Locker'];
  const hidingSpots = [];
  for (let i = 0; i < 4; i++) {
    const r = pickRoom(i);
    const pt = roomPoint(r, i % 2 === 0 ? 0 : r.x2 - r.x1, r.y2 - r.y1);
    hidingSpots.push({ tx: pt.tx, ty: pt.ty, kind: hidingKinds[i], label: hidingLabels[i] });
  }

  // 4 distinct interior patrol loops for Tier 1 - Tier 4 scaling
  const roomsByArea = [...rooms].sort(
    (a, b) => (b.x2 - b.x1 + 1) * (b.y2 - b.y1 + 1) - (a.x2 - a.x1 + 1) * (a.y2 - a.y1 + 1)
  );
  const patrolLoops = [];
  for (let i = 0; i < 4; i++) {
    const r = roomsByArea[i % roomsByArea.length];
    patrolLoops.push(buildPatrolLoopInRoom(r));
  }

  // 6 interior hazard anchors for Tier 1 - Tier 4 scaling
  const hazardKinds = [
    { kind: 'camera', angle: Math.PI / 2 },
    { kind: 'laser', orient: 'h' },
    { kind: 'motion_sensor' },
    { kind: 'pressure_plate' },
    { kind: 'tripwire' },
    { kind: 'camera', angle: Math.PI },
  ];
  const hazardAnchors = [];
  for (let i = 0; i < hazardKinds.length; i++) {
    const r = pickRoom(i + 1);
    const c = roomCenter(r);
    hazardAnchors.push({ ...hazardKinds[i], tx: c.tx, ty: c.ty });
  }

  const cashSpots = [];
  for (let i = 0; i < 6; i++) {
    const r = pickRoom(i);
    const pt = roomPoint(r, randInt(rng, 0, r.x2 - r.x1), randInt(rng, 0, r.y2 - r.y1));
    cashSpots.push(pt);
  }

  const keycardRoom = pickRoom(Math.min(2, rooms.length - 1));
  const keycardSpot = roomPoint(keycardRoom, 1, Math.max(0, keycardRoom.y2 - keycardRoom.y1 - 1));

  const ventRoomA = rooms[foyerIdx];
  const ventRoomB = rooms[sideIdx !== foyerIdx ? sideIdx : vaultIdx];
  const ventPair = [
    roomPoint(ventRoomA, ventRoomA.x2 - ventRoomA.x1, 0),
    roomPoint(ventRoomB, 0, 0),
  ];

  const medRoom = pickRoom(Math.min(3, rooms.length - 1));
  const medkitSpot = roomPoint(medRoom, Math.max(0, medRoom.x2 - medRoom.x1 - 1), medRoom.y2 - medRoom.y1);

  const decorKinds = ['bookshelf', 'plant', 'desk', 'sofa', 'plant', 'bookshelf'];
  const decorProps = [];
  for (let i = 0; i < decorKinds.length; i++) {
    const r = pickRoom(i);
    const pt = roomPoint(r, i % 2 === 0 ? 0 : r.x2 - r.x1, 0);
    decorProps.push({ tx: pt.tx, ty: pt.ty, kind: decorKinds[i] });
  }

  return {
    footprint: { x1: bx1, y1: by1, x2: bx2, y2: by2 },
    roomCount: rooms.length,
    stairMain,
    stairService,
    primaryAnchor,
    sideAnchor,
    bonusSafes,
    panels,
    hidingSpots,
    patrolLoops,
    hazardAnchors,
    cashSpots,
    keycardSpot,
    ventPair,
    medkitSpot,
    decorProps,
  };
}

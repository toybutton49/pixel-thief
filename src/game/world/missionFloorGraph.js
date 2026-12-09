import { placeEnclosedStairwell } from './stairPlacer.js';

export function resolveMissionFloorCount(seed, tierRank) {
  const seedBand = Math.abs(Math.floor(seed / 1009)) % 6;
  if (tierRank >= 3 && seedBand >= 3) return 4;
  if (seedBand >= 2) return 3;
  return 2;
}

export function floorCodeForDistrict(district, index) {
  if (index === 0) return '1F';
  return district === 'suburbs' ? `${index + 1}F` : `B${index}`;
}

export function floorRoleLabel(index, floorCount) {
  if (index === 0) return 'Street Access';
  if (index === floorCount - 1) return 'Vault Core';
  if (floorCount >= 4 && index === 1) return 'Service Level';
  if (floorCount >= 4 && index === 2) return 'Restricted Archive';
  return 'Operations Wing';
}

function pushConnection({
  lowerFloor,
  upperFloor,
  lowerPlaced,
  upperPlaced,
  route,
  entryDirection,
  returnDirection,
}) {
  const connectionId = `stairs_${route}_${lowerFloor.index}_${upperFloor.index}`;
  lowerFloor.stairs.push({
    id: `${connectionId}_${lowerFloor.index}`,
    connectionId,
    route,
    tx: lowerPlaced.tx,
    ty: lowerPlaced.ty,
    doorTx: lowerPlaced.doorTx,
    doorTy: lowerPlaced.doorTy,
    landingTx: lowerPlaced.landingTx,
    landingTy: lowerPlaced.landingTy,
    targetFloor: upperFloor.index,
    targetTx: upperPlaced.tx,
    targetTy: upperPlaced.ty,
    targetDoorTx: upperPlaced.doorTx,
    targetDoorTy: upperPlaced.doorTy,
    targetLandingTx: upperPlaced.landingTx,
    targetLandingTy: upperPlaced.landingTy,
    direction: entryDirection,
    label: `${route === 'main' ? 'Main' : 'Service'} stairs to ${upperFloor.code}`,
  });
  upperFloor.stairs.push({
    id: `${connectionId}_${upperFloor.index}`,
    connectionId,
    route,
    tx: upperPlaced.tx,
    ty: upperPlaced.ty,
    doorTx: upperPlaced.doorTx,
    doorTy: upperPlaced.doorTy,
    landingTx: upperPlaced.landingTx,
    landingTy: upperPlaced.landingTy,
    targetFloor: lowerFloor.index,
    targetTx: lowerPlaced.tx,
    targetTy: lowerPlaced.ty,
    targetDoorTx: lowerPlaced.doorTx,
    targetDoorTy: lowerPlaced.doorTy,
    targetLandingTx: lowerPlaced.landingTx,
    targetLandingTy: lowerPlaced.landingTy,
    direction: returnDirection,
    label: `${route === 'main' ? 'Main' : 'Service'} stairs to ${lowerFloor.code}`,
  });
}

export function linkMissionFloors({
  floors,
  layouts,
  reservedTiles,
  entryDirection,
  returnDirection,
}) {
  for (let boundary = 0; boundary < floors.length - 1; boundary++) {
    const lowerFloor = floors[boundary];
    const upperFloor = floors[boundary + 1];
    for (const route of ['main', 'service']) {
      const lowerAnchor = route === 'main'
        ? layouts[boundary].stairMain
        : layouts[boundary].stairService;
      const upperAnchor = route === 'main'
        ? layouts[boundary + 1].stairMain
        : layouts[boundary + 1].stairService;
      const lowerPlaced = placeEnclosedStairwell(
        lowerFloor,
        lowerAnchor,
        `stairs_${entryDirection}`,
        reservedTiles[boundary]
      );
      const upperPlaced = placeEnclosedStairwell(
        upperFloor,
        upperAnchor,
        `stairs_${returnDirection}`,
        reservedTiles[boundary + 1]
      );
      pushConnection({
        lowerFloor,
        upperFloor,
        lowerPlaced,
        upperPlaced,
        route,
        entryDirection,
        returnDirection,
      });
    }
  }
}

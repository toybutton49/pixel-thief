function isDoorTile(tile) {
  return tile === 'door_closed' || tile === 'door_open' || tile === 'door_locked';
}

export function validateSingleDoorOpenings(floor) {
  const violations = [];
  for (let ty = 0; ty < floor.height; ty++) {
    for (let tx = 0; tx < floor.width; tx++) {
      if (!isDoorTile(floor.tiles[ty]?.[tx])) continue;
      if (
        isDoorTile(floor.tiles[ty]?.[tx - 1]) ||
        isDoorTile(floor.tiles[ty - 1]?.[tx])
      ) {
        violations.push(`Floor ${floor.code} has doubled doors at (${tx},${ty}).`);
      }
    }
  }
  return violations;
}

export function cameraViewIsObstructed(
  camera,
  occupiedProps,
  occupiedInteractables
) {
  for (let distance = 1; distance <= 2; distance++) {
    const key = [
      camera.tx + camera.wallDx * distance,
      camera.ty + camera.wallDy * distance,
    ].join(',');
    if (occupiedProps.has(key) || occupiedInteractables.has(key)) return true;
  }
  return false;
}

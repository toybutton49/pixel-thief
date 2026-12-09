export const MISSION_PROFILES = [
  {
    id: 'quiet_shift',
    label: 'Quiet Shift',
    summary: 'Fewer patrols, more technical security.',
    enemyDelta: -1,
    hazardDelta: 1,
    extraCash: 0,
    extraProps: 1,
    cashMult: 0.92,
    extraHiding: 1,
    lockedDoorBonus: -0.05,
    keyPlan: 'balanced',
    focusAsset: 'server_rack',
  },
  {
    id: 'cash_transit',
    label: 'Cash Transit',
    summary: 'Richer loose cash and exposed valuables.',
    enemyDelta: 0,
    hazardDelta: 0,
    extraCash: 2,
    extraProps: 0,
    cashMult: 1.38,
    extraHiding: 0,
    lockedDoorBonus: 0,
    keyPlan: 'street_heavy',
    focusAsset: 'bar_cart',
  },
  {
    id: 'lockdown',
    label: 'Lockdown',
    summary: 'More guards, more sensors, stronger rewards.',
    enemyDelta: 1,
    hazardDelta: 2,
    extraCash: 1,
    extraProps: 1,
    cashMult: 1.22,
    extraHiding: 0,
    lockedDoorBonus: 0.12,
    keyPlan: 'vault_heavy',
    focusAsset: 'server_rack',
  },
  {
    id: 'maintenance_window',
    label: 'Maintenance Window',
    summary: 'Fewer sensors and more quiet routes.',
    enemyDelta: 0,
    hazardDelta: -1,
    extraCash: 0,
    extraProps: 2,
    cashMult: 1,
    extraHiding: 2,
    lockedDoorBonus: -0.1,
    keyPlan: 'chaotic',
    focusAsset: 'file_cart',
  },
];

export function resolveMissionProfile(profileId, seed) {
  return (
    MISSION_PROFILES.find((profile) => profile.id === profileId) ||
    MISSION_PROFILES[Math.abs(seed) % MISSION_PROFILES.length]
  );
}

export function resolveKeyFloorSplit(
  profile,
  rng,
  floorCount = 2,
  keyCount = 4
) {
  const quota = Array(floorCount).fill(0);
  if (profile.keyPlan === 'street_heavy') {
    quota[0] = Math.min(3, keyCount);
    for (let key = quota[0]; key < keyCount; key++) {
      quota[(key - quota[0]) % (floorCount - 1) + 1]++;
    }
    return quota;
  }
  if (profile.keyPlan === 'vault_heavy') {
    quota[0] = Math.min(1, keyCount);
    for (let key = quota[0]; key < keyCount; key++) {
      const depth = Math.max(1, floorCount - 1 - ((key - quota[0]) % 2));
      quota[depth]++;
    }
    return quota;
  }
  if (profile.keyPlan === 'chaotic') {
    for (let key = 0; key < keyCount; key++) {
      quota[Math.floor(rng() * floorCount)]++;
    }
    return quota;
  }
  for (let key = 0; key < keyCount; key++) {
    quota[key % floorCount]++;
  }
  return quota;
}

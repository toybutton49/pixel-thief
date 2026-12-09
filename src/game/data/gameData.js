import { BUILDING_ARCHETYPES } from './buildingArchetypes.js';
import { GAME_CONFIG } from './gameConfig.js';
export { DEFAULT_SETTINGS, XBOX_BUTTON_LABELS } from './controlDefaults.js';
import {
  DIFFICULTY_TIER_ORDER,
  defaultTierForDistrict,
  resolveDifficultyTier,
} from './missionTiers.js';
import { resolveMissionProfile } from './missionProfiles.js';

export {
  BUILDING_ARCHETYPES,
  DIFFICULTY_TIER_ORDER,
  resolveDifficultyTier,
};
export const TILE_SIZE = GAME_CONFIG.tileSize;
export const TOWN_NAME = GAME_CONFIG.townName;
export const PISTOL_COST = GAME_CONFIG.economy.pistolCost;
export const PISTOL_MAG_SIZE = GAME_CONFIG.economy.pistolMagSize;
export const PISTOL_INCLUDED_AMMO = GAME_CONFIG.economy.pistolIncludedAmmo;
export const SIDEARM_SUPPRESSOR_COST = GAME_CONFIG.economy.suppressorCost;
export const AMMO_PACK_COST = GAME_CONFIG.economy.ammoPackCost;
export const AMMO_PACK_COUNT = GAME_CONFIG.economy.ammoPackCount;
export const MAX_LOADOUT_SLOTS = GAME_CONFIG.maxLoadoutSlots;

// BUILDING_ARCHETYPES is defined in ./buildingArchetypes.js and re-exported above.

export const ATMOSPHERE_MOODS = [
  { id: 'twilight_gold', label: 'Twilight Gold', tint: 'rgba(18, 24, 52, 0.14)', particleKind: 'firefly' },
  { id: 'midnight_rain', label: 'Midnight Rain', tint: 'rgba(12, 24, 48, 0.22)', particleKind: 'rain' },
  { id: 'moonlit_fog', label: 'Moonlit Mist', tint: 'rgba(22, 34, 56, 0.16)', particleKind: 'mist' },
  { id: 'amber_dusk', label: 'Amber Dusk', tint: 'rgba(54, 24, 14, 0.12)', particleKind: 'dust' },
];

export const LOCATION_TWISTS = [
  { id: 'vent_shortcut', label: 'Air-Duct Bypass', summary: 'Connected floor vents link separated wings for silent flank routes.' },
  { id: 'extra_stash', label: 'Rich Cash Vault', summary: 'Extra loose cash bundles and a display relic were left out after hours.' },
  { id: 'patrol_shift', label: 'Late Shift Roster', summary: 'Guards carry spare brass keycards while rotating across rooms.' },
  { id: 'heavy_grid', label: 'Laser Security Grid', summary: 'Reinforced security sensors guard the inner core with high-value rewards.' },
];

export const OBJECTIVE_MODES = [
  { id: 'safe_crack', label: 'Safe Cracker', primaryKind: 'safe', verb: 'Crack' },
  { id: 'vault_hack', label: 'Cipher Hack', primaryKind: 'vault_terminal', verb: 'Hack' },
  { id: 'relic_heist', label: 'Gallery Theft', primaryKind: 'painting_safe', verb: 'Steal' },
  { id: 'strongbox_lift', label: 'Strongbox Run', primaryKind: 'loot_case', verb: 'Lift' },
];

export const DISTRICT_METADATA = {
  suburbs: {
    name: 'Robintown Oakridge',
    venueType: '2-Story Residence',
    securityLabel: 'Low Security',
    floorPalette: 'Warm Oak & Emerald Rugs',
    accentColor: '#34D399',
    basePayout: 1350,
    floorLayoutLabel: '1F Parlor + 2F Study',
  },
  financial: {
    name: 'Robintown Financial Quarter',
    venueType: '2-Level Branch Bank',
    securityLabel: 'Medium Security',
    floorPalette: 'Polished Marble & Brass',
    accentColor: '#FBBF24',
    basePayout: 2650,
    floorLayoutLabel: '1F Teller Hall + B1 Depository Vault',
  },
  citadel: {
    name: 'Robintown Civic Vaults',
    venueType: '2-Level Government Archive',
    securityLabel: 'High Security',
    floorPalette: 'Slate Stone & Crimson Trim',
    accentColor: '#F87171',
    basePayout: 4400,
    floorLayoutLabel: '1F Civic Atrium + B1 Treasury Core',
  },
};

export const WEAPONS = {
  combat_knife: {
    id: 'combat_knife',
    name: 'Tactical Knife',
    shortName: 'Knife',
    role: 'Silent Melee (1 Belt Slot)',
    description: 'Compact steel blade for quiet close-quarters takedowns. Takes 1 of 4 mission slots.',
    cost: 0,
    accentColor: '#E2E8F0',
  },
  pistol_9mm: {
    id: 'pistol_9mm',
    name: 'Compact 9mm',
    shortName: '9mm Pistol',
    role: 'Sidearm (1 Belt Slot)',
    description: 'Manual-reload pistol that starts holstered. Ammo is stored separately and takes no slot.',
    cost: PISTOL_COST,
    accentColor: '#F59E0B',
  },
};

export const GADGETS = {
  lockpick: {
    id: 'lockpick',
    name: 'Lockpick Rig',
    shortName: 'Lockpick',
    role: 'Required for Locks & Safes',
    description: 'Required to pick locked doors, wall safes, and vault tumblers without explosives.',
    cost: 0,
    refillCost: 85,
    maxCarry: 5,
    unlockCost: 0,
    startsUnlocked: true,
    noiseRadiusTiles: 1.0,
    cooldownSec: 0.5,
    accentColor: '#FBBF24',
  },
  decoy: {
    id: 'decoy',
    name: 'Acoustic Decoy',
    shortName: 'Decoy',
    role: 'Lure Patrols Away',
    description: 'Clockwork ticker emitting visible sound waves that pull Robintown patrols off post.',
    cost: 150,
    refillCost: 110,
    maxCarry: 4,
    unlockCost: 0,
    startsUnlocked: true,
    noiseRadiusTiles: 6.5,
    cooldownSec: 1.0,
    accentColor: '#38BDF8',
  },
  smoke_canister: {
    id: 'smoke_canister',
    name: 'Smoke Canister',
    shortName: 'Smoke',
    role: 'Break Sightlines',
    description: 'Drops dense cover smoke to cut vision cones and cool down pursuing cops.',
    cost: 220,
    refillCost: 145,
    maxCarry: 3,
    unlockCost: 300,
    startsUnlocked: false,
    noiseRadiusTiles: 3.0,
    cooldownSec: 1.2,
    accentColor: '#94A3B8',
  },
  emp_jammer: {
    id: 'emp_jammer',
    name: 'EMP Jammer',
    shortName: 'EMP Jammer',
    role: 'Disable Security Grid',
    description: 'Shorts cameras, lasers, motion sensors, pressure plates, and stuns patrols.',
    cost: 300,
    refillCost: 210,
    maxCarry: 3,
    unlockCost: 420,
    startsUnlocked: false,
    noiseRadiusTiles: 2.5,
    cooldownSec: 1.5,
    accentColor: '#60A5FA',
  },
  silenced_dart: {
    id: 'silenced_dart',
    name: 'Sleep Dart',
    shortName: 'Sleep Dart',
    role: 'Bloodless Knockout',
    description: 'Fires a quiet tranquilizer dart that knocks out guards without leaving blood.',
    cost: 340,
    refillCost: 185,
    maxCarry: 4,
    unlockCost: 540,
    startsUnlocked: false,
    noiseRadiusTiles: 1.4,
    cooldownSec: 0.7,
    accentColor: '#34D399',
  },
  breach_charge: {
    id: 'breach_charge',
    name: 'Breach Charge',
    shortName: 'Breach',
    role: 'Loud Instant Entry',
    description: 'Blows open locked doors, shutters, and safes immediately with a massive sound wave.',
    cost: 420,
    refillCost: 260,
    maxCarry: 2,
    unlockCost: 720,
    startsUnlocked: false,
    noiseRadiusTiles: 11.5,
    cooldownSec: 2.0,
    accentColor: '#F87171',
  },
};

export const GADGET_ORDER = [
  'lockpick',
  'decoy',
  'smoke_canister',
  'emp_jammer',
  'silenced_dart',
  'breach_charge',
];

export const INTEL_OPTIONS = [
  { id: 'blueprints', name: 'Floorplan Blueprints', description: 'Marks hiding spots, fuse/alarm panels, security grids, and cash on minimap.', cost: 220 },
  { id: 'patrols', name: 'Robintown Patrol Roster', description: 'Projects enemy routes and live unit positions on every floor minimap.', cost: 260 },
  { id: 'security_codes', name: 'Alarm Routing Codes', description: 'Slows lockpick pins by 18% and slows Heat escalation across the job.', cost: 320 },
];

export const SKILL_TREE = [
  {
    id: 'stealth_1',
    branch: 'stealth',
    name: 'Soft Soles',
    description: 'Shrinks footstep and creaky floorboard sound wave radius by 26%.',
    xpCost: 100,
    effectKey: 'footstep_noise_mult',
    effectValue: 0.74,
  },
  {
    id: 'stealth_2',
    branch: 'stealth',
    name: 'Low Profile',
    description: 'Reduces guard and cop visual notice distance by 22%.',
    xpCost: 210,
    requiresId: 'stealth_1',
    effectKey: 'enemy_notice_dist_mult',
    effectValue: 0.78,
  },
  {
    id: 'stealth_3',
    branch: 'stealth',
    name: 'Ghost Hands',
    description: 'Widens precision timing sweet spots by +24% on safes, doors, and terminals.',
    xpCost: 340,
    requiresId: 'stealth_2',
    effectKey: 'timing_zone_bonus',
    effectValue: 0.24,
  },
  {
    id: 'mob_1',
    branch: 'mobility',
    name: 'Fleet Footwork',
    description: 'Increases walk, crouch, and run movement speed by +14%.',
    xpCost: 110,
    effectKey: 'move_speed_mult',
    effectValue: 1.14,
  },
  {
    id: 'mob_2',
    branch: 'mobility',
    name: 'Adrenaline Focus',
    description: 'Unlocks Slow Time [T]: slows guards, cameras, and hazards by 25% for 3 seconds.',
    xpCost: 220,
    requiresId: 'mob_1',
    effectKey: 'slow_time_unlock',
    effectValue: 1,
  },
  {
    id: 'mob_3',
    branch: 'mobility',
    name: 'Sprinter Stride',
    description: 'Adds another +10% to walk and run speed for rapid escapes.',
    xpCost: 340,
    requiresId: 'mob_2',
    effectKey: 'move_speed_mult',
    effectValue: 1.1,
  },
  {
    id: 'arms_1',
    branch: 'arms',
    name: 'Black Market Firearms',
    description: 'Unlocks the Compact 9mm Pistol for purchase in the Back Alley Shop.',
    xpCost: 130,
    effectKey: 'unlock_gun_purchase',
    effectValue: 1,
  },
  {
    id: 'arms_2',
    branch: 'arms',
    name: 'Spare Magazine',
    description: 'Start every mission with +1 extra 9mm magazine (+8 reserve rounds) automatically.',
    xpCost: 220,
    requiresId: 'arms_1',
    effectKey: 'starting_extra_mags',
    effectValue: 1,
  },
  {
    id: 'arms_3',
    branch: 'arms',
    name: 'Kevlar Lining',
    description: 'Increases maximum Vitality by +15 HP for loud firefights and escapes.',
    xpCost: 340,
    requiresId: 'arms_2',
    effectKey: 'max_hp_bonus',
    effectValue: 15,
  },
  {
    id: 'tech_1',
    branch: 'tech',
    name: 'Overclocked EMP',
    description: 'EMP Jammer disables cameras, lasers, and motion sensors for +4.5 extra seconds.',
    xpCost: 120,
    effectKey: 'emp_duration_bonus',
    effectValue: 4.5,
  },
  {
    id: 'tech_2',
    branch: 'tech',
    name: 'Sensor Spoofer',
    description: 'Lets you sneak safely across armed pressure plates and softens motion sensor sweep.',
    xpCost: 230,
    requiresId: 'tech_1',
    effectKey: 'plate_grace_bonus',
    effectValue: 0.65,
  },
  {
    id: 'tech_3',
    branch: 'tech',
    name: 'Premier Fence',
    description: 'Boosts fenced loot payouts across Robintown by +18%.',
    xpCost: 350,
    requiresId: 'tech_2',
    effectKey: 'fence_value_mult',
    effectValue: 1.18,
  },
];

export function isWeaponItem(item) {
  return item === 'combat_knife' || item === 'pistol_9mm';
}

export function generateProceduralEmail(seed, district, index, difficultyTierId = null) {
  const meta = DISTRICT_METADATA[district];
  const tier = resolveDifficultyTier(difficultyTierId || defaultTierForDistrict(district), district);
  const securityLevel = tier.rank;
  const archetype = BUILDING_ARCHETYPES[Math.abs(seed + index) % BUILDING_ARCHETYPES.length];
  const objectiveMode = OBJECTIVE_MODES[Math.abs(seed * 3 + index) % OBJECTIVE_MODES.length];
  const atmosphere = ATMOSPHERE_MOODS[Math.abs(seed * 5 + index) % ATMOSPHERE_MOODS.length];
  const twist = LOCATION_TWISTS[Math.abs(seed * 7 + index) % LOCATION_TWISTS.length];

  const targetsByMode = {
    safe_crack: {
      suburbs: ['Alder Heirloom Safe', 'Oakridge Silver Vault', 'Kensington Study Safe'],
      financial: ['Robintown Trust Vault', 'Crown Bullion Safe', 'Depository Reserve Safe'],
      citadel: ['Robintown Treasury Safe', 'Municipal Mint Vault', 'Civic Bullion Core'],
    },
    vault_hack: {
      suburbs: ['Estate Ledger Terminal', 'Private Trust Console', 'Oakridge Data Vault'],
      financial: ['Swift Clearing Terminal', 'Bank Mainframe Core', 'Bearer Bond Server'],
      citadel: ['Civic Archive Cipher Core', 'Robintown Master Server', 'Registry Vault Node'],
    },
    relic_heist: {
      suburbs: ['Gilded Harbor Portrait', 'Velvet Gallery Canvas', 'Emerald Tapestry Safe'],
      financial: ['Founder Portrait Vault', 'Crown Charter Relic', 'Gold Leaf Frame Safe'],
      citadel: ['Robintown Charter Portrait', 'Director Gallery Vault', 'Civic Seal Relic'],
    },
    strongbox_lift: {
      suburbs: ['Collector Strongbox', 'Whitmore Jewel Case', 'Parlor Silver Chest'],
      financial: ['Armored Courier Case', 'Executive Bond Box', 'Gold Proof Strongbox'],
      citadel: ['Diplomatic Cipher Case', 'Treasury Seal Box', 'Blackbook Strongbox'],
    },
  };

  const sides = {
    suburbs: ['Antique Chronometer', 'Emerald Brooch', 'Collector Stamp Folio', 'Gilded Pocket Watch'],
    financial: ['Manager Bond Folio', 'Signed Bearer Notes', 'Offshore Routing Drive', 'Gold Mint Proof'],
    citadel: ['Director Seal Reliquary', 'Encrypted Master Ledger', 'Audit Reel Case', 'Civic Seal Cylinder'],
  };

  const targetPool = targetsByMode[objectiveMode.id][district];
  const sidePool = sides[district];
  const targetName = targetPool[Math.abs(seed) % targetPool.length];
  const sideObjectiveName = sidePool[Math.abs(seed + 5) % sidePool.length];
  const basePrimary = meta.basePayout + (Math.abs(seed) % 5) * 110;
  const primaryPayout = Math.round(basePrimary * tier.payoutMult);
  const sideBonusPayout = Math.round(primaryPayout * 0.34);
  const missionProfile = resolveMissionProfile(null, seed + 19);

  return {
    id: `email_robintown_${district}_${tier.id}_${seed}_${index}`,
    sender: 'Vesper',
    senderHandle: 'vesper@robintown-drop.net',
    subject: `${meta.name}: ${targetName}`,
    timestamp: `${String((8 + index * 2) % 24).padStart(2, '0')}:${String((seed % 45) + 10).padStart(2, '0')}`,
    body: `Route: ${archetype.label}. Recover 4 Vault Keys, ${objectiveMode.verb.toLowerCase()} ${targetName}, then exit via the street-level getaway van.`,
    rumor: `${missionProfile.summary} Optional: ${sideObjectiveName} (+$${sideBonusPayout}).`,
    missionId: `robintown_${district}_${tier.id}_${seed}`,
    source: 'procedural',
    district,
    difficultyTierId: tier.id,
    difficultyTierLabel: tier.label,
    difficultyShortLabel: tier.shortLabel,
    difficultyRank: tier.rank,
    archetypeId: archetype.id,
    archetypeLabel: archetype.label,
    venueKind: archetype.venueKind || 'mansion',
    atmosphereId: atmosphere.id,
    atmosphereLabel: atmosphere.label,
    twistId: twist.id,
    twistLabel: twist.label,
    objectiveModeId: objectiveMode.id,
    objectiveModeLabel: objectiveMode.label,
    primaryKind: objectiveMode.primaryKind,
    operationProfileId: missionProfile.id,
    operationProfileLabel: missionProfile.label,
    operationProfileSummary: missionProfile.summary,
    securityLevel,
    seed,
    primaryPayout,
    sideBonusPayout,
    targetName,
    sideObjectiveName,
    read: index === 0,
    completed: false,
  };
}

const RANDOM_DISTRICTS = ['suburbs', 'financial', 'citadel'];

export function generateRandomProceduralEmail(index = 0, seedOverride = null) {
  const seed = typeof seedOverride === 'number' ? seedOverride : 10000 + Math.floor(Math.random() * 89000);
  const district = RANDOM_DISTRICTS[Math.floor(Math.random() * RANDOM_DISTRICTS.length)];
  const tierId = DIFFICULTY_TIER_ORDER[Math.floor(Math.random() * DIFFICULTY_TIER_ORDER.length)];
  return generateProceduralEmail(seed, district, index, tierId);
}

export function createFreshContractBatch(count = GAME_CONFIG.map.contractRefreshCount) {
  const baseSeed = Date.now() + Math.floor(Math.random() * 9973);
  return Array.from({ length: count }, (_, index) =>
    generateRandomProceduralEmail(index, baseSeed + index * 7919)
  );
}

export function createInitialEmails(baseSeed = null) {
  const start = typeof baseSeed === 'number' ? baseSeed : 10000 + Math.floor(Math.random() * 65000);
  const starterTiers = ['tier_1', 'tier_2', 'tier_3'];
  return [0, 1, 2].map((idx) =>
    generateProceduralEmail(
      start + idx * 10717,
      RANDOM_DISTRICTS[(start + idx) % 3],
      idx,
      starterTiers[idx]
    )
  );
}

export function createInitialProgression() {
  const emails = createInitialEmails();
  return {
    cash: GAME_CONFIG.economy.startingCash,
    totalEarned: GAME_CONFIG.economy.startingCash,
    xp: GAME_CONFIG.economy.startingXp,
    unlockedGadgets: ['lockpick', 'decoy'],
    gadgetStock: {
      lockpick: 2,
      decoy: 1,
      smoke_canister: 0,
      emp_jammer: 0,
      silenced_dart: 0,
      breach_charge: 0,
    },
    equippedLoadout: ['combat_knife', 'lockpick', 'decoy'],
    hasKnife: true,
    hasPistol: false,
    hasSuppressor: false,
    equipSuppressor: false,
    ammoReserve: 0,
    overallMadmanScore: GAME_CONFIG.economy.startingMadmanScore,
    madmanHistoryCount: 0,
    unlockedSkills: [],
    completedDistricts: [],
    heistsCompleted: 0,
    heistsFailed: 0,
    goals: {
      heistsCompleted: 0,
      cleanHeistsCompleted: 0,
      securityDevicesDisabled: 0,
      safesCracked: 0,
      financialHeistsCompleted: 0,
      completedMissionSeeds: [],
    },
    seenWelcome: false,
    emails,
    selectedEmailId: emails[0].id,
    purchasedIntel: {},
  };
}

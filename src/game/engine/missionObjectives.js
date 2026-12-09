import { REQUIRED_VAULT_KEYS } from '../data/vaultKeys.js';
import { GAME_CONFIG } from '../data/gameConfig.js';

const INTERACTABLE_KINDS = new Set([
  'alarm_box',
  'alarm_panel',
  'cctv_terminal',
  'document_stash',
  'safe',
]);

function allItems(map) {
  return (map?.floors || []).flatMap((floor) =>
    (floor.interactables || []).map((item) => ({
      ...item,
      floorCode: floor.code,
      floorName: floor.name,
    }))
  );
}

function targetIds(items) {
  return items.map((item) => item.id);
}

function reward(kind, label, cash = 0, xp = 0, standing = '') {
  return { kind, label, cash, xp, standing };
}

/**
 * Builds an objective contract directly from the entities that survived map generation.
 * Definitions contain identifiers instead of coordinates so checkpoints remain compatible.
 */
export function createMissionObjectivePlan(map) {
  const items = allItems(map);
  const floorLabel = `${map?.floors?.length || 2} floors`;
  const primary = items.filter((item) => item.isPrimary);
  const sideTarget = items.filter((item) => item.isSideObjective);
  const valuables = items.filter(
    (item) =>
      !item.isPrimary &&
      !item.isSideObjective &&
      item.value > 0 &&
      INTERACTABLE_KINDS.has(item.kind)
  );
  const cctv = items.filter((item) => item.kind === 'cctv_terminal');
  const alarms = items.filter(
    (item) => item.kind === 'alarm_panel' || item.kind === 'alarm_box'
  );
  const primaryTarget = primary[0];
  const side = sideTarget[0];

  return [
    {
      id: 'primary_keys',
      group: 'primary',
      stage: 1,
      label: 'Recover the Vault Keys',
      description: `Search ${floorLabel} for all four Vault Keys.`,
      isPrimary: true,
      targetCount: REQUIRED_VAULT_KEYS,
      targetIds: [],
      location: floorLabel,
      reward: reward('gate', 'Unlocks the primary target'),
    },
    {
      id: 'primary_target',
      group: 'primary',
      stage: 2,
      label: `${map?.objectiveModeLabel || 'Secure'}: ${map?.targetName || 'Primary Target'}`,
      description: `Secure ${primaryTarget?.label || map?.targetName || 'the primary target'} in the ${primaryTarget?.floorCode || 'upper'} wing.`,
      isPrimary: true,
      targetCount: primary.length || 1,
      targetIds: targetIds(primary),
      location: primaryTarget?.floorCode || 'Target floor',
      reward: reward(
        'primary',
        'Carried loot plus contract payout at extraction',
        Number(map?.primaryPayout || 0)
      ),
    },
    {
      id: 'primary_extraction',
      group: 'primary',
      stage: 3,
      label: 'Extract at the Getaway Van',
      description: 'Return to the exterior 1F extraction zone after securing the target.',
      isPrimary: true,
      targetCount: 1,
      targetIds: [],
      location: '1F getaway van',
      reward: reward('extract', 'Banks all carried loot and completed bonuses'),
    },
    {
      id: 'optional_target',
      group: 'optional_target',
      stage: 0,
      label: `Optional Target: ${map?.sideObjectiveName || 'Side Objective'}`,
      description: `Secure ${side?.label || map?.sideObjectiveName || 'the optional target'}.`,
      isPrimary: false,
      targetCount: sideTarget.length || 1,
      targetIds: targetIds(sideTarget),
      location: side?.floorCode || 'Target floor',
      reward: reward(
        'cash_xp',
        'Bonus contract plus carried loot and objective XP',
        Number(map?.sideBonusPayout || 0),
        GAME_CONFIG.economy.xpSideObjective
      ),
    },
    {
      id: 'optional_valuables',
      group: 'optional_security',
      stage: 0,
      label: 'Sweep Auxiliary Valuables',
      description: `Open every generated bonus document stash or wall safe (${valuables.length} placed).`,
      isPrimary: false,
      targetCount: valuables.length,
      targetIds: targetIds(valuables),
      location: floorLabel,
      reward: reward(
        'loot_xp',
        'Fenced item values plus safe and side-activity progress',
        valuables.reduce((sum, item) => sum + Number(item.value || 0), 0)
      ),
    },
    {
      id: 'optional_cctv',
      group: 'optional_security',
      stage: 0,
      label: 'Wipe a CCTV Console',
      description: `Use one of ${cctv.length} generated consoles to erase and disable its floor cameras.`,
      isPrimary: false,
      targetCount: cctv.length > 0 ? 1 : 0,
      targetIds: targetIds(cctv),
      location: 'Any floor',
      reward: reward(
        'security',
        'Security XP and stronger stealth standing',
        0,
        GAME_CONFIG.economy.xpPerSecurityDisabled,
        '+14 score'
      ),
    },
    {
      id: 'optional_alarms',
      group: 'optional_security',
      stage: 0,
      label: 'Cut Alarm Junctions',
      description: `Sabotage all ${alarms.length} generated alarm junctions before they report a breach.`,
      isPrimary: false,
      targetCount: alarms.length,
      targetIds: targetIds(alarms),
      location: floorLabel,
      reward: reward(
        'security',
        'Security XP per device and improved stealth standing',
        0,
        alarms.length * GAME_CONFIG.economy.xpPerSecurityDisabled,
        '+6 score'
      ),
    },
  ];
}

function resolvePlan(map) {
  return Array.isArray(map?.objectivePlan) && map.objectivePlan.length > 0
    ? map.objectivePlan
    : createMissionObjectivePlan(map);
}

function countCompletedItems(map, ids) {
  const idSet = new Set(ids);
  return allItems(map).filter((item) => idSet.has(item.id) && item.completed).length;
}

export function evaluateMissionObjectives(engine, outcome = null) {
  const plan = resolvePlan(engine.map);
  const keysCollected = (engine.player?.collectedVaultKeys || []).length;
  const primaryComplete = Boolean(
    engine.isPrimaryComplete
      ? engine.isPrimaryComplete()
      : allItems(engine.map).some((item) => item.isPrimary && item.completed)
  );
  const extracted = outcome === 'victory';

  const activePrimaryStage = !primaryComplete
    ? keysCollected >= REQUIRED_VAULT_KEYS
      ? 2
      : 1
    : 3;

  return plan.map((definition) => {
    let current = 0;
    let completed = false;

    if (definition.id === 'primary_keys') {
      current = Math.min(keysCollected, definition.targetCount);
      completed = current >= definition.targetCount;
    } else if (definition.id === 'primary_extraction') {
      current = extracted ? 1 : 0;
      completed = extracted;
    } else if (definition.id === 'optional_cctv') {
      current = countCompletedItems(engine.map, definition.targetIds) > 0 || engine.telemetry?.cctvErased ? 1 : 0;
      completed = current >= definition.targetCount && definition.targetCount > 0;
    } else {
      current = countCompletedItems(engine.map, definition.targetIds);
      completed = definition.targetCount > 0 && current >= definition.targetCount;
    }

    if (definition.id === 'primary_target') {
      current = primaryComplete ? definition.targetCount : 0;
      completed = primaryComplete;
    }

    return {
      ...definition,
      current: Math.min(current, definition.targetCount),
      completed,
      locked: definition.isPrimary && definition.stage > activePrimaryStage,
      active: definition.isPrimary && definition.stage === activePrimaryStage,
      failed: outcome === 'defeat' && definition.isPrimary && definition.stage === activePrimaryStage,
    };
  });
}

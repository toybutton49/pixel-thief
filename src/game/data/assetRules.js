const RULES = {
  safe: { blocksMovement: true, family: 'objective', collisionScale: 0.82 },
  vault_terminal: { blocksMovement: true, family: 'objective', collisionScale: 0.82 },
  painting_safe: { blocksMovement: true, family: 'objective', collisionScale: 0.7 },
  loot_case: { blocksMovement: true, family: 'objective', collisionScale: 0.72 },
  document_stash: { blocksMovement: true, family: 'objective', collisionScale: 0.68 },
  bookshelf: {
    blocksMovement: true,
    family: 'furniture',
    collisionScale: 0.8,
    placement: 'wall_adjacent',
  },
  cabinet: {
    blocksMovement: true,
    family: 'furniture',
    canHide: true,
    canConcealBody: true,
    hideName: 'Cabinet',
    enterPrompt: 'Hide in Cabinet',
    exitPrompt: 'Step Out of Cabinet',
    placement: 'wall_adjacent',
  },
  crate_stack: { blocksMovement: true, family: 'storage', breakable: false, collisionScale: 0.82 },
  desk: {
    blocksMovement: true,
    family: 'furniture',
    canHide: true,
    canConcealBody: true,
    hideName: 'Desk',
    enterPrompt: 'Duck Under Desk',
    exitPrompt: 'Step Out from Under Desk',
  },
  dining_table: { blocksMovement: true, family: 'furniture' },
  display_case: { blocksMovement: true, family: 'fixture', breakable: true, collisionScale: 0.72 },
  fireplace: { blocksMovement: true, family: 'fixture' },
  fountain: { blocksMovement: true, family: 'fixture' },
  lamp: { blocksMovement: true, family: 'fixture', collisionScale: 0.42 },
  plant: { blocksMovement: true, family: 'decor', collisionScale: 0.62 },
  sofa: { blocksMovement: true, family: 'furniture', placement: 'wall_adjacent' },
  statue: { blocksMovement: true, family: 'fixture' },
  tree: { blocksMovement: false, family: 'exterior', collisionScale: 0.5 },
  vault_pillar: { blocksMovement: true, family: 'structure' },
  server_rack: {
    blocksMovement: true,
    family: 'security',
    collisionScale: 0.78,
    placement: 'wall_adjacent',
  },
  file_cart: { blocksMovement: true, family: 'storage', collisionScale: 0.7 },
  reception_bench: {
    blocksMovement: true,
    family: 'furniture',
    collisionScale: 0.86,
    placement: 'wall_adjacent',
  },
  bar_cart: {
    blocksMovement: true,
    family: 'service',
    collisionScale: 0.74,
    placement: 'wall_adjacent',
  },
  hiding_cabinet: {
    blocksMovement: true,
    family: 'furniture',
    canHide: true,
    canConcealBody: true,
    hideName: 'Wardrobe',
    enterPrompt: 'Hide in Wardrobe',
    exitPrompt: 'Step Out of Wardrobe',
  },
  hiding_curtain: {
    blocksMovement: true,
    family: 'cover',
    canHide: true,
    canConcealBody: true,
    hideName: 'Curtain Alcove',
    enterPrompt: 'Slip Behind Curtain',
    exitPrompt: 'Step Out of Curtain Alcove',
    placement: 'wall_adjacent',
  },
  hiding_desk: {
    blocksMovement: true,
    family: 'furniture',
    canHide: true,
    canConcealBody: true,
    hideName: 'Desk',
    enterPrompt: 'Duck Under Desk',
    exitPrompt: 'Step Out from Under Desk',
  },
  fuse_box: {
    blocksMovement: false,
    family: 'security',
    placement: 'wall',
    effectLifetime: 'timed',
  },
  alarm_panel: {
    blocksMovement: false,
    family: 'security',
    placement: 'wall',
    effectLifetime: 'mission',
    effectScope: 'mission',
  },
  alarm_box: {
    blocksMovement: false,
    family: 'security',
    placement: 'wall',
    effectLifetime: 'mission',
    effectScope: 'mission',
  },
  cctv_terminal: {
    blocksMovement: false,
    family: 'security',
    placement: 'desk',
    effectLifetime: 'mission',
    effectScope: 'floor',
  },
  medkit_station: { blocksMovement: false, family: 'utility', placement: 'wall' },
  vent_grate: { blocksMovement: false, family: 'utility', placement: 'wall' },
};

const DEFAULT_RULE = Object.freeze({
  blocksMovement: false,
  family: 'interactable',
  breakable: false,
  collisionScale: 0.72,
  canHide: false,
  canConcealBody: false,
  placement: 'floor',
  effectLifetime: 'permanent',
  effectScope: 'floor',
});

export const ASSET_RULES = Object.freeze(
  Object.fromEntries(
    Object.entries(RULES).map(([kind, rule]) => [
      kind,
      Object.freeze({ ...DEFAULT_RULE, ...rule }),
    ])
  )
);

export function getAssetRule(kind) {
  return ASSET_RULES[kind] || DEFAULT_RULE;
}

export function applyAssetRule(asset) {
  const rule = getAssetRule(asset.kind);
  return {
    ...asset,
    blocksMovement: Boolean(asset.exterior ? false : asset.blocksMovement ?? rule.blocksMovement),
    breakable: Boolean(asset.breakable ?? rule.breakable),
    collisionScale: asset.collisionScale ?? rule.collisionScale,
    canHide: Boolean(asset.canHide ?? rule.canHide),
    canConcealBody: Boolean(asset.canConcealBody ?? rule.canConcealBody),
    placement: asset.placement || rule.placement,
    family: asset.family || rule.family,
    effectLifetime: asset.effectLifetime || rule.effectLifetime,
    effectScope: asset.effectScope || rule.effectScope,
  };
}

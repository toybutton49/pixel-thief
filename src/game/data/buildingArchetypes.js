/**
 * Procedural Robintown building archetypes covering storefronts, docks,
 * mansions, galleries, speakeasies, banks, and BSP procedural compounds.
 */

export const BUILDING_ARCHETYPES = [
  {
    id: 'courtyard_wings',
    label: 'Courtyard Villa',
    venueKind: 'mansion',
    description: 'Central sunlit atrium flanked by east and west rooms.',
  },
  {
    id: 'split_corridor',
    label: 'Twin Hallway Bank',
    venueKind: 'bank',
    description: 'Reception lobby splitting into guarded north-south corridors.',
  },
  {
    id: 'vault_ring',
    label: 'Bullion Vault Ring',
    venueKind: 'bank',
    description: 'Wrap-around security loop enclosing a hardened central vault.',
  },
  {
    id: 'l_wing_manor',
    label: 'L-Wing Estate',
    venueKind: 'mansion',
    description: 'Conservatory lounge opening into an angled study and library wing.',
  },
  {
    id: 'twin_atrium',
    label: 'Dual Atrium Exchange',
    venueKind: 'bank',
    description: 'Two linked wings joined by a guarded security bridge.',
  },
  {
    id: 'maze_archive',
    label: 'Civic Archive Chambers',
    venueKind: 'citadel',
    description: 'Interconnected puzzle chambers with a locked rear shortcut.',
  },
  {
    id: 'clocktower_gallery',
    label: 'Clocktower Gallery',
    venueKind: 'gallery',
    description: 'Skylight exhibition rotunda flanked by velvet display wings.',
  },
  {
    id: 'speakeasy_club',
    label: 'Velvet Speakeasy',
    venueKind: 'storefront',
    description: 'Front parlor lounge hiding a partitioned backroom and cellar vault.',
  },
  {
    id: 'highstreet_storefront',
    label: 'High-Street Jewelry Storefront',
    venueKind: 'storefront',
    description: 'Wide glass showroom with display counters, stockroom, and alley entry.',
  },
  {
    id: 'pawn_exchange',
    label: 'Clockwork Pawnshop',
    venueKind: 'storefront',
    description: 'Retail counter with barred appraisal room and hidden rear vault.',
  },
  {
    id: 'harbor_docks',
    label: 'Harbor Cargo Docks',
    venueKind: 'docks',
    description: 'Waterfront shipping warehouse with crate aisles and customs office.',
  },
  {
    id: 'bsp_estate',
    label: 'Procedural Manor',
    venueKind: 'mansion',
    description: 'Seed-partitioned multi-room manor with unique walls, doors, and vault wing.',
    proceduralBsp: true,
  },
  {
    id: 'bsp_depository',
    label: 'Procedural Bank',
    venueKind: 'bank',
    description: 'Seed-partitioned depository with custom corridors and enclosed security core.',
    proceduralBsp: true,
  },
  {
    id: 'bsp_fortress',
    label: 'Procedural Citadel',
    venueKind: 'citadel',
    description: 'Seed-partitioned civic compound with layered inner rooms and locked vault.',
    proceduralBsp: true,
  },
  {
    id: 'bsp_atelier',
    label: 'Procedural Storefront',
    venueKind: 'storefront',
    description: 'Seed-partitioned boutique gallery with irregular showrooms and stealth loops.',
    proceduralBsp: true,
  },
  {
    id: 'bsp_docks_depot',
    label: 'Procedural Dockside Depot',
    venueKind: 'docks',
    description: 'Seed-partitioned harbor warehouse with freight bays and locked shipping vault.',
    proceduralBsp: true,
  },
];

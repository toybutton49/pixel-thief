/**
 * Break the Safe 4-Key System definitions.
 * Every Robintown heist scatters 4 color-coded Vault Keys purely randomly
 * across enclosed interior rooms of the building. All 4 keys must be gathered
 * before unlocking the Primary Safe.
 */

export const REQUIRED_VAULT_KEYS = 4;

export const VAULT_KEYS = [
  {
    id: 'key_amber',
    name: 'Amber Vault Key',
    shortName: 'Amber Key',
    color: '#F59E0B',
    highlight: '#FEF08A',
    rim: '#78350F',
    glowRgba: 'rgba(245, 158, 11, 0.42)',
  },
  {
    id: 'key_cyan',
    name: 'Cyan Vault Key',
    shortName: 'Cyan Key',
    color: '#38BDF8',
    highlight: '#E0F2FE',
    rim: '#0C4A6E',
    glowRgba: 'rgba(56, 189, 248, 0.42)',
  },
  {
    id: 'key_emerald',
    name: 'Emerald Vault Key',
    shortName: 'Emerald Key',
    color: '#34D399',
    highlight: '#D1FAE5',
    rim: '#064E3B',
    glowRgba: 'rgba(52, 211, 153, 0.42)',
  },
  {
    id: 'key_crimson',
    name: 'Crimson Vault Key',
    shortName: 'Crimson Key',
    color: '#F43F5E',
    highlight: '#FFE4E6',
    rim: '#881337',
    glowRgba: 'rgba(244, 63, 94, 0.42)',
  },
];

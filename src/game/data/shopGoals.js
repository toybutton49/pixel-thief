import { evaluateSkillModifiers } from '../mechanics/skillModifiers.js';

/**
 * Single source of truth for Goal-Gated Shop Unlocks in Robintown's Back Alley Shop.
 * Items unlock progressively as the player completes real heist goals or unlocks prerequisite skills.
 */
function evaluateShopUnlock(itemId, progression) {
  const goals = progression.goals;
  const skillMods = evaluateSkillModifiers(progression.unlockedSkills);

  switch (itemId) {
    case 'lockpick':
    case 'decoy':
      return {
        unlocked: true,
        requirementLabel: 'Starter Hardware',
        progressLabel: 'Available',
      };

    case 'pistol_9mm':
      return {
        unlocked: skillMods.canBuyGun,
        requirementLabel: 'Skill: Black Market Firearms',
        progressLabel: skillMods.canBuyGun ? 'Skill Unlocked' : 'Unlock in Computer Skill Tree',
      };

    case 'suppressor': {
      const ok = progression.hasPistol && goals.heistsCompleted >= 1;
      if (!progression.hasPistol) {
        return {
          unlocked: false,
          requirementLabel: 'Own Compact 9mm + 1 Heist',
          progressLabel: `Buy 9mm first (${Math.min(1, goals.heistsCompleted)}/1 heist)`,
        };
      }
      return {
        unlocked: ok,
        requirementLabel: 'Complete 1 Robintown Heist',
        progressLabel: `${Math.min(1, goals.heistsCompleted)}/1 heist completed`,
      };
    }

    case 'smoke_canister': {
      const ok = goals.heistsCompleted >= 1;
      return {
        unlocked: ok,
        requirementLabel: 'Goal: Complete 1 Heist',
        progressLabel: `${Math.min(1, goals.heistsCompleted)}/1 heists`,
      };
    }

    case 'emp_jammer': {
      const ok = goals.securityDevicesDisabled >= 2 || goals.heistsCompleted >= 2;
      return {
        unlocked: ok,
        requirementLabel: 'Goal: Disable 2 Security Devices or 2 Heists',
        progressLabel: `Devices ${Math.min(2, goals.securityDevicesDisabled)}/2 | Heists ${Math.min(2, goals.heistsCompleted)}/2`,
      };
    }

    case 'silenced_dart': {
      const ok = goals.cleanHeistsCompleted >= 1;
      return {
        unlocked: ok,
        requirementLabel: 'Goal: 1 Clean Stealth Heist (Score 70+)',
        progressLabel: `${Math.min(1, goals.cleanHeistsCompleted)}/1 clean heist`,
      };
    }

    case 'breach_charge': {
      const ok = goals.heistsCompleted >= 2 || goals.safesCracked >= 3;
      return {
        unlocked: ok,
        requirementLabel: 'Goal: Complete 2 Heists or Crack 3 Safes',
        progressLabel: `Heists ${Math.min(2, goals.heistsCompleted)}/2 | Safes ${Math.min(3, goals.safesCracked)}/3`,
      };
    }

    default:
      return {
        unlocked: false,
        requirementLabel: 'Locked',
        progressLabel: 'Unavailable',
      };
  }
}

export function getGadgetGoalStatus(itemId, goals) {
  const status = evaluateShopUnlock(itemId, {
    goals,
    unlockedSkills: [],
    hasPistol: false,
  });
  return {
    met: status.unlocked,
    requirementText: status.requirementLabel,
    progressText: status.progressLabel,
  };
}

export function isGadgetGoalMet(itemId, goals) {
  return getGadgetGoalStatus(itemId, goals).met;
}

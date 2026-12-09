import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  AMMO_PACK_COST,
  AMMO_PACK_COUNT,
  DEFAULT_SETTINGS,
  GADGETS,
  INTEL_OPTIONS,
  MAX_LOADOUT_SLOTS,
  PISTOL_COST,
  PISTOL_INCLUDED_AMMO,
  SIDEARM_SUPPRESSOR_COST,
  SKILL_TREE,
  createInitialProgression,
  createFreshContractBatch,
  generateRandomProceduralEmail,
} from '../data/gameData.js';
import {
  deleteSlot,
  downloadSaveFile,
  getLastSaveStatus,
  importIntoSlot,
  listSaveSlots,
  loadFromSlot,
  loadStoredProgression,
  loadStoredSettings,
  saveStoredProgression,
  saveStoredSettings,
  saveToSlot,
} from '../data/saveManager.js';
import { isGadgetGoalMet } from '../data/shopGoals.js';
import { GAME_CONFIG } from '../data/gameConfig.js';
import { evaluateSkillModifiers } from '../mechanics/rules.js';

function loadInitialProgression() {
  return loadStoredProgression() || createInitialProgression();
}

function loadInitialSettings() {
  return loadStoredSettings() || { ...DEFAULT_SETTINGS };
}

export function useGameProgression() {
  const [progression, setProgression] = useState(loadInitialProgression);
  const [settings, setSettings] = useState(loadInitialSettings);
  const [saveSlots, setSaveSlots] = useState(() => listSaveSlots());
  const [activeSaveSlot, setActiveSaveSlot] = useState(1);
  const [toast, setToast] = useState('');
  const [progressionSaveStatus, setProgressionSaveStatus] = useState(
    getLastSaveStatus
  );

  useLayoutEffect(() => {
    const saved = saveStoredProgression(progression);
    const status = {
      ...getLastSaveStatus(),
      savedAt: new Date().toISOString(),
    };
    setProgressionSaveStatus(status);
    if (!saved) {
      setToast(status.message);
    }
  }, [progression]);

  useEffect(() => {
    if (!saveStoredSettings(settings)) {
      setToast(getLastSaveStatus().message);
    }
  }, [settings]);

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  const refreshSlots = useCallback(() => {
    setSaveSlots(listSaveSlots());
  }, []);

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const dismissWelcome = useCallback(() => {
    setProgression((prev) => ({ ...prev, seenWelcome: true }));
  }, []);

  const selectEmail = useCallback((emailId) => {
    setProgression((prev) => ({
      ...prev,
      selectedEmailId: emailId,
      emails: prev.emails.map((e) => (e.id === emailId ? { ...e, read: true } : e)),
    }));
  }, []);

  const scoutNewContract = useCallback(() => {
    setProgression((prev) => {
      const nextEmail = generateRandomProceduralEmail(prev.emails.length);
      return {
        ...prev,
        emails: [nextEmail, ...prev.emails].slice(0, 9),
        selectedEmailId: nextEmail.id,
      };
    });
    showToast('Scouted a new random Robintown contract.');
  }, [showToast]);

  const unlockSkill = useCallback((skillId) => {
    const node = SKILL_TREE.find((s) => s.id === skillId);
    if (!node) return;
    if (progression.unlockedSkills.includes(skillId)) return;
    if (node.requiresId && !progression.unlockedSkills.includes(node.requiresId)) {
      showToast(`Unlock ${node.requiresId} first.`);
      return;
    }
    if (progression.xp < node.xpCost) {
      showToast(`Need ${node.xpCost - progression.xp} more XP.`);
      return;
    }
    setProgression((prev) => {
      if (prev.unlockedSkills.includes(skillId)) return prev;
      if (node.requiresId && !prev.unlockedSkills.includes(node.requiresId)) return prev;
      if (prev.xp < node.xpCost) return prev;
      return {
        ...prev,
        xp: prev.xp - node.xpCost,
        unlockedSkills: [...prev.unlockedSkills, skillId],
      };
    });
    showToast(`Unlocked skill: ${node.name}`);
  }, [progression, showToast]);

  const unlockGadget = useCallback((gadgetId) => {
    const def = GADGETS[gadgetId];
    if (!def) return;
    if (progression.unlockedGadgets.includes(gadgetId)) return;
    if (!isGadgetGoalMet(gadgetId, progression.goals)) {
      showToast('Complete this gadget goal before purchasing it.');
      return;
    }
    if (progression.cash < def.unlockCost) {
      showToast(`Need $${def.unlockCost - progression.cash} more.`);
      return;
    }
    setProgression((prev) => {
      if (prev.unlockedGadgets.includes(gadgetId)) return prev;
      if (!isGadgetGoalMet(gadgetId, prev.goals)) return prev;
      if (prev.cash < def.unlockCost) return prev;
      return {
        ...prev,
        cash: prev.cash - def.unlockCost,
        unlockedGadgets: [...prev.unlockedGadgets, gadgetId],
        gadgetStock: {
          ...prev.gadgetStock,
          [gadgetId]: Math.min(def.maxCarry, (prev.gadgetStock[gadgetId] || 0) + 1),
        },
      };
    });
    showToast(`Unlocked ${def.name} (+1 charge)`);
  }, [progression, showToast]);

  const refillGadget = useCallback((gadgetId) => {
    const def = GADGETS[gadgetId];
    if (!def) return;
    setProgression((prev) => {
      if (!prev.unlockedGadgets.includes(gadgetId)) return prev;
      const cur = prev.gadgetStock[gadgetId] || 0;
      if (cur >= def.maxCarry || prev.cash < def.refillCost) return prev;
      return {
        ...prev,
        cash: prev.cash - def.refillCost,
        gadgetStock: { ...prev.gadgetStock, [gadgetId]: cur + 1 },
      };
    });
  }, []);

  const buyPistol = useCallback(() => {
    const mods = evaluateSkillModifiers(progression.unlockedSkills);
    if (progression.hasPistol) return;
    if (!mods.canBuyGun) {
      showToast('Unlock Black Market Firearms first.');
      return;
    }
    if (progression.cash < PISTOL_COST) {
      showToast(`Need $${PISTOL_COST - progression.cash} more for the 9mm.`);
      return;
    }
    setProgression((prev) => {
      const currentMods = evaluateSkillModifiers(prev.unlockedSkills);
      if (prev.hasPistol || !currentMods.canBuyGun || prev.cash < PISTOL_COST) return prev;
      return {
        ...prev,
        cash: prev.cash - PISTOL_COST,
        hasPistol: true,
        ammoReserve: prev.ammoReserve + PISTOL_INCLUDED_AMMO,
      };
    });
    showToast('Compact 9mm acquired (+8 rounds). Equip in Loadout.');
  }, [progression, showToast]);

  const buySuppressor = useCallback(() => {
    if (!progression.hasPistol) {
      showToast('Buy the 9mm before fitting a suppressor.');
      return;
    }
    if (progression.hasSuppressor) return;
    if (progression.cash < SIDEARM_SUPPRESSOR_COST) {
      showToast(`Need $${SIDEARM_SUPPRESSOR_COST - progression.cash} more.`);
      return;
    }
    setProgression((prev) => {
      if (!prev.hasPistol || prev.hasSuppressor || prev.cash < SIDEARM_SUPPRESSOR_COST) return prev;
      return {
        ...prev,
        cash: prev.cash - SIDEARM_SUPPRESSOR_COST,
        hasSuppressor: true,
        equipSuppressor: true,
      };
    });
    showToast('9mm Suppressor fitted.');
  }, [progression, showToast]);

  const toggleSuppressor = useCallback(() => {
    setProgression((prev) => {
      if (!prev.hasSuppressor) return prev;
      return { ...prev, equipSuppressor: !prev.equipSuppressor };
    });
  }, []);

  const buyAmmoPack = useCallback(() => {
    if (!progression.hasPistol) {
      showToast('Buy the 9mm before stocking ammunition.');
      return;
    }
    if (progression.cash < AMMO_PACK_COST) {
      showToast(`Need $${AMMO_PACK_COST - progression.cash} more.`);
      return;
    }
    setProgression((prev) => {
      if (!prev.hasPistol || prev.cash < AMMO_PACK_COST) return prev;
      return {
        ...prev,
        cash: prev.cash - AMMO_PACK_COST,
        ammoReserve: prev.ammoReserve + AMMO_PACK_COUNT,
      };
    });
  }, [progression, showToast]);

  const buyIntel = useCallback((emailId, intelId) => {
    const opt = INTEL_OPTIONS.find((i) => i.id === intelId);
    if (!opt) return;
    const owned = Boolean(progression.purchasedIntel[emailId]?.[intelId]);
    if (owned) return;
    if (progression.cash < opt.cost) {
      showToast(`Need $${opt.cost - progression.cash} more for this intel.`);
      return;
    }
    setProgression((prev) => {
      const existing = prev.purchasedIntel[emailId] || {};
      if (existing[intelId] || prev.cash < opt.cost) return prev;
      return {
        ...prev,
        cash: prev.cash - opt.cost,
        purchasedIntel: {
          ...prev.purchasedIntel,
          [emailId]: { ...existing, [intelId]: true },
        },
      };
    });
  }, [progression, showToast]);

  const toggleLoadoutItem = useCallback((itemId) => {
    setProgression((prev) => {
      const has = prev.equippedLoadout.includes(itemId);
      if (has) {
        return {
          ...prev,
          equippedLoadout: prev.equippedLoadout.filter((id) => id !== itemId),
        };
      }
      if (prev.equippedLoadout.length >= MAX_LOADOUT_SLOTS) return prev;
      return {
        ...prev,
        equippedLoadout: [...prev.equippedLoadout, itemId],
      };
    });
  }, []);

  const applyMissionSummary = useCallback((summary) => {
    setProgression((prev) => {
      const isWin = summary.outcome === 'victory';
      const completedSeeds = prev.goals.completedMissionSeeds || [];
      const nextSeeds =
        isWin && summary.primaryComplete && !completedSeeds.includes(summary.seed)
          ? [...completedSeeds, summary.seed]
          : completedSeeds;

      const nextGoals = {
        heistsCompleted: prev.goals.heistsCompleted + (isWin ? 1 : 0),
        cleanHeistsCompleted:
          prev.goals.cleanHeistsCompleted +
          (isWin && summary.missionMadmanScore >= 85 ? 1 : 0),
        securityDevicesDisabled:
          prev.goals.securityDevicesDisabled + (isWin ? summary.telemetry.securityDevicesDisabled : 0),
        safesCracked:
          prev.goals.safesCracked + (isWin ? summary.telemetry.safesCracked : 0),
        financialHeistsCompleted:
          prev.goals.financialHeistsCompleted +
          (isWin && (summary.district === 'financial' || summary.district === 'citadel') ? 1 : 0),
        completedMissionSeeds: nextSeeds,
      };

      const refreshedEmails = createFreshContractBatch(
        GAME_CONFIG.map.contractRefreshCount
      );
      const nextCompletedDistricts =
        isWin && !prev.completedDistricts.includes(summary.district)
          ? [...prev.completedDistricts, summary.district]
          : prev.completedDistricts;

      return {
        ...prev,
        cash: prev.cash + summary.netCash,
        totalEarned: prev.totalEarned + summary.netCash,
        xp: prev.xp + summary.xpEarned,
        overallMadmanScore: summary.newOverallMadmanScore,
        madmanHistoryCount: prev.madmanHistoryCount + 1,
        heistsCompleted: prev.heistsCompleted + (isWin ? 1 : 0),
        heistsFailed: prev.heistsFailed + (isWin ? 0 : 1),
        gadgetStock: { ...prev.gadgetStock, ...summary.gadgetsRemaining },
        ammoReserve: prev.hasPistol ? Math.max(0, summary.ammoRemaining) : prev.ammoReserve,
        completedDistricts: nextCompletedDistricts,
        goals: nextGoals,
        emails: refreshedEmails,
        selectedEmailId: refreshedEmails[0].id,
      };
    });
  }, []);

  const handleSaveSlot = useCallback((slotNumber) => {
    saveToSlot(slotNumber, `Robintown Slot ${slotNumber}`, progression, settings);
    setActiveSaveSlot(slotNumber);
    refreshSlots();
    const status = getLastSaveStatus();
    showToast(status.ok ? `Saved to Slot ${slotNumber}.` : status.message);
    return status;
  }, [progression, settings, refreshSlots, showToast]);

  const handleLoadSlot = useCallback((slotNumber) => {
    const loaded = loadFromSlot(slotNumber);
    if (!loaded) {
      showToast(`Slot ${slotNumber} is empty.`);
      return { ok: false, error: `Slot ${slotNumber} is empty.` };
    }
    setProgression(loaded.progression);
    setSettings(loaded.settings);
    setActiveSaveSlot(slotNumber);
    showToast(`Loaded Slot ${slotNumber}.`);
    return { ok: true };
  }, [showToast]);

  const handleDeleteSlot = useCallback((slotNumber) => {
    deleteSlot(slotNumber);
    refreshSlots();
    const status = getLastSaveStatus();
    showToast(status.ok ? `Cleared Slot ${slotNumber}.` : status.message);
    return status;
  }, [refreshSlots, showToast]);

  const handleExportSlot = useCallback((slotNumber) => {
    const existing = loadFromSlot(slotNumber);
    const file =
      existing ||
      saveToSlot(slotNumber, `Robintown Slot ${slotNumber}`, progression, settings);
    downloadSaveFile(file);
    refreshSlots();
    showToast(`Exported Slot ${slotNumber} JSON.`);
    return { ok: true };
  }, [progression, settings, refreshSlots, showToast]);

  const handleImportSlot = useCallback((slotNumber, jsonText) => {
    const res = importIntoSlot(slotNumber, jsonText);
    if (!res.ok) {
      showToast(res.error || 'Import failed.');
      return res;
    }
    setProgression(res.file.progression);
    setSettings(res.file.settings);
    setActiveSaveSlot(slotNumber);
    refreshSlots();
    showToast(`Imported save into Slot ${slotNumber}.`);
    return getLastSaveStatus();
  }, [refreshSlots, showToast]);

  const resetCampaign = useCallback(() => {
    setProgression(createInitialProgression());
    showToast('Started a fresh Robintown career.');
    return { ok: true };
  }, [showToast]);

  return {
    progression,
    settings,
    saveSlots,
    activeSaveSlot,
    toast,
    clearToast: () => setToast(''),
    updateSettings,
    dismissWelcome,
    selectEmail,
    scoutNewContract,
    unlockSkill,
    unlockGadget,
    refillGadget,
    buyPistol,
    buySuppressor,
    toggleSuppressor,
    buyAmmoPack,
    buyIntel,
    toggleLoadoutItem,
    applyMissionSummary,
    progressionSaveStatus,
    handleSaveSlot,
    handleLoadSlot,
    handleDeleteSlot,
    handleExportSlot,
    handleImportSlot,
    resetCampaign,
  };
}

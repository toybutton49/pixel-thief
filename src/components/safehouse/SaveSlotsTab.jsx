import React, { useRef, useState } from 'react';
import { Download, HardDrive, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { TOWN_NAME } from '../../game/data/gameData.js';
import { parseSaveFile } from '../../game/data/saveManager.js';

export function SaveSlotsTab({
  slots,
  activeSlot,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onExportSlot,
  onImportSlot,
  onResetCampaign,
}) {
  const fileInputRef = useRef(null);
  const pendingImportSlotRef = useRef(1);
  const desktopStorage =
    typeof window !== 'undefined' ? window.pixelThiefDesktopStorage : null;
  const localSaveDirectory = desktopStorage?.getSaveDirectory?.() || null;
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingOverwrite, setPendingOverwrite] = useState(null);
  const [slotStatuses, setSlotStatuses] = useState({});
  const [careerStatus, setCareerStatus] = useState(null);

  const updateSlotStatus = (slotIndex, tone, message) => {
    setSlotStatuses((current) => ({
      ...current,
      [slotIndex]: { tone, message },
    }));
  };

  const runAction = async (slotIndex, action, payload, successMessage) => {
    updateSlotStatus(slotIndex, 'working', 'Working...');
    try {
      const result =
        action === 'save'
          ? await onSaveSlot(slotIndex)
          : action === 'load'
            ? await onLoadSlot(slotIndex)
            : action === 'delete'
              ? await onDeleteSlot(slotIndex)
              : action === 'export'
                ? await onExportSlot(slotIndex)
                : await onImportSlot(slotIndex, payload);
      if (result === false || result?.ok === false) {
        throw new Error(result?.error || 'The save operation failed.');
      }
      updateSlotStatus(slotIndex, 'success', successMessage);
      return true;
    } catch (error) {
      updateSlotStatus(
        slotIndex,
        'error',
        error instanceof Error ? error.message : 'The save operation failed.'
      );
      return false;
    }
  };

  const requestSave = (slot) => {
    if (slot.occupied) {
      setPendingOverwrite({ slotIndex: slot.slotIndex, action: 'save' });
      return;
    }
    runAction(slot.slotIndex, 'save', null, `Career saved to Slot ${slot.slotIndex}.`);
  };

  const acceptOverwrite = async () => {
    if (!pendingOverwrite) return;
    const pending = pendingOverwrite;
    const saved = await runAction(
      pending.slotIndex,
      pending.action,
      pending.jsonText,
      pending.action === 'save'
        ? `Career saved over Slot ${pending.slotIndex}.`
        : `Save imported over Slot ${pending.slotIndex}.`
    );
    if (saved) setPendingOverwrite(null);
  };

  const startNewCareer = async () => {
    setCareerStatus({ tone: 'working', message: 'Starting new career...' });
    try {
      const result = await onResetCampaign();
      if (result === false || result?.ok === false) {
        throw new Error(result?.error || 'Could not start a new career.');
      }
      setCareerStatus({ tone: 'success', message: 'New career started successfully.' });
      setConfirmReset(false);
    } catch (error) {
      setCareerStatus({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Could not start a new career.',
      });
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const slotIndex = pendingImportSlotRef.current;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const parsed = parseSaveFile(reader.result);
        if (!parsed.ok) {
          updateSlotStatus(slotIndex, 'error', parsed.error || 'Import failed.');
          return;
        }
        const slot = slots.find((entry) => entry.slotIndex === slotIndex);
        if (slot?.occupied) {
          setPendingOverwrite({ slotIndex, action: 'import', jsonText: reader.result });
        } else {
          runAction(slotIndex, 'import', reader.result, `Save imported into Slot ${slotIndex}.`);
        }
      }
    };
    reader.onerror = () =>
      updateSlotStatus(slotIndex, 'error', 'Could not read the selected save file.');
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4 font-mono">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-900 pb-2">
        <div>
          <h3 className="font-[var(--font-display)] text-sm text-violet-300 uppercase flex items-center gap-2">
            <HardDrive className="w-4 h-4" />
            CAREER SAVE SLOTS
          </h3>
          <p className="text-[11px] text-teal-400">
            {localSaveDirectory
              ? 'Saves are written to a local folder on this PC. Export JSON to make portable backups.'
              : 'Saves stay in this browser. Export a JSON copy to back up or move a career.'}
          </p>
          {localSaveDirectory && (
            <p className="text-[10px] text-teal-300 max-w-xl truncate mt-1" title={localSaveDirectory}>
              Local save folder: {localSaveDirectory}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {localSaveDirectory && (
            <button
              type="button"
              onClick={() => desktopStorage.openSaveDirectory()}
              className="pixel-btn-wood px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer"
              title={localSaveDirectory}
            >
              Open Local Save Folder
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="pixel-btn-crimson px-3 py-1.5 text-[10px] font-bold uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Career
          </button>
        </div>
      </div>

      {confirmReset && (
        <div className="border-2 border-red-500/70 bg-[#29111D] p-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase text-red-200">Start a new career?</p>
            <p className="text-[11px] text-slate-300 mt-1">
              Your current career and any heist checkpoint will be replaced. Saved slots remain unchanged.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="pixel-btn-wood px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer"
            >
              Keep Career
            </button>
            <button
              type="button"
              onClick={startNewCareer}
              className="pixel-btn-crimson px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer"
            >
              Start New Career
            </button>
          </div>
        </div>
      )}

      {careerStatus && (
        <p
          role="status"
          className={`border-l-4 px-3 py-2 text-[11px] font-bold ${
            careerStatus.tone === 'success'
              ? 'border-emerald-400 bg-emerald-950/60 text-emerald-200'
              : careerStatus.tone === 'error'
                ? 'border-red-400 bg-red-950/60 text-red-200'
                : 'border-cyan-400 bg-cyan-950/60 text-cyan-200'
          }`}
        >
          {careerStatus.message}
        </p>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {slots.map((slot) => (
          <div
            key={slot.slotIndex}
            className={`p-3.5 border-2 space-y-3 ${
              activeSlot === slot.slotIndex
                ? 'bg-teal-950/85 border-violet-400'
                : 'bg-[#0B1525] border-teal-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-[var(--font-display)] text-xs text-violet-300">
                SLOT 0{slot.slotIndex}
              </span>
              <span className="text-[10px] text-teal-400">
                {slot.occupied ? 'OCCUPIED' : 'EMPTY'}
              </span>
            </div>

            {slot.occupied ? (
              <div className="text-xs space-y-1 text-teal-200">
                <p>Cash: ${slot.cash} | XP: {slot.xp}</p>
                <p>Standing: {slot.overallMadmanScore}/100</p>
                <p>Heists Cleared: {slot.heistsCompleted}</p>
                <p className="text-[10px] text-teal-500 truncate">
                  Saved: {slot.savedAt ? new Date(slot.savedAt).toLocaleString() : 'Unknown'}
                </p>
              </div>
            ) : (
              <p className="text-xs text-teal-500 py-4">
                No {TOWN_NAME} career stored in this slot yet.
              </p>
            )}

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => requestSave(slot)}
                className="pixel-btn-emerald py-1.5 text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer"
              >
                <Save className="w-3 h-3" />
                SAVE
              </button>
              <button
                type="button"
                disabled={!slot.occupied}
                onClick={() =>
                  runAction(
                    slot.slotIndex,
                    'load',
                    null,
                    `Career loaded from Slot ${slot.slotIndex}.`
                  )
                }
                className={`py-1.5 text-[10px] font-bold uppercase ${
                  slot.occupied ? 'pixel-btn-gold cursor-pointer' : 'pixel-btn-disabled'
                }`}
              >
                LOAD
              </button>
              <button
                type="button"
                onClick={() =>
                  runAction(
                    slot.slotIndex,
                    'export',
                    null,
                    `Slot ${slot.slotIndex} export prepared.`
                  )
                }
                className="pixel-btn-wood py-1.5 text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                EXPORT
              </button>
              <button
                type="button"
                onClick={() => {
                  pendingImportSlotRef.current = slot.slotIndex;
                  if (fileInputRef.current) fileInputRef.current.click();
                }}
                className="pixel-btn-wood py-1.5 text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                IMPORT
              </button>
            </div>

            {pendingOverwrite?.slotIndex === slot.slotIndex && (
              <div className="border border-amber-400/70 bg-[#2A2110] p-2.5 space-y-2">
                <p className="text-[11px] font-bold text-amber-200">
                  Replace occupied Slot 0{slot.slotIndex}?
                </p>
                <p className="text-[10px] text-slate-300">
                  The current {pendingOverwrite.action === 'save' ? 'save' : 'import'} will overwrite
                  this career and cannot be undone.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingOverwrite(null);
                      updateSlotStatus(slot.slotIndex, 'success', 'Overwrite cancelled. Slot unchanged.');
                    }}
                    className="pixel-btn-wood py-1 text-[10px] font-bold uppercase cursor-pointer"
                  >
                    Keep Slot
                  </button>
                  <button
                    type="button"
                    onClick={acceptOverwrite}
                    className="pixel-btn-crimson py-1 text-[10px] font-bold uppercase cursor-pointer"
                  >
                    Overwrite
                  </button>
                </div>
              </div>
            )}

            {slotStatuses[slot.slotIndex] && (
              <p
                role="status"
                className={`text-[10px] font-bold border-l-2 px-2 py-1.5 ${
                  slotStatuses[slot.slotIndex].tone === 'success'
                    ? 'border-emerald-400 bg-emerald-950/40 text-emerald-200'
                    : slotStatuses[slot.slotIndex].tone === 'error'
                      ? 'border-red-400 bg-red-950/50 text-red-200'
                      : 'border-cyan-400 bg-cyan-950/50 text-cyan-200'
                }`}
              >
                {slotStatuses[slot.slotIndex].message}
              </p>
            )}

            {slot.occupied && (
              <button
                type="button"
                onClick={() => {
                  if (confirmDeleteSlot === slot.slotIndex) {
                    runAction(
                      slot.slotIndex,
                      'delete',
                      null,
                      `Slot ${slot.slotIndex} cleared.`
                    );
                    setConfirmDeleteSlot(null);
                  } else {
                    setConfirmDeleteSlot(slot.slotIndex);
                  }
                }}
                className="w-full py-1 text-[10px] text-red-400 hover:text-red-300 flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                {confirmDeleteSlot === slot.slotIndex ? 'Click Again to Clear' : 'Clear Slot'}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

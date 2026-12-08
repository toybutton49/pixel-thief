import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HeistHud } from './components/HeistHud.jsx';
import { MissionAnalysisModal, PauseModal } from './components/HeistModals.jsx';
import { SafehouseHub } from './components/SafehouseHub.jsx';
import { SettingsModal } from './components/SettingsModal.jsx';
import { TimingOverlay } from './components/TimingOverlay.jsx';
import { TitleScreen } from './components/TitleScreen.jsx';
import { WelcomeModal } from './components/WelcomeModal.jsx';
import { HeistSimulationEngine } from './game/engine/simulation.js';
import {
  deleteMissionCheckpoint,
  loadMissionCheckpoint,
  saveMissionCheckpoint,
} from './game/data/saveManager.js';
import { useGameProgression } from './game/state/useGameProgression.js';

export default function App() {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);

  const [screen, setScreen] = useState('title');
  const [hud, setHud] = useState(null);
  const [summary, setSummary] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [activeEmail, setActiveEmail] = useState(null);
  const [missionCheckpoint, setMissionCheckpoint] = useState(loadMissionCheckpoint);

  const game = useGameProgression();
  const applyMissionSummaryRef = useRef(game.applyMissionSummary);
  applyMissionSummaryRef.current = game.applyMissionSummary;
  const settingsRef = useRef(game.settings);
  settingsRef.current = game.settings;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const engine = new HeistSimulationEngine(canvas, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onMissionComplete: (missionSummary) => {
        deleteMissionCheckpoint();
        setMissionCheckpoint(null);
        applyMissionSummaryRef.current(missionSummary);
        setSummary(missionSummary);
      },
      onMissionCheckpoint: (checkpoint) => {
        setMissionCheckpoint(
          saveMissionCheckpoint({
            ...checkpoint,
            settings: { ...settingsRef.current },
          })
        );
      },
    });
    engineRef.current = engine;
    if (import.meta.env.DEV) window.__ptEngine = engine;
    if (missionCheckpoint) {
      let restored = false;
      try {
        if (missionCheckpoint.settings) game.updateSettings(missionCheckpoint.settings);
        restored = engine.restoreMissionCheckpoint(missionCheckpoint, game.progression);
        if (restored) {
          setActiveEmail(missionCheckpoint.email);
          setScreen('heist');
          if (!game.progression.seenWelcome) game.dismissWelcome();
        }
      } catch {
        // Invalid or legacy checkpoints are discarded without blocking a fresh career.
      }
      if (!restored) {
        deleteMissionCheckpoint();
        setMissionCheckpoint(null);
      }
    }

    const handleResize = () => {
      engine.resize(window.innerWidth, window.innerHeight);
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (import.meta.env.DEV && window.__ptEngine === engine) delete window.__ptEngine;
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setSettings(game.settings);
    }
  }, [game.settings]);

  useEffect(() => {
    const updateSuspension = () => {
      if (engineRef.current) {
        engineRef.current.setUiInputOnly(settingsOpen);
        engineRef.current.setBackgroundSuspended(
          screen === 'safehouse' || settingsOpen || document.hidden
        );
      }
    };
    updateSuspension();
    document.addEventListener('visibilitychange', updateSuspension);
    return () => document.removeEventListener('visibilitychange', updateSuspension);
  }, [screen, settingsOpen]);

  useEffect(() => {
    let state = screen;
    if (screen === 'heist') {
      if (summary) state = 'gameover';
      else if (hud && hud.mode === 'paused') state = 'paused';
      else state = 'playing';
    }
    document.body.dataset.state = state;
  }, [screen, summary, hud]);

  const launchHeist = useCallback(
    (email) => {
      if (!email || !engineRef.current) return;
      setActiveEmail(email);
      setSummary(null);
      deleteMissionCheckpoint();
      setMissionCheckpoint(null);
      setScreen('heist');
      const intel = game.progression.purchasedIntel[email.id] || {};
      engineRef.current.startMission({
        email,
        progression: game.progression,
        purchasedIntel: intel,
      });
    },
    [game.progression]
  );

  const handleCloseInstructions = useCallback(() => {
    setInstructionsOpen(false);
    if (!game.progression.seenWelcome) {
      game.dismissWelcome();
    }
  }, [game]);

  const handleCloseAndLoadIn = useCallback(() => {
    setInstructionsOpen(false);
    if (!game.progression.seenWelcome) {
      game.dismissWelcome();
    }
    setScreen('safehouse');
  }, [game]);

  const returnToSafehouse = useCallback(() => {
    setSummary(null);
    setScreen('safehouse');
    if (engineRef.current) {
      engineRef.current.enterTitleShowcase();
    }
  }, []);

  const resumeHeist = useCallback(() => {
    if (!missionCheckpoint || !engineRef.current) return;
    let restored = false;
    try {
      if (missionCheckpoint.settings) game.updateSettings(missionCheckpoint.settings);
      restored = engineRef.current.restoreMissionCheckpoint(
        missionCheckpoint,
        game.progression
      );
    } catch {
      restored = false;
    }
    if (!restored) {
      deleteMissionCheckpoint();
      setMissionCheckpoint(null);
      return;
    }
    setActiveEmail(missionCheckpoint.email);
    setSummary(null);
    setScreen('heist');
  }, [missionCheckpoint, game]);

  const saveAndReturnToSafehouse = useCallback(() => {
    const checkpoint = engineRef.current?.requestMissionCheckpoint('manual');
    if (!checkpoint) return;
    setMissionCheckpoint(
      saveMissionCheckpoint({
        ...checkpoint,
        settings: { ...settingsRef.current },
      })
    );
    setSummary(null);
    setScreen('safehouse');
    engineRef.current.enterTitleShowcase();
  }, []);

  const returnToTitle = useCallback(() => {
    setSummary(null);
    setScreen('title');
    if (engineRef.current) {
      engineRef.current.enterTitleShowcase();
    }
  }, []);

  const showWelcome = !game.progression.seenWelcome || instructionsOpen;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0E1422] select-none">
      <canvas ref={canvasRef} className="block w-full h-full" />

      {showWelcome && (
        <WelcomeModal
          onClose={handleCloseInstructions}
          onLoadIn={handleCloseAndLoadIn}
        />
      )}

      {screen === 'title' && (
        <TitleScreen
          onLoadIn={() => setScreen('safehouse')}
          onOpenInstructions={() => setInstructionsOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen === 'safehouse' && (
        <SafehouseHub
          progression={game.progression}
          saveSlots={game.saveSlots}
          activeSaveSlot={game.activeSaveSlot}
          toast={game.toast}
          onClearToast={game.clearToast}
          onSelectEmail={game.selectEmail}
          onScoutContract={game.scoutNewContract}
          onUnlockSkill={game.unlockSkill}
          onUnlockGadget={game.unlockGadget}
          onRefillGadget={game.refillGadget}
          onBuyPistol={game.buyPistol}
          onBuySuppressor={game.buySuppressor}
          onToggleSuppressor={game.toggleSuppressor}
          onBuyAmmoPack={game.buyAmmoPack}
          onBuyIntel={game.buyIntel}
          onToggleLoadoutItem={game.toggleLoadoutItem}
          onSaveSlot={game.handleSaveSlot}
          onLoadSlot={(slotNumber) => {
            const result = game.handleLoadSlot(slotNumber);
            if (result?.ok) {
              deleteMissionCheckpoint();
              setMissionCheckpoint(null);
            }
            return result;
          }}
          onDeleteSlot={game.handleDeleteSlot}
          onExportSlot={game.handleExportSlot}
          onImportSlot={game.handleImportSlot}
          onResetCampaign={() => {
            deleteMissionCheckpoint();
            setMissionCheckpoint(null);
            return game.resetCampaign();
          }}
          onLaunchHeist={launchHeist}
          onOpenSettings={() => setSettingsOpen(true)}
          onReturnTitle={returnToTitle}
          missionCheckpoint={missionCheckpoint}
          onResumeHeist={resumeHeist}
        />
      )}

      {screen === 'heist' && hud && (
        <>
          <HeistHud
            hud={hud}
            onSelectSlot={(idx) => engineRef.current && engineRef.current.selectLoadoutSlot(idx)}
            onToggleHolster={() => engineRef.current && engineRef.current.toggleHolster()}
            onReload={() => engineRef.current && engineRef.current.triggerManualReload()}
            onSlowTime={() => engineRef.current && engineRef.current.triggerSlowTime()}
            onToggleMute={() => engineRef.current && engineRef.current.toggleMute()}
            onToggleDebug={() => engineRef.current && engineRef.current.toggleDebug()}
            onToggleOverviewMap={() => engineRef.current && engineRef.current.toggleOverviewMap()}
            onOpenSettings={() => setSettingsOpen(true)}
            onPause={() => engineRef.current && engineRef.current.setPaused(true)}
            onSkipIntro={() => engineRef.current && engineRef.current.skipIntro()}
            onTriggerExfil={() => engineRef.current && engineRef.current.startOutroExfil()}
          />

          {hud.activeTiming && (
            <TimingOverlay
              challenge={hud.activeTiming}
              interactKey={hud.controlKeys?.interact || 'E'}
              onHit={() => engineRef.current && engineRef.current.triggerTimingHit()}
              onCancel={() => engineRef.current && engineRef.current.cancelTiming()}
            />
          )}

          {hud.mode === 'paused' && (
            <PauseModal
              onResume={() => engineRef.current && engineRef.current.setPaused(false)}
              onRestart={() => activeEmail && launchHeist(activeEmail)}
              onOpenSettings={() => setSettingsOpen(true)}
              onReturnSafehouse={returnToSafehouse}
              onSaveAndReturn={saveAndReturnToSafehouse}
            />
          )}

          {summary && (
            <MissionAnalysisModal
              summary={summary}
              onReturnSafehouse={returnToSafehouse}
              onReplay={() => activeEmail && launchHeist(activeEmail)}
            />
          )}
        </>
      )}

      {settingsOpen && (
        <SettingsModal
          settings={game.settings}
          onChange={game.updateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

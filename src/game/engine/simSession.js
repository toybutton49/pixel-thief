import { createMissionSnapshot } from './checkpointSystem.js';

export function requestEngineCheckpoint(engine, kind = 'auto') {
  const checkpoint = createMissionSnapshot(engine, kind);
  if (!checkpoint) return null;
  const saved = engine.callbacks?.onMissionCheckpoint?.(checkpoint) || checkpoint;
  engine.lastCheckpointAt = saved.savedAt;
  engine.lastCheckpointKind = saved.saveKind || kind;
  engine.lastCheckpointPersistent = saved.persisted;
  engine.lastCheckpointMessage = saved.persistenceMessage || '';
  return saved;
}

export function setEnginePaused(engine, paused) {
  if (engine.mode !== 'playing' && engine.mode !== 'paused') return;
  engine.input.clearHeldInput();
  engine.mode = paused ? 'paused' : 'playing';
  engine.pushHud();
}

export function handleEngineFocusLoss(engine) {
  const shouldPause =
    engine.settings.autoPauseOnFocusLoss &&
    (engine.mode === 'playing' || engine.activeTiming);
  if (shouldPause) {
    engine.setPaused(true);
  } else {
    engine.input.clearHeldInput();
  }
}

export function toggleEngineOverview(engine) {
  if (engine.mode !== 'playing') return;
  engine.input.clearHeldInput();
  engine.overviewMapOpen = !engine.overviewMapOpen;
  engine.pushHud();
}

export function suspendEngineBackground(engine, suspended) {
  engine.backgroundSuspended = Boolean(suspended);
  if (!engine.backgroundSuspended) engine.lastFrameTs = 0;
}

export function setEngineUiInputOnly(engine, enabled) {
  engine.uiInputOnly = Boolean(enabled);
  if (engine.uiInputOnly) engine.input.clearHeldInput();
}

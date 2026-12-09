import { GAME_CONFIG } from '../data/gameConfig.js';
import {
  buildMultiFloorAttempt,
  MissionGenerationError,
} from './missionBuilder.js';
import { validateMissionMap } from './mapValidator.js';

/**
 * Validates a multi-floor procedural mission attempt before exposing it to gameplay.
 */
export function generateMissionMap(email, intel = {}) {
  let lastMap = null;
  let lastError = null;
  for (
    let attempt = 0;
    attempt < GAME_CONFIG.map.maxGenerationAttempts;
    attempt++
  ) {
    let candidate;
    try {
      candidate = buildMultiFloorAttempt(email, intel, attempt);
    } catch (error) {
      if (!(error instanceof MissionGenerationError)) throw error;
      lastError = error;
      continue;
    }
    const result = validateMissionMap(candidate);
    if (result.valid) return candidate;
    lastMap = candidate;
  }
  if (lastError && !lastMap) throw lastError;
  if (!lastMap) {
    throw new MissionGenerationError('No mission layout was generated.');
  }
  throw new MissionGenerationError(
    `No valid mission layout was generated: ${validateMissionMap(lastMap).violations.join(' | ')}`
  );
}

import { GAME_CONFIG } from '../data/gameConfig.js';

/**
 * Single source of truth for precision pin-timing mechanics
 * (locks, safes, vault terminals, fuse boxes, CCTV terminals, and alarm control boxes).
 */
export function createTimingChallenge(
  interactableId,
  title,
  kind,
  difficulty,
  mods,
  hasLockpick,
  hasSecurityCodesIntel,
  profileTimingBonus = 0,
  requestedPins = 1
) {
  const cfg = GAME_CONFIG.timing;
  const totalPins = Math.max(1, Math.floor(requestedPins || 1));
  const baseWidth = Math.max(cfg.minBaseWidth, cfg.baseWidth - difficulty * cfg.widthPerDifficulty);
  const lockpickBoost =
    hasLockpick && (kind === 'safe' || kind === 'locked_door' || kind === 'painting_safe')
      ? cfg.lockpickBoost
      : 0;
  const width = Math.max(
    cfg.minFinalWidth,
    Math.min(cfg.maxFinalWidth, baseWidth * (1 + mods.timingZoneBonus + profileTimingBonus) + lockpickBoost)
  );
  const center = 0.52;
  const speedBase = cfg.baseSpeed + difficulty * cfg.speedPerDifficulty;
  const speed = hasSecurityCodesIntel ? speedBase * cfg.securityCodesSpeedMult : speedBase;

  return {
    interactableId,
    title,
    kind,
    totalPins,
    currentPin: 1,
    cursorPos: 0.08,
    cursorDir: 1,
    speed,
    sweetStart: Math.max(0.12, center - width / 2),
    sweetEnd: Math.min(0.88, center + width / 2),
    strikes: 0,
    maxStrikes: cfg.maxStrikes,
    feedbackText: 'Stop the marker inside the highlighted zone.',
    feedbackTone: 'neutral',
    feedbackTimer: 0,
  };
}

export function stepTimingAttempt(challenge, seedOffset = 0.37) {
  const hit =
    challenge.cursorPos >= challenge.sweetStart && challenge.cursorPos <= challenge.sweetEnd;

  if (hit) {
    if (challenge.currentPin < challenge.totalPins) {
      const direction = challenge.currentPin % 2 === 0 ? 1 : -1;
      const cursorPos = direction === 1 ? 0.08 + seedOffset * 0.08 : 0.88;
      return {
        next: {
          ...challenge,
          currentPin: challenge.currentPin + 1,
          cursorPos,
          cursorDir: direction,
          feedbackText: `Pin ${challenge.currentPin} set. Keep going.`,
          feedbackTone: 'good',
          feedbackTimer: 0.5,
        },
        result: 'pin_cleared',
      };
    }
    return {
      next: {
        ...challenge,
        feedbackText: 'Mechanism opened cleanly.',
        feedbackTone: 'good',
        feedbackTimer: 0.5,
      },
      result: 'completed',
    };
  }

  return {
    next: {
      ...challenge,
      cursorPos: challenge.cursorPos > 0.5 ? 0.12 : 0.88,
      cursorDir: challenge.cursorPos > 0.5 ? 1 : -1,
      feedbackText: 'Missed. Watch the marker and try again.',
      feedbackTone: 'bad',
      feedbackTimer: 0.55,
    },
    result: 'miss',
  };
}

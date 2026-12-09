import { GAME_CONFIG } from '../data/gameConfig.js';

export function updateVfxLists(engine, dt) {
  for (let i = engine.ripples.length - 1; i >= 0; i--) {
    const ripple = engine.ripples[i];
    ripple.radius += Math.max(95, ripple.maxRadius * 1.8) * dt;
    ripple.alpha = Math.max(
      0,
      1 - ripple.radius / Math.max(24, ripple.maxRadius)
    );
    if (ripple.radius >= ripple.maxRadius) engine.ripples.splice(i, 1);
  }

  for (let i = engine.particles.length - 1; i >= 0; i--) {
    const particle = engine.particles[i];
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.ttl -= dt;
    if (particle.ttl <= 0) engine.particles.splice(i, 1);
  }

  for (let i = engine.floatTexts.length - 1; i >= 0; i--) {
    const text = engine.floatTexts[i];
    text.y -= 18 * dt;
    text.ttl -= dt;
    if (text.ttl <= 0) engine.floatTexts.splice(i, 1);
  }
  if (engine.floatTexts.length > GAME_CONFIG.performance.maxFloatTexts) {
    engine.floatTexts.splice(
      0,
      engine.floatTexts.length - GAME_CONFIG.performance.maxFloatTexts
    );
  }
}

export function clampCameraToMap(engine, tileSize) {
  const floor = engine.getCurrentFloor();
  if (!floor?.width || !floor?.height) return;
  const worldWidth = floor.width * tileSize;
  const worldHeight = floor.height * tileSize;
  const halfViewWidth = engine.viewWidth / (2 * engine.zoom);
  const halfViewHeight = engine.viewHeight / (2 * engine.zoom);
  engine.camX =
    worldWidth <= halfViewWidth * 2
      ? worldWidth / 2
      : Math.max(
          halfViewWidth,
          Math.min(worldWidth - halfViewWidth, engine.camX)
        );
  engine.camY =
    worldHeight <= halfViewHeight * 2
      ? worldHeight / 2
      : Math.max(
          halfViewHeight,
          Math.min(worldHeight - halfViewHeight, engine.camY)
        );
}

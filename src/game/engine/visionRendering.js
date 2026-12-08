import { GAME_CONFIG } from '../data/gameConfig.js';
import { castVisionRay } from '../mechanics/rules.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function getNpcVisionPalette(hasBeenSpotted, notoriety) {
  if (!hasBeenSpotted) {
    return {
      inner: 'rgba(250, 204, 21, 0.24)',
      outer: 'rgba(250, 204, 21, 0.04)',
      edge: 'rgba(253, 224, 71, 0.82)',
    };
  }

  const intensity = clamp(notoriety / 100, 0, 1);
  const red = Math.round(252 - 125 * intensity);
  const green = Math.round(113 - 84 * intensity);
  const blue = Math.round(113 - 84 * intensity);
  const alpha = 0.3 + intensity * 0.2;
  return {
    inner: `rgba(${red}, ${green}, ${blue}, ${alpha})`,
    outer: `rgba(${red}, ${green}, ${blue}, ${Math.max(0.04, alpha * 0.14)})`,
    edge: `rgba(${red}, ${green}, ${blue}, ${Math.min(0.94, 0.66 + intensity * 0.24)})`,
  };
}

export function buildClippedConePoints(
  tiles,
  origin,
  facing,
  halfAngle,
  range
) {
  const points = [];
  const rays = GAME_CONFIG.stealth.visionRayCount;
  const start = facing - halfAngle;
  const span = halfAngle * 2;
  for (let index = 0; index <= rays; index++) {
    const angle = start + (span * index) / rays;
    points.push(castVisionRay(tiles, origin, angle, range));
  }
  return points;
}

export function drawClippedVisionCone(
  ctx,
  origin,
  range,
  points,
  palette
) {
  const gradient = ctx.createRadialGradient(
    origin.x,
    origin.y,
    5,
    origin.x,
    origin.y,
    Math.max(12, range)
  );
  gradient.addColorStop(0, palette.inner);
  gradient.addColorStop(1, palette.outer);
  ctx.fillStyle = gradient;
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(origin.x, origin.y);
  for (const point of points) ctx.lineTo(point.x, point.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

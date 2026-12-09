import { GAME_CONFIG } from '../data/gameConfig.js';
import { TILE_SIZE } from '../data/gameData.js';
import { isPointInVisionCone } from '../mechanics/rules.js';
import { soundEngine } from './audio.js';
import { alertNearestOfficer } from './npcRoam.js';

/**
 * Environmental security subsystem:
 * Laser grids, sweeping CCTV cameras, motion sensors, pressure plates, tripwires,
 * and timed floor power blackouts.
 */

export function updateHazardsSystem(hooks, dt) {
  const floor = hooks.getCurrentFloor();
  const player = hooks.getPlayer();
  const mode = hooks.getMode();
  const elapsed = hooks.getElapsedTime();
  const mods = hooks.getSkillMods();

  if (floor.blackoutTimer > 0) {
    floor.blackoutTimer = Math.max(0, floor.blackoutTimer - dt);
    if (floor.blackoutTimer === 0 && mode === 'playing') {
      hooks.setBanner(`${floor.code} backup generators kicked in: power restored.`, 2.6);
    }
  }

  const inBlackout = floor.blackoutTimer > 0;
  const px = player.x;
  const py = player.y;

  for (const hz of floor.hazards) {
    if (hz.triggerCooldown > 0) {
      hz.triggerCooldown = Math.max(0, hz.triggerCooldown - dt);
    }

    if (hz.disabledTimer > 0) {
      hz.disabledTimer -= dt;
      hz.active = false;
      if (hz.disabledTimer <= 0) {
        hz.active = true;
      }
      continue;
    }

    const cx = hz.tx * TILE_SIZE + 16;
    const cy = hz.ty * TILE_SIZE + 16;

    if (hz.kind === 'laser') {
      if (inBlackout) {
        hz.active = false;
        continue;
      }
      const phase = ((elapsed + (hz.phase || 0)) % 3.2) / 3.2;
      hz.active = phase < 0.62;

      if (hz.active && mode === 'playing' && !player.isHiddenInCabinet && hz.triggerCooldown <= 0) {
        const half = (hz.beamLengthPx || 54) / 2;
        const hit =
          hz.orient === 'v'
            ? Math.abs(px - cx) < 10 && Math.abs(py - cy) <= half
            : Math.abs(py - cy) < 10 && Math.abs(px - cx) <= half;
        if (hit) {
          hz.triggerCooldown = GAME_CONFIG.security.laserCooldownSec;
          soundEngine.playAlarm();
          hooks.damagePlayer(GAME_CONFIG.security.laserDamage, 'Laser Grid');
          if (!floor.alarmsDisabled) {
            hooks.triggerAlarm('Laser beam tripped!', px, py);
            hooks.addNotoriety(GAME_CONFIG.security.notorietyLaserDelta, 'Crossed active laser grid');
          } else {
            hooks.addFloatText(px, py - 24, 'ALARM CUT: SILENT!', '#38BDF8');
          }
        }
      }
    } else if (hz.kind === 'camera') {
      if (inBlackout) {
        hz.active = false;
        hz.spotProgress = 0;
        continue;
      }
      hz.active = true;
      hz.angle = (hz.baseAngle || 0) + Math.sin(elapsed * 0.95 + (hz.phase || 0)) * (hz.sweepArc || 0.56);
      const originX = hz.lensX !== undefined ? hz.lensX : cx;
      const originY = hz.lensY !== undefined ? hz.lensY : cy;

      if (mode === 'playing' && !player.inSmoke && !player.isHiddenInCabinet && hz.triggerCooldown <= 0) {
        const camRange = Math.round((hz.range || GAME_CONFIG.security.cameraBaseRangePx) * mods.enemyNoticeDistMult);
        const spotted = isPointInVisionCone(
          { x: originX, y: originY },
          hz.angle,
          camRange,
          GAME_CONFIG.security.cameraHalfAngleRad,
          { x: px, y: py },
          floor.tiles
        );
        if (spotted) {
          hz.spotProgress = Math.min(1, (hz.spotProgress || 0) + dt * 1.75);
          if (hz.spotProgress >= 1 && !hz.playerLatched) {
            hz.spotProgress = 0;
            hz.playerLatched = true;
            hz.triggerCooldown = GAME_CONFIG.security.cameraCooldownSec;
            const alertedOfficer = alertNearestOfficer(
              floor.enemies || [],
              px,
              py,
              { x: originX, y: originY }
            );
            if (!floor.alarmsDisabled) {
              soundEngine.playAlarm();
              hooks.triggerAlarm('Spotted by security camera!', px, py);
              hooks.addNotoriety(GAME_CONFIG.security.notorietyAlarmDelta, 'Captured on CCTV');
              if (alertedOfficer) {
                hooks.addFloatText(
                  alertedOfficer.x,
                  alertedOfficer.y - 26,
                  'CAMERA LEAD!',
                  '#F59E0B'
                );
                hooks.setBanner(
                  `${alertedOfficer.name} is responding to your camera position.`,
                  2.8
                );
              }
            } else {
              hooks.addFloatText(originX, originY - 12, 'CAM LINK SEVERED', '#38BDF8');
            }
          }
        } else {
          hz.spotProgress = Math.max(0, (hz.spotProgress || 0) - dt * 1.4);
          if (hz.spotProgress <= 0.05) hz.playerLatched = false;
        }
      } else {
        hz.spotProgress = Math.max(0, (hz.spotProgress || 0) - dt * 2.0);
      }
    } else if (hz.kind === 'motion_sensor') {
      if (inBlackout) {
        hz.active = false;
        continue;
      }
      hz.active = true;
      if (mode === 'playing' && !player.isHiddenInCabinet && hz.triggerCooldown <= 0) {
        const radius =
          mods.plateGraceBonus > 0
            ? GAME_CONFIG.security.motionSensorRadiusSpoofed
            : hz.radiusPx || GAME_CONFIG.security.motionSensorRadiusDefault;
        const dist = Math.hypot(px - cx, py - cy);
        const movingFast = !player.isCrouching && Math.hypot(player.vx, player.vy) > 6;
        if (dist <= radius && movingFast) {
          hz.triggerCooldown = GAME_CONFIG.security.motionSensorCooldownSec;
          soundEngine.playAlarm();
          hooks.emitNoise(cx, cy, 'motion_sensor', '#F87171');
          if (!floor.alarmsDisabled) {
            hooks.triggerAlarm('Motion sensor tripped! Crouch [C] to bypass.', cx, cy);
            hooks.addNotoriety(GAME_CONFIG.security.notorietyMotionDelta, 'Tripped interior motion sensor');
          } else {
            hooks.addFloatText(cx, cy - 16, 'SENSOR SILENCED', '#38BDF8');
          }
        }
      }
    } else if (hz.kind === 'pressure_plate' || hz.kind === 'tripwire') {
      if (mode === 'playing' && hz.active && hz.triggerCooldown <= 0 && !player.isHiddenInCabinet) {
        if (Math.hypot(px - cx, py - cy) < GAME_CONFIG.security.plateTriggerRadiusPx) {
          if (hz.kind === 'pressure_plate' && mods.plateGraceBonus > 0 && player.isCrouching) {
            continue;
          }
          hz.triggerCooldown = 999;
          hz.active = false;
          soundEngine.playAlarm();
          if (!floor.alarmsDisabled) {
            hooks.triggerAlarm(
              hz.kind === 'pressure_plate' ? 'Pressure plate triggered!' : 'Tripwire snapped!',
              cx,
              cy
            );
            hooks.addNotoriety(
              GAME_CONFIG.security.notorietyPlateDelta,
              `Triggered ${hz.kind.split('_').join(' ')}`
            );
          } else {
            hooks.addFloatText(cx, cy - 14, 'ALARM SABOTAGED!', '#38BDF8');
          }
        }
      }
    }
  }
}

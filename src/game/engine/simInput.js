/**
 * Keyboard, mouse, and gamepad input manager for Pixel Thief.
 * Defaults: WASD/Arrows move, [C] crouch, [Shift] run, [E] interact, [F] attack,
 * [Q] gadget, [R] reload, [H] holster, [T] slow time, and [G] whistle.
 */

import { PRIMARY_ACTION_KEY } from '../data/controlDefaults.js';

export function createInputController(engine) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, inside: false };
  let prevGamepadButtons = [];
  let gamepadUiRafId = null;

  const clearHeldInput = () => {
    keys.clear();
    prevGamepadButtons = [];
    mouse.inside = false;
  };

  const handleKeyDown = (e) => {
    if (engine.uiInputOnly || engine.backgroundSuspended) return;
    const code = e.code;
    const bindings = engine.settings.keyBindings || {};
    const isAction = (action, fallback) =>
      code ===
      (action === 'interact'
        ? PRIMARY_ACTION_KEY
        : bindings[action] || fallback);
    const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space' ||
      code === 'Tab'
    ) {
      e.preventDefault();
    }

    if (e.repeat) return;
    keys.add(code);
    engine.setInputScheme('keyboard');

    if (isAction('mute', 'KeyM')) {
      engine.toggleMute();
      return;
    }
    if (isAction('debug', 'Tab')) {
      engine.toggleDebug();
      return;
    }
    if (isAction('map', 'KeyN') && !engine.activeTiming) {
      engine.toggleOverviewMap();
      return;
    }
    if (isAction('pause', 'Escape')) {
      if (engine.overviewMapOpen) {
        engine.toggleOverviewMap();
      } else if (engine.mode === 'intro') {
        engine.skipIntro();
      } else if (engine.activeTiming) {
        engine.cancelTiming();
      } else if (engine.mode === 'playing' || engine.mode === 'paused') {
        engine.setPaused(engine.mode !== 'paused');
      }
      return;
    }

    if (engine.overviewMapOpen) return;

    if (engine.mode === 'intro') {
      if (isAction('interact', 'KeyE')) {
        engine.skipIntro();
      }
      return;
    }

    if (engine.mode !== 'playing') return;

    if (engine.activeTiming) {
      if (isAction('interact', 'KeyE')) {
        engine.triggerTimingHit();
      }
      return;
    }

    if (isAction('crouch', 'KeyC')) {
      engine.toggleCrouch();
    } else if (isAction('interact', 'KeyE')) {
      engine.handlePrimaryInteract();
    } else if (isAction('attack', 'KeyF')) {
      engine.handlePrimaryAttack();
    } else if (isAction('gadget', 'KeyQ')) {
      engine.useSelectedGadget();
    } else if (isAction('reload', 'KeyR')) {
      engine.triggerManualReload();
    } else if (isAction('holster', 'KeyH')) {
      engine.toggleHolster();
    } else if (isAction('slowTime', 'KeyT')) {
      engine.triggerSlowTime();
    } else if (isAction('whistle', 'KeyG')) {
      engine.triggerWhistle();
    } else if (isAction('slot1', 'Digit1')) {
      engine.selectLoadoutSlot(0);
    } else if (isAction('slot2', 'Digit2')) {
      engine.selectLoadoutSlot(1);
    } else if (isAction('slot3', 'Digit3')) {
      engine.selectLoadoutSlot(2);
    } else if (isAction('slot4', 'Digit4')) {
      engine.selectLoadoutSlot(3);
    }
  };

  const handleKeyUp = (e) => {
    keys.delete(e.code);
  };

  const handleBlur = () => {
    clearHeldInput();
    engine.handleFocusLoss();
  };

  const handleMouseMove = (e) => {
    const rect = engine.canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.inside = true;
  };

  const handleMouseDown = (e) => {
    if (engine.overviewMapOpen || engine.uiInputOnly || engine.backgroundSuspended) return;
    if (engine.mode === 'intro') {
      engine.skipIntro();
      return;
    }
    if (engine.mode !== 'playing') return;
    engine.setInputScheme('keyboard');
    if (engine.activeTiming) {
      if (e.button === 0) engine.triggerTimingHit();
      return;
    }
    const mouseBindings = engine.settings.mouseBindings || {};
    if (e.button === (mouseBindings.attack ?? 0)) {
      engine.handlePrimaryAttack();
    } else if (e.button === (mouseBindings.gadget ?? 2)) {
      engine.useSelectedGadget();
    }
  };

  const handleContextMenu = (e) => {
    if (engine.mode === 'playing') e.preventDefault();
  };

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);
  engine.canvas.addEventListener('mousemove', handleMouseMove);
  engine.canvas.addEventListener('mousedown', handleMouseDown);
  engine.canvas.addEventListener('contextmenu', handleContextMenu);

  function pollMovementAndGamepad() {
    if (engine.uiInputOnly || engine.backgroundSuspended) {
      return { moveX: 0, moveY: 0, holdingRun: false, mouse };
    }

    let moveX = 0;
    let moveY = 0;
    const bindings = engine.settings.keyBindings || {};
    const bound = (action, fallback) => bindings[action] || fallback;
    let holdingRun = keys.has(bound('run', 'ShiftLeft'));

    if (keys.has(bound('moveUp', 'KeyW'))) moveY -= 1;
    if (keys.has(bound('moveDown', 'KeyS'))) moveY += 1;
    if (keys.has(bound('moveLeft', 'KeyA'))) moveX -= 1;
    if (keys.has(bound('moveRight', 'KeyD'))) moveX += 1;

    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      const pads = navigator.getGamepads();
      const pad = pads && pads[0];
      if (pad && pad.connected) {
        const ax = Math.abs(pad.axes[0] || 0) > 0.2 ? pad.axes[0] : 0;
        const ay = Math.abs(pad.axes[1] || 0) > 0.2 ? pad.axes[1] : 0;
        if (ax !== 0 || ay !== 0) {
          moveX = ax;
          moveY = ay;
          engine.setInputScheme('gamepad');
        }
        const pressed = (idx) => Boolean(pad.buttons[idx] && pad.buttons[idx].pressed);
        const justPressed = (idx) => pressed(idx) && !prevGamepadButtons[idx];
        const padBindings = engine.settings.gamepadBindings || {};
        const actionButton = (action, fallback) => padBindings[action] ?? fallback;

        if (pressed(actionButton('run', 10))) holdingRun = true;
        if (justPressed(actionButton('pause', 9))) {
          engine.setInputScheme('gamepad');
          if (engine.overviewMapOpen) engine.toggleOverviewMap();
          else if (engine.activeTiming) engine.cancelTiming();
          else if (engine.mode === 'playing' || engine.mode === 'paused') {
            engine.setPaused(engine.mode !== 'paused');
          }
        } else if (engine.overviewMapOpen) {
          if (justPressed(actionButton('map', 8))) engine.toggleOverviewMap();
          prevGamepadButtons = pad.buttons.map((b) => Boolean(b && b.pressed));
          return { moveX: 0, moveY: 0, holdingRun: false, mouse };
        } else if (engine.activeTiming) {
          if (justPressed(actionButton('interact', 0))) {
            engine.setInputScheme('gamepad');
            engine.triggerTimingHit();
          } else if (justPressed(actionButton('crouch', 1))) {
            engine.setInputScheme('gamepad');
            engine.cancelTiming();
          }
          prevGamepadButtons = pad.buttons.map((b) => Boolean(b && b.pressed));
          return { moveX: 0, moveY: 0, holdingRun: false, mouse };
        } else if (justPressed(actionButton('interact', 0))) {
          engine.setInputScheme('gamepad');
          engine.handlePrimaryInteract();
        }
        if (!engine.activeTiming && justPressed(actionButton('crouch', 1))) engine.toggleCrouch();
        if (!engine.activeTiming && justPressed(actionButton('attack', 2))) engine.handlePrimaryAttack();
        if (!engine.activeTiming && justPressed(actionButton('reload', 3))) engine.triggerManualReload();
        if (!engine.activeTiming && justPressed(actionButton('gadget', 5))) engine.useSelectedGadget();
        if (!engine.activeTiming && justPressed(actionButton('holster', 4))) engine.toggleHolster();
        if (!engine.activeTiming && justPressed(actionButton('slowTime', 7))) engine.triggerSlowTime();
        if (!engine.activeTiming && justPressed(actionButton('whistle', 11))) engine.triggerWhistle();
        if (!engine.activeTiming && justPressed(actionButton('map', 8))) engine.toggleOverviewMap();
        if (!engine.activeTiming && justPressed(actionButton('objectives', 12))) {
          window.dispatchEvent(new CustomEvent('pixel-thief:toggle-objectives'));
        }
        if (!engine.activeTiming && justPressed(actionButton('previousSlot', 14))) {
          engine.selectLoadoutSlot(
            (engine.selectedSlotIndex - 1 + engine.equippedLoadout.length) %
              engine.equippedLoadout.length
          );
        }
        if (!engine.activeTiming && justPressed(actionButton('nextSlot', 15))) {
          engine.selectLoadoutSlot(
            (engine.selectedSlotIndex + 1) % engine.equippedLoadout.length
          );
        }
        prevGamepadButtons = pad.buttons.map((b) => Boolean(b && b.pressed));
      }
    }

    return { moveX, moveY, holdingRun, mouse };
  }

  function pollGamepadUi() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    const pad = navigator.getGamepads()?.[0];
    if (!pad || !pad.connected) return;
    const bindings = engine.settings.gamepadBindings || {};
    const button = (action, fallback) => bindings[action] ?? fallback;
    const pressed = (idx) => Boolean(pad.buttons[idx] && pad.buttons[idx].pressed);
    const justPressed = (idx) => pressed(idx) && !prevGamepadButtons[idx];
    const dialogs = [...document.querySelectorAll('[role="dialog"]')];
    const overlay =
      dialogs[dialogs.length - 1] ||
      document.querySelector('[data-testid="heist-hud"]') ||
      document.body;
    const controls = [...overlay.querySelectorAll(
      'button:not([disabled]), select:not([disabled]), input:not([disabled])'
    )].filter((element) => element.offsetParent !== null);
    if (controls.length === 0) return;
    let activeIndex = controls.indexOf(document.activeElement);
    if (activeIndex < 0) {
      controls[0].focus();
      activeIndex = 0;
    }
    if (justPressed(button('previousSlot', 14)) || justPressed(12)) {
      activeIndex = (activeIndex - 1 + controls.length) % controls.length;
      controls[activeIndex].focus();
    }
    if (justPressed(button('nextSlot', 15)) || justPressed(13)) {
      activeIndex = (activeIndex + 1) % controls.length;
      controls[activeIndex].focus();
    }
    if (justPressed(button('interact', 0))) controls[activeIndex].click();
    if (justPressed(button('crouch', 1))) {
      const cancel = controls.find((element) =>
        ['close', 'cancel', 'keep', 'back'].some((word) =>
          `${element.getAttribute('aria-label') || ''} ${element.textContent || ''}`
            .toLowerCase()
            .includes(word)
        )
      );
      cancel?.click();
    }
    if (
      justPressed(button('interact', 0)) ||
      justPressed(button('crouch', 1)) ||
      justPressed(12) ||
      justPressed(13) ||
      justPressed(button('previousSlot', 14)) ||
      justPressed(button('nextSlot', 15))
    ) {
      engine.setInputScheme('gamepad');
    }
    prevGamepadButtons = pad.buttons.map((b) => Boolean(b && b.pressed));
  }

  function destroy() {
    if (gamepadUiRafId !== null) cancelAnimationFrame(gamepadUiRafId);
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('blur', handleBlur);
    engine.canvas.removeEventListener('mousemove', handleMouseMove);
    engine.canvas.removeEventListener('mousedown', handleMouseDown);
    engine.canvas.removeEventListener('contextmenu', handleContextMenu);
  }

  const tickGamepadUi = () => {
    if ((engine.mode !== 'playing' || engine.uiInputOnly) && !document.hidden) {
      pollGamepadUi();
    }
    gamepadUiRafId = requestAnimationFrame(tickGamepadUi);
  };
  gamepadUiRafId = requestAnimationFrame(tickGamepadUi);

  return {
    keys,
    mouse,
    clearHeldInput,
    pollMovementAndGamepad,
    pollGamepadUi,
    destroy,
  };
}

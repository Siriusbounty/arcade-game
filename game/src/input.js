// Keyboard + mouse input. Movement is WASD or arrows, aim follows the mouse, hold
// click or Space to fire; P pauses, M mutes, R restarts instantly from any screen.
import { WIDTH, HEIGHT } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_RESTART,
};

export function createInput(canvas) {
  const keys = new Set();
  let queued = 0;
  let mouseX = WIDTH / 2;
  let mouseY = HEIGHT / 2 - 160;
  let mouseDown = false;

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    mouseY = ((event.clientY - rect.top) / rect.height) * HEIGHT;
  }

  function onKeyDown(event) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (!event.repeat) {
      const action = KEY_ACTIONS[event.code];
      if (action !== undefined) queued |= action;
    }
    keys.add(event.code);
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onMouseMove(event) {
    toCanvas(event);
  }

  function onMouseDown(event) {
    toCanvas(event);
    mouseDown = true;
    queued |= ACTION_CONFIRM;
  }

  function onMouseUp() {
    mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  /** Unit movement vector from the held keys, or {x:0,y:0}. */
  function direction() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  /** Actions queued since the last call; each is delivered exactly once. */
  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  return {
    direction,
    takeActions,
    firing() {
      return mouseDown || keys.has('Space');
    },
    aim() {
      return { x: mouseX, y: mouseY };
    },
  };
}

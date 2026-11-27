// Keyboard and mouse input, read as a direction and a set of edge-triggered
// actions. Space / ArrowUp / W / click jumps (twice for a double jump),
// ArrowDown / S slides and hides in a haystack, P pauses, M mutes.

export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);

export function createInput(canvas) {
  let queued = 0;
  let slideHeld = false;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    if (JUMP_KEYS.has(event.code)) {
      press(ACTION_JUMP);
      event.preventDefault();
    } else if (SLIDE_KEYS.has(event.code)) {
      press(ACTION_SLIDE);
      slideHeld = true;
      event.preventDefault();
    } else if (event.code === 'Enter') {
      press(ACTION_CONFIRM);
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      press(ACTION_PAUSE);
    } else if (event.code === 'KeyM') {
      press(ACTION_MUTE);
    }
  }

  function onKeyUp(event) {
    if (SLIDE_KEYS.has(event.code)) slideHeld = false;
  }

  function onPointerDown(event) {
    // A click anywhere is a jump; the title and end screens treat it as confirm.
    press(ACTION_JUMP | ACTION_CONFIRM);
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  return { takeActions, isSlideHeld: () => slideHeld };
}

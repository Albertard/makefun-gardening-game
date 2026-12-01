// Kebun Senja — keyboard and mouse input, translated into game actions.
// The canvas is scaled to fit the window; this module maps client pixels back
// to the game's 1280x720 logical coordinates.

import { VIEW } from './config.js';

/** The mouse position in logical coordinates, plus which button is down. */
export function createPointer(canvas) {
  const pointer = { x: 0, y: 0, inside: false, down: false };
  const update = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
    pointer.y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
    pointer.inside = true;
  };
  canvas.addEventListener('mousemove', update);
  canvas.addEventListener('mouseleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    update(event);
    pointer.down = true;
  });
  window.addEventListener('mouseup', () => {
    pointer.down = false;
  });
  return pointer;
}

/** True when (x, y) lies inside the rectangle. */
export function inside(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

/**
 * Wire keyboard shortcuts. `actions` maps a key (lower-case) to a function.
 * Returns a function that detaches the listener.
 */
export function bindKeys(actions) {
  const onKey = (event) => {
    const key = event.key.toLowerCase();
    const action = actions[key];
    if (typeof action !== 'function') return;
    event.preventDefault();
    action();
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}

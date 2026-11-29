// Mouse and keyboard, both slow on purpose. Drag a ring to turn it by hand;
// the arrow keys turn the ring that glows, a little at a time; 1, 2 and 3 choose
// which ring glows. Enter begins, R starts a fresh night after the last breath.

import { CENTRE_X, CENTRE_Y, KEY_TURN_SPEED, RING_RADII } from './config.js';
import { angleDifference } from './puzzle.js';

function pointerAngle(event, rect, scale) {
  const x = (event.clientX - rect.left) / scale - CENTRE_X;
  const y = (event.clientY - rect.top) / scale - CENTRE_Y;
  return (Math.atan2(y, x) * 180) / Math.PI + 90;
}

function ringAtDistance(distance) {
  let best = -1;
  let bestGap = Infinity;
  for (let index = 0; index < RING_RADII.length; index += 1) {
    const gap = Math.abs(distance - RING_RADII[index]);
    if (gap < bestGap) {
      bestGap = gap;
      best = index;
    }
  }
  return bestGap <= 30 ? best : -1;
}

export function createInput(canvas, handlers) {
  const input = {
    selected: 0,
    held: 0,
    dragging: -1,
    lastAngle: 0,
    keys: new Set(),
  };

  function viewScale() {
    const rect = canvas.getBoundingClientRect();
    return { rect, scale: rect.width / 1280 };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const { rect, scale } = viewScale();
    const x = (event.clientX - rect.left) / scale - CENTRE_X;
    const y = (event.clientY - rect.top) / scale - CENTRE_Y;
    const distance = Math.hypot(x, y);
    const ring = ringAtDistance(distance);
    canvas.setPointerCapture(event.pointerId);
    if (ring >= 0) {
      input.dragging = ring;
      input.selected = ring;
      input.lastAngle = pointerAngle(event, rect, scale);
      handlers.onGrab(ring);
    } else {
      handlers.onTap();
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (input.dragging < 0) return;
    const { rect, scale } = viewScale();
    const angle = pointerAngle(event, rect, scale);
    const delta = angleDifference(input.lastAngle, angle);
    input.lastAngle = angle;
    handlers.onTurn(input.dragging, delta);
  });

  function endDrag() {
    if (input.dragging < 0) return;
    const ring = input.dragging;
    input.dragging = -1;
    handlers.onRelease(ring);
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat && event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') return;
    if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
      event.preventDefault();
      input.keys.add(event.code);
      input.held = event.code === 'ArrowLeft' ? -1 : 1;
      handlers.onKeyTurnStart();
      return;
    }
    if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3') {
      input.selected = Number(event.code.slice(-1)) - 1;
      handlers.onSelect(input.selected);
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      handlers.onConfirm();
      return;
    }
    if (event.code === 'KeyR') {
      handlers.onRestart();
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') return;
    input.keys.delete(event.code);
    if (input.keys.size === 0) {
      const wasHeld = input.held;
      input.held = 0;
      handlers.onKeyTurnEnd(wasHeld);
    } else {
      input.held = input.keys.has('ArrowLeft') ? -1 : 1;
    }
  });

  return input;
}

// While an arrow key is held, turn the glowing ring at the game's slow pace.
export function keyTurnDelta(input, deltaSeconds) {
  if (input.held === 0 || input.dragging >= 0) return 0;
  return input.held * KEY_TURN_SPEED * deltaSeconds;
}

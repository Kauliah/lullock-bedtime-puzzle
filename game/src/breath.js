// The closing breaths: slow in, slower out, three rounds, then rest. The circle
// grows while the player breathes in and shrinks while they breathe out, and the
// words say which is which. Nothing here can be failed or rushed.

import { BREATH_IN_SECONDS, BREATH_OUT_SECONDS, BREATH_ROUNDS } from './config.js';

export function createBreath() {
  return {
    phase: 'in',
    round: 1,
    elapsed: 0,
    done: false,
  };
}

// Advance the breath by deltaSeconds. Returns 'in', 'out', 'round' or 'done'
// when the phase changes, so the caller can soften the sound with it.
export function updateBreath(breath, deltaSeconds) {
  if (breath.done) return 'done';
  breath.elapsed += deltaSeconds;
  const length = breath.phase === 'in' ? BREATH_IN_SECONDS : BREATH_OUT_SECONDS;
  if (breath.elapsed < length) return breath.phase;
  breath.elapsed = 0;
  if (breath.phase === 'in') {
    breath.phase = 'out';
    return 'out';
  }
  if (breath.round >= BREATH_ROUNDS) {
    breath.done = true;
    return 'done';
  }
  breath.round += 1;
  breath.phase = 'in';
  return 'round';
}

// 0 at the start of a breath, 1 at its end, eased so the circle never jumps.
export function breathProgress(breath) {
  const length = breath.phase === 'in' ? BREATH_IN_SECONDS : BREATH_OUT_SECONDS;
  const raw = Math.min(1, Math.max(0, breath.elapsed / length));
  return raw * raw * (3 - 2 * raw);
}

export function breathCue(breath) {
  if (breath.done) return 'sleep well';
  return breath.phase === 'in' ? 'breathe in…' : 'breathe out…';
}

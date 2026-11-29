// The puzzle: three concentric rings, each carrying night shapes that belong in
// one place. A ring turns until its shapes sit on their faint guide marks; then
// it settles with a soft chime, the night dims a step, and the room quiets a step.
// There is no wrong move and no way to lose: a ring simply turns until it is home.

import { RING_NAMES, RING_RADII, SNAP_DEGREES } from './config.js';

// Where each ring's shapes sit, in degrees around the ring, measured from the top
// of the circle. Ring home is angle 0, so these are also the guide-mark positions.
const SHAPE_OFFSETS = {
  stars: [-78, -46, -16, 14, 44, 76],
  moon: [-42, 0, 42],
  fireflies: [-64, -32, 0, 32, 64],
};

// How far each ring starts from home, in degrees, so every ring needs a real turn.
const START_TURNS = [138, -96, 168];

function wrapDegrees(degrees) {
  let value = degrees % 360;
  if (value > 180) value -= 360;
  if (value < -180) value += 360;
  return value;
}

export function angleDifference(from, to) {
  return wrapDegrees(to - from);
}

export function createPuzzle(random) {
  const rings = RING_RADII.map((radius, index) => {
    const name = RING_NAMES[index];
    // A little seeded wobble keeps the starting turn from being identical every
    // night while the shapes themselves stay in their designed places.
    const wobble = (random.next() - 0.5) * 24;
    return {
      name,
      radius,
      target: 0,
      angle: wrapDegrees(START_TURNS[index] + wobble),
      shapes: SHAPE_OFFSETS[name].slice(),
      settled: false,
      settling: false,
      glow: 0,
    };
  });
  return { rings, settledAt: -1 };
}

export function rotateRing(puzzle, index, deltaDegrees) {
  const ring = puzzle.rings[index];
  if (ring.settled || ring.settling) return;
  ring.angle = wrapDegrees(ring.angle + deltaDegrees);
}

export function ringIsHome(puzzle, index) {
  const ring = puzzle.rings[index];
  return Math.abs(angleDifference(ring.angle, ring.target)) <= SNAP_DEGREES;
}

// Called when the player lets go of a ring (or lifts the arrow key): a ring close
// to home eases the rest of the way and settles; anything else stays where it is.
export function releaseRing(puzzle, index) {
  const ring = puzzle.rings[index];
  if (ring.settled || ring.settling) return false;
  if (!ringIsHome(puzzle, index)) return false;
  ring.settling = true;
  return true;
}

// Ease a settling ring home; returns the ring that just settled, or null.
export function updateSettling(puzzle, deltaSeconds) {
  for (const ring of puzzle.rings) {
    if (!ring.settling) continue;
    const step = 90 * deltaSeconds;
    const remaining = angleDifference(ring.angle, ring.target);
    if (Math.abs(remaining) <= step) {
      ring.angle = ring.target;
      ring.settling = false;
      ring.settled = true;
      ring.glow = 1;
      puzzle.settledAt = performance.now();
      return ring;
    }
    ring.angle = wrapDegrees(ring.angle + Math.sign(remaining) * step);
  }
  return null;
}

export function settledCount(puzzle) {
  return puzzle.rings.filter((ring) => ring.settled).length;
}

export function allSettled(puzzle) {
  return puzzle.rings.every((ring) => ring.settled);
}

// The settled rings' glow fades gently after the chime, so the night stays calm.
export function updateGlow(puzzle, deltaSeconds) {
  for (const ring of puzzle.rings) {
    if (ring.settled && ring.glow > 0.25) ring.glow = Math.max(0.25, ring.glow - deltaSeconds * 0.25);
  }
}

// Put a ring exactly where a screenshot or a test needs it, settled or not.
export function poseRing(puzzle, index, angleDegrees, settled) {
  const ring = puzzle.rings[index];
  ring.angle = wrapDegrees(angleDegrees);
  ring.settled = settled;
  ring.settling = false;
  ring.glow = settled ? 1 : 0;
}

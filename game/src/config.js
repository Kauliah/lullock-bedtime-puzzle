// Lullock's fixed numbers: the stage size, the three rings, the snap window that
// counts as aligned, and the slow pace of the closing breaths. Nothing here moves
// fast: the whole game is tuned to feel unhurried.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// The rings turn around this point; the outer ring's top stays clear of the title.
export const CENTRE_X = 640;
export const CENTRE_Y = 402;

// Outer to inner: stars, moon shards, fireflies. Each ring turns on its own.
export const RING_RADII = [280, 200, 120];
export const RING_NAMES = ['stars', 'moon', 'fireflies'];

// A ring counts as aligned when its turn is this close to home, in degrees.
export const SNAP_DEGREES = 7;

// How far a held arrow key turns the chosen ring, in degrees per second.
export const KEY_TURN_SPEED = 26;

// The night dims in three steps, one per settled ring, and the sound quiets with it.
export const DIM_PER_RING = 1 / 3;
export const DIM_OVERLAY_MAX = 0.52;

// The closing breaths: four slow seconds in, six slow seconds out, three rounds.
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_ROUNDS = 3;

// The breath circle drifts between these radii, in pixels.
export const BREATH_RADIUS_MIN = 92;
export const BREATH_RADIUS_MAX = 196;

// Palette: soft night blues and lavender, low contrast on purpose.
export const PALETTE = {
  skyTop: '#232c52',
  skyBottom: '#3a4470',
  skyTopDim: '#12162e',
  skyBottomDim: '#1d2342',
  star: '#f2ead2',
  moon: '#f7ecc8',
  firefly: '#ffe9a8',
  ring: '#aab4dd',
  ringSettled: '#e8e2f2',
  guide: '#8d97c4',
  hill: '#171d38',
  hillFar: '#20264a',
  text: '#ece8f6',
  textSoft: '#b9bcd6',
  house: '#12162c',
  windowGlow: '#ffd98a',
};

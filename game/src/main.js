// Boot and the one loop: the world advances in fixed 1/60 s steps, the renderer
// paints what is there, and the night moves through four screens — begin, play,
// breath, goodnight. The dim eases toward its target every frame, so the light
// and the sound only ever fade, never jump.
//
// ?seed=N fixes the night. ?shot=start|play|settled|breath (with &seed=N) poses
// that moment instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?selftest=1 plays a whole night through
// and writes the result into the page, for a headless check.

import { DIM_PER_RING, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createRandom } from './random.js';
import { allSettled, createPuzzle, releaseRing, rotateRing, settledCount, updateGlow, updateSettling } from './puzzle.js';
import { breathLullaby, chimeLullaby, createLullaby, quietLullaby, startLullaby } from './audio.js';
import { createBreath, updateBreath } from './breath.js';
import { createInput, keyTurnDelta } from './input.js';
import { SCREEN_BEGIN, SCREEN_BREATH, SCREEN_GOODNIGHT, SCREEN_PLAY, createRenderer, drawFrame } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const SETTLE_PAUSE_SECONDS = 1.6;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);

// The background stars are laid out once, from the seed, and never move.
const backgroundStars = [];
for (let i = 0; i < 90; i += 1) {
  backgroundStars.push({
    x: random.range(20, VIEW_WIDTH - 20),
    y: random.range(16, 560),
    size: random.range(0.8, 2.2),
    alpha: random.range(0.35, 0.9),
    speed: random.range(0.4, 1.2),
    phase: random.range(0, Math.PI * 2),
  });
}

const renderer = createRenderer(canvas, backgroundStars);
const lullaby = createLullaby();

const session = {
  screen: SCREEN_BEGIN,
  puzzle: createPuzzle(random),
  breath: createBreath(),
  dim: 0,
  dimTarget: 0,
  settlePause: 0,
  selected: 0,
};

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(canvas.clientWidth * ratio);
  canvas.height = Math.floor(canvas.clientHeight * ratio);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function announce(text) {
  status.textContent = text;
}

function beginNight() {
  if (session.screen !== SCREEN_BEGIN) return;
  startLullaby(lullaby);
  session.screen = SCREEN_PLAY;
  announce('The night begins. Turn the rings until the stars, the moon and the fireflies find their place.');
}

function freshNight() {
  const fresh = createPuzzle(createRandom(Math.floor(Math.random() * 4294967296)));
  session.puzzle = fresh;
  session.breath = createBreath();
  session.dim = 0;
  session.dimTarget = 0;
  session.settlePause = 0;
  session.screen = SCREEN_BEGIN;
  announce('A fresh night. Lullock, the bedtime puzzle that dims you to sleep.');
}

function onRingSettled(ring) {
  chimeLullaby(lullaby);
  const settled = settledCount(session.puzzle);
  session.dimTarget = settled * DIM_PER_RING;
  quietLullaby(lullaby, session.dimTarget);
  announce(`The ${ring.name} ring is at rest. ${settled} of 3 rings settled; the night grows dimmer and quieter.`);
  if (allSettled(session.puzzle)) session.settlePause = SETTLE_PAUSE_SECONDS;
}

function stepWorld(deltaSeconds) {
  if (session.screen === SCREEN_PLAY) {
    const keyDelta = keyTurnDelta(input, deltaSeconds);
    if (keyDelta !== 0) rotateRing(session.puzzle, input.selected, keyDelta);
    const settledRing = updateSettling(session.puzzle, deltaSeconds);
    if (settledRing) onRingSettled(settledRing);
    updateGlow(session.puzzle, deltaSeconds);
    if (allSettled(session.puzzle)) {
      session.settlePause -= deltaSeconds;
      if (session.settlePause <= 0) {
        session.screen = SCREEN_BREATH;
        breathLullaby(lullaby);
        announce('The night is settled. Breathe in… breathe out…');
      }
    }
  }
  if (session.screen === SCREEN_BREATH) {
    const change = updateBreath(session.breath, deltaSeconds);
    if (change === 'in' || change === 'round') breathLullaby(lullaby);
    if (change === 'done') {
      session.screen = SCREEN_GOODNIGHT;
      announce('Sleep well. The night is settled, and so are you.');
    }
  }
  // The dim eases toward its target instead of jumping: a little closer every
  // frame, slower as it arrives, the same for the light and the sound.
  session.dim += (session.dimTarget - session.dim) * Math.min(1, deltaSeconds * 0.9);
  quietLullaby(lullaby, session.dim);
}

const input = createInput(canvas, {
  onGrab() {
    startLullaby(lullaby);
    if (session.screen === SCREEN_BEGIN) beginNight();
  },
  onTap() {
    if (session.screen === SCREEN_BEGIN) beginNight();
  },
  onTurn(index, deltaDegrees) {
    if (session.screen !== SCREEN_PLAY) return;
    rotateRing(session.puzzle, index, deltaDegrees);
  },
  onRelease(index) {
    if (session.screen !== SCREEN_PLAY) return;
    releaseRing(session.puzzle, index);
  },
  onKeyTurnStart() {
    startLullaby(lullaby);
    if (session.screen === SCREEN_BEGIN) beginNight();
  },
  onKeyTurnEnd() {
    if (session.screen !== SCREEN_PLAY) return;
    releaseRing(session.puzzle, input.selected);
  },
  onSelect(index) {
    session.selected = index;
  },
  onConfirm() {
    if (session.screen === SCREEN_BEGIN) beginNight();
  },
  onRestart() {
    if (session.screen === SCREEN_GOODNIGHT) freshNight();
  },
});

function paint(timeSeconds) {
  drawFrame(
    renderer,
    { screen: session.screen, puzzle: session.puzzle, dim: session.dim, breath: session.breath, selected: input.selected },
    timeSeconds,
  );
}

function runShot(name) {
  stageShot(name, session);
  let painted = 0;
  function paintOnce() {
    paint(performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintOnce);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintOnce);
}

// A headless self-test: play a whole night through the real rules — begin, turn
// every ring home, let it settle, breathe three rounds — and report the result
// in the page, so a script can read it without touching the game.
function runSelftest() {
  const errors = [];
  window.addEventListener('error', (event) => errors.push(String(event.message)));
  const result = document.createElement('pre');
  result.id = 'selftest-result';
  document.body.appendChild(result);
  try {
    beginNight();
    for (let index = 0; index < 3; index += 1) {
      const ring = session.puzzle.rings[index];
      rotateRing(session.puzzle, index, -ring.angle);
      releaseRing(session.puzzle, index);
    }
    for (let i = 0; i < 600 && !allSettled(session.puzzle); i += 1) stepWorld(STEP);
    const settled = settledCount(session.puzzle);
    for (let i = 0; i < 600 && session.screen === SCREEN_PLAY; i += 1) stepWorld(STEP);
    const breathReached = session.screen === SCREEN_BREATH;
    for (let i = 0; i < 4000 && session.screen === SCREEN_BREATH; i += 1) stepWorld(STEP);
    const goodnightReached = session.screen === SCREEN_GOODNIGHT;
    result.textContent =
      `SELFTEST settled=${settled}/3 breath=${breathReached} goodnight=${goodnightReached} ` +
      `dim=${session.dim.toFixed(2)} errors=${errors.length}`;
    window.__selftestDone = true;
  } catch (err) {
    result.textContent = `SELFTEST FAILED ${err.message}`;
    window.__selftestDone = true;
  }
}

if (selftest) {
  window.__errors = [];
  window.addEventListener('error', (event) => window.__errors.push(String(event.message)));
  runSelftest();
  paint(0);
  window.__shotReady = true;
} else if (shot) {
  runShot(shot);
} else {
  let accumulator = 0;
  let last = performance.now();
  function loop(now) {
    const frame = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += frame;
    while (accumulator >= STEP) {
      stepWorld(STEP);
      accumulator -= STEP;
    }
    paint(now / 1000);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

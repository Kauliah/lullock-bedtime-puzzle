// The scenes behind ?shot=start|play|settled|breath. Each one poses the real
// game — the same puzzle, the same renderer — at one moment of the night, so a
// screenshot is a true frame of play and the same seed always gives the same one.

import { SCREEN_BEGIN, SCREEN_BREATH, SCREEN_PLAY } from './render.js';
import { poseRing } from './puzzle.js';

export function stageShot(name, session) {
  const { puzzle, breath } = session;
  if (name === 'start') {
    session.screen = SCREEN_BEGIN;
    session.dim = 0;
    session.dimTarget = 0;
    return;
  }
  if (name === 'play') {
    session.screen = SCREEN_PLAY;
    poseRing(puzzle, 0, 0, true);
    poseRing(puzzle, 1, 14, false);
    poseRing(puzzle, 2, -150, false);
    session.dim = 0.34;
    session.dimTarget = 0.34;
    return;
  }
  if (name === 'settled') {
    session.screen = SCREEN_PLAY;
    poseRing(puzzle, 0, 0, true);
    poseRing(puzzle, 1, 0, true);
    poseRing(puzzle, 2, 0, true);
    session.dim = 0.85;
    session.dimTarget = 1;
    return;
  }
  if (name === 'breath') {
    session.screen = SCREEN_BREATH;
    poseRing(puzzle, 0, 0, true);
    poseRing(puzzle, 1, 0, true);
    poseRing(puzzle, 2, 0, true);
    breath.phase = 'in';
    breath.elapsed = 1.6;
    breath.round = 1;
    session.dim = 1;
    session.dimTarget = 1;
    return;
  }
  session.screen = SCREEN_BEGIN;
  session.dim = 0;
  session.dimTarget = 0;
}

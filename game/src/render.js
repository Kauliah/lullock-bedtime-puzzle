// Everything the player sees, painted on one canvas: the night sky, the hills and
// the little house, the three turning rings with their stars, moon shards and
// fireflies, and the words that open and close the night. The scene dims smoothly
// toward the target dim, never in a jump, and stays readable as it darkens.

import {
  BREATH_RADIUS_MAX,
  BREATH_RADIUS_MIN,
  CENTRE_X,
  CENTRE_Y,
  PALETTE,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './config.js';
import { breathCue, breathProgress } from './breath.js';
import { settledCount } from './puzzle.js';

export const SCREEN_BEGIN = 'begin';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_GOODNIGHT = 'goodnight';

function mixHex(from, to, amount) {
  const read = (hex, at) => Number.parseInt(hex.slice(at, at + 2), 16);
  const parts = [1, 3, 5].map((at) => Math.round(read(from, at) + (read(to, at) - read(from, at)) * amount));
  return `rgb(${parts[0]}, ${parts[1]}, ${parts[2]})`;
}

function starPoints(cx, cy, radius) {
  const points = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4;
    const length = i % 2 === 0 ? radius : radius * 0.32;
    points.push([cx + Math.cos(angle) * length, cy + Math.sin(angle) * length]);
  }
  return points;
}

export function createRenderer(canvas, backgroundStars) {
  const context = canvas.getContext('2d');
  return { canvas, context, backgroundStars };
}

function drawSky(renderer, dim, timeSeconds) {
  const { context } = renderer;
  const gradient = context.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, mixHex(PALETTE.skyTop, PALETTE.skyTopDim, dim));
  gradient.addColorStop(1, mixHex(PALETTE.skyBottom, PALETTE.skyBottomDim, dim));
  context.fillStyle = gradient;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (const star of renderer.backgroundStars) {
    const twinkle = 0.55 + 0.35 * Math.sin(timeSeconds * star.speed + star.phase);
    context.globalAlpha = star.alpha * twinkle * (1 - dim * 0.45);
    context.fillStyle = PALETTE.star;
    context.beginPath();
    context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
}

function drawHills(renderer, dim) {
  const { context } = renderer;
  context.fillStyle = mixHex(PALETTE.hillFar, PALETTE.hill, dim * 0.4);
  context.beginPath();
  context.moveTo(0, 668);
  context.quadraticCurveTo(320, 596, 640, 652);
  context.quadraticCurveTo(960, 700, 1280, 640);
  context.lineTo(1280, VIEW_HEIGHT);
  context.lineTo(0, VIEW_HEIGHT);
  context.closePath();
  context.fill();
  context.fillStyle = PALETTE.hill;
  context.beginPath();
  context.moveTo(0, 700);
  context.quadraticCurveTo(420, 648, 820, 690);
  context.quadraticCurveTo(1080, 712, 1280, 684);
  context.lineTo(1280, VIEW_HEIGHT);
  context.lineTo(0, VIEW_HEIGHT);
  context.closePath();
  context.fill();
  // The little house, its window glowing while the night is still bright.
  const glow = Math.max(0, 1 - dim * 1.4);
  context.fillStyle = PALETTE.house;
  context.fillRect(1024, 618, 92, 66);
  context.beginPath();
  context.moveTo(1016, 620);
  context.lineTo(1070, 588);
  context.lineTo(1124, 620);
  context.closePath();
  context.fill();
  if (glow > 0.02) {
    context.globalAlpha = glow;
    context.fillStyle = PALETTE.windowGlow;
    context.fillRect(1052, 636, 16, 20);
    context.fillRect(1082, 636, 16, 20);
    context.globalAlpha = 1;
  }
}

function drawGuideMarks(renderer, ring) {
  const { context } = renderer;
  context.fillStyle = PALETTE.guide;
  context.globalAlpha = 0.3;
  for (const offset of ring.shapes) {
    const angle = ((offset - 90) * Math.PI) / 180;
    context.beginPath();
    context.arc(
      CENTRE_X + Math.cos(angle) * ring.radius,
      CENTRE_Y + Math.sin(angle) * ring.radius,
      4,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  context.globalAlpha = 1;
}

function drawStarShape(context, x, y, radius, colour, alpha) {
  context.globalAlpha = alpha;
  context.fillStyle = colour;
  context.beginPath();
  const points = starPoints(x, y, radius);
  context.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) context.lineTo(points[i][0], points[i][1]);
  context.closePath();
  context.fill();
  context.globalAlpha = 1;
}

// A moon shard is a thick arc of the ring itself, so the three pieces read as
// one crescent broken across the ring until they are turned home.
function drawMoonShard(context, ring, angleDegrees, colour, alpha) {
  context.save();
  context.globalAlpha = alpha;
  context.strokeStyle = colour;
  context.lineWidth = 13;
  context.lineCap = 'round';
  const centre = ((angleDegrees - 14 - 90) * Math.PI) / 180;
  const end = ((angleDegrees + 14 - 90) * Math.PI) / 180;
  context.beginPath();
  context.arc(CENTRE_X, CENTRE_Y, ring.radius, centre, end);
  context.stroke();
  context.restore();
  context.globalAlpha = 1;
}

function drawFirefly(context, x, y, timeSeconds, seed, colour, alpha) {
  const pulse = 0.7 + 0.3 * Math.sin(timeSeconds * 1.4 + seed);
  context.globalAlpha = alpha * pulse;
  context.fillStyle = colour;
  context.shadowColor = colour;
  context.shadowBlur = 14;
  context.beginPath();
  context.arc(x, y, 6, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
  context.globalAlpha = 1;
}

function drawRing(renderer, ring, selected, timeSeconds) {
  const { context } = renderer;
  const settled = ring.settled;
  context.save();
  context.strokeStyle = settled ? PALETTE.ringSettled : PALETTE.ring;
  context.globalAlpha = settled ? 0.85 : selected ? 0.8 : 0.45;
  context.lineWidth = selected && !settled ? 3 : 2;
  if (settled && ring.glow > 0.25) {
    context.shadowColor = PALETTE.ringSettled;
    context.shadowBlur = 18 * ring.glow;
  }
  context.beginPath();
  context.arc(CENTRE_X, CENTRE_Y, ring.radius, 0, Math.PI * 2);
  context.stroke();
  context.restore();
  if (!settled) drawGuideMarks(renderer, ring);
  for (let i = 0; i < ring.shapes.length; i += 1) {
    const angle = ((ring.angle + ring.shapes[i] - 90) * Math.PI) / 180;
    const x = CENTRE_X + Math.cos(angle) * ring.radius;
    const y = CENTRE_Y + Math.sin(angle) * ring.radius;
    if (ring.name === 'stars') drawStarShape(context, x, y, 13, PALETTE.star, 0.95);
    else if (ring.name === 'moon') drawMoonShard(context, ring, ring.angle + ring.shapes[i], PALETTE.moon, 0.95);
    else drawFirefly(context, x, y, timeSeconds, i * 1.7, PALETTE.firefly, 0.95);
  }
}

function drawCentreMoon(renderer, dim, settled) {
  const { context } = renderer;
  const glow = 0.35 + 0.65 * (settled / 3);
  context.save();
  context.globalAlpha = glow * (1 - dim * 0.25);
  context.fillStyle = PALETTE.moon;
  context.shadowColor = PALETTE.moon;
  context.shadowBlur = 30;
  context.beginPath();
  context.arc(CENTRE_X, CENTRE_Y, 46, 0, Math.PI * 2);
  context.fill();
  context.restore();
  context.save();
  context.globalAlpha = 0.85 * (1 - dim * 0.3);
  context.fillStyle = mixHex(PALETTE.skyTop, PALETTE.skyTopDim, dim);
  context.beginPath();
  context.arc(CENTRE_X + 20, CENTRE_Y - 12, 40, 0, Math.PI * 2);
  context.fill();
  context.restore();
  // Closed eyes, asleep already: the moon is the first to rest.
  context.strokeStyle = PALETTE.skyTop;
  context.globalAlpha = 0.8;
  context.lineWidth = 3;
  context.lineCap = 'round';
  for (const dx of [-14, 10]) {
    context.beginPath();
    context.arc(CENTRE_X + dx, CENTRE_Y - 4, 7, Math.PI * 0.15, Math.PI * 0.85);
    context.stroke();
  }
  context.globalAlpha = 1;
}

function drawText(context, text, x, y, font, colour, alpha = 1) {
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = colour;
  context.font = font;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, x, y);
  context.restore();
}

function drawBegin(renderer, dim) {
  const { context } = renderer;
  drawText(context, 'Lullock', 640, 66, '600 68px Georgia, "Times New Roman", serif', PALETTE.text, 1 - dim * 0.4);
  drawText(context, 'the bedtime puzzle that dims you to sleep', 640, 116, '24px Georgia, "Times New Roman", serif', PALETTE.textSoft);
  drawText(context, 'turn the rings until the stars, the moon and the fireflies find their place', 640, 676, '21px Georgia, serif', PALETTE.textSoft);
  drawText(context, 'drag a ring · arrow keys turn the glowing ring · 1, 2, 3 choose a ring', 640, 704, '19px Georgia, serif', PALETTE.textSoft, 0.85);
}

function drawPlayHint(renderer, puzzle, selected) {
  const { context } = renderer;
  const settled = settledCount(puzzle);
  const line =
    settled === 0
      ? 'drag a ring to turn it — the faint marks show where its shapes belong'
      : settled < 3
        ? `the night is settling… ${settled} of 3 rings at rest`
        : 'the night is settled…';
  drawText(context, line, 640, 44, '22px Georgia, serif', PALETTE.textSoft, 0.9);
  const names = ['stars', 'moon', 'fireflies'];
  drawText(
    context,
    `turning: ${names[selected]}  ·  1 stars · 2 moon · 3 fireflies`,
    640, 704,
    '18px Georgia, serif',
    PALETTE.textSoft,
    0.7,
  );
}

function drawBreath(renderer, breath, dim) {
  const { context } = renderer;
  const progress = breathProgress(breath);
  const radius =
    breath.phase === 'in'
      ? BREATH_RADIUS_MIN + (BREATH_RADIUS_MAX - BREATH_RADIUS_MIN) * progress
      : BREATH_RADIUS_MAX - (BREATH_RADIUS_MAX - BREATH_RADIUS_MIN) * progress;
  context.save();
  context.globalAlpha = 0.22;
  context.fillStyle = '#c9c2ee';
  context.beginPath();
  context.arc(CENTRE_X, CENTRE_Y - 20, radius, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 0.9;
  context.strokeStyle = '#ddd8f5';
  context.lineWidth = 3;
  context.beginPath();
  context.arc(CENTRE_X, CENTRE_Y - 20, radius, 0, Math.PI * 2);
  context.stroke();
  context.restore();
  drawText(context, breathCue(breath), CENTRE_X, CENTRE_Y - 20, '600 44px Georgia, serif', PALETTE.text);
  drawText(context, `slow breath ${breath.round} of 3`, CENTRE_X, CENTRE_Y + 210, '22px Georgia, serif', PALETTE.textSoft);
  for (let i = 0; i < 3; i += 1) {
    context.save();
    context.globalAlpha = i < breath.round - 1 || breath.done ? 0.9 : 0.35;
    context.fillStyle = PALETTE.textSoft;
    context.beginPath();
    context.arc(CENTRE_X - 24 + i * 24, CENTRE_Y + 248, 6, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
  void dim;
}

function drawGoodnight(renderer) {
  const { context } = renderer;
  drawText(context, 'sleep well', 640, 300, '600 64px Georgia, serif', PALETTE.text);
  drawText(context, 'the night is settled, and so are you', 640, 368, '24px Georgia, serif', PALETTE.textSoft);
  drawText(context, 'Lullock', 640, 430, '28px Georgia, serif', PALETTE.textSoft, 0.85);
  drawText(context, 'press R to drift again', 640, 676, '20px Georgia, serif', PALETTE.textSoft, 0.8);
}

// Paint one frame. `view` carries the screen, the puzzle, the dim and the breath.
export function drawFrame(renderer, view, timeSeconds) {
  const { canvas, context } = renderer;
  const { screen, puzzle, dim, breath, selected } = view;
  context.setTransform(canvas.width / VIEW_WIDTH, 0, 0, canvas.height / VIEW_HEIGHT, 0, 0);
  context.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  drawSky(renderer, dim, timeSeconds);
  drawHills(renderer, dim);
  const settled = settledCount(puzzle);
  // The closing screens are clean on purpose: the rings and the moon have done
  // their work, so the breathing cue stands alone in the dark, unmistakable.
  const closing = screen === SCREEN_BREATH || screen === SCREEN_GOODNIGHT;
  if (!closing) {
    for (let i = 0; i < puzzle.rings.length; i += 1) {
      drawRing(renderer, puzzle.rings[i], screen === SCREEN_PLAY && i === selected, timeSeconds);
    }
    drawCentreMoon(renderer, dim, settled);
  }
  if (screen === SCREEN_BEGIN) drawBegin(renderer, dim);
  if (screen === SCREEN_PLAY) drawPlayHint(renderer, puzzle, selected);
  if (screen === SCREEN_BREATH) drawBreath(renderer, breath, dim);
  if (screen === SCREEN_GOODNIGHT) drawGoodnight(renderer);
  // The dimming itself: one soft dark veil over everything, deepening with the
  // night, so the close is darker than the opening without any sudden jump.
  if (dim > 0.001) {
    context.fillStyle = `rgba(7, 9, 24, ${(dim * 0.52).toFixed(3)})`;
    context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
  context.setTransform(1, 0, 0, 1, 0, 0);
}

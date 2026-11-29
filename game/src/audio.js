// The sound of the night, made from nothing but oscillators: a very soft low
// hum that plays under the puzzle, and a gentle two-note chime when a ring
// settles. No audio files, no network, and the volume only ever goes down as
// the night dims. Sound starts on the player's first gesture, as browsers ask.

export function createLullaby() {
  return {
    context: null,
    master: null,
    humGain: null,
    started: false,
  };
}

function ensureContext(lullaby) {
  if (lullaby.context) return true;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return false;
  const context = new AudioContext();
  const master = context.createGain();
  master.gain.value = 0.9;
  master.connect(context.destination);
  lullaby.context = context;
  lullaby.master = master;
  return true;
}

// The hum: two low sine tones a fifth apart, barely there, with a slow swell.
export function startLullaby(lullaby) {
  if (lullaby.started) return;
  if (!ensureContext(lullaby)) return;
  const context = lullaby.context;
  if (context.state === 'suspended') void context.resume();
  const humGain = context.createGain();
  humGain.gain.value = 0.035;
  humGain.connect(lullaby.master);
  const swell = context.createGain();
  swell.gain.value = 0.5;
  const lfo = context.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = context.createGain();
  lfoGain.gain.value = 0.25;
  lfo.connect(lfoGain);
  lfoGain.connect(swell.gain);
  lfo.start();
  for (const frequency of [110, 164.81]) {
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = frequency;
    voice.connect(swell);
    voice.start();
  }
  swell.connect(humGain);
  lullaby.humGain = humGain;
  lullaby.started = true;
}

// 0 is the bright opening hum, 1 is the dim end: the hum fades to a whisper.
export function quietLullaby(lullaby, dim) {
  if (!lullaby.started || !lullaby.humGain) return;
  const target = 0.035 * (1 - 0.65 * dim);
  lullaby.humGain.gain.setTargetAtTime(target, lullaby.context.currentTime, 1.2);
}

// A settled ring rings once, softly: a high sine and its fifth, fading in seconds.
export function chimeLullaby(lullaby) {
  if (!lullaby.started) return;
  const context = lullaby.context;
  const now = context.currentTime;
  for (const [frequency, delay, level] of [[880, 0, 0.05], [1318.5, 0.12, 0.035]]) {
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now + delay);
    gain.gain.linearRampToValueAtTime(level, now + delay + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 2.4);
    voice.connect(gain);
    gain.connect(lullaby.master);
    voice.start(now + delay);
    voice.stop(now + delay + 2.6);
  }
}

// A breath begins with the softest of tones, there and gone in one slow swell.
export function breathLullaby(lullaby) {
  if (!lullaby.started) return;
  const context = lullaby.context;
  const now = context.currentTime;
  const voice = context.createOscillator();
  voice.type = 'sine';
  voice.frequency.value = 329.63;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.02, now + 2);
  gain.gain.linearRampToValueAtTime(0, now + 5.5);
  voice.connect(gain);
  gain.connect(lullaby.master);
  voice.start(now);
  voice.stop(now + 5.8);
}

// Kebun Senja — all sound is synthesised with WebAudio. No audio files.
// A small helper plays short tones and sweeps; each game action has its own voice.

let audioContext = null;
let muted = false;

/** Create (or reuse) the audio context on the first user gesture. */
export function ensureAudio() {
  if (audioContext === null) {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  }
  if (audioContext.state === 'suspended') void audioContext.resume();
  return audioContext;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

/** Play one oscillator note: frequency, seconds, wave shape and peak gain. */
function tone(freq, seconds, type, gainValue, when = 0, slideTo = null) {
  if (muted) return;
  const ctx = ensureAudio();
  if (ctx === null) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

/** A soft filtered-noise burst, used for water and digging. */
function noiseBurst(seconds, gainValue, cutoff) {
  if (muted) return;
  const ctx = ensureAudio();
  if (ctx === null) return;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = ctx.createGain();
  gain.gain.value = gainValue;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

export const sfx = {
  click() {
    tone(660, 0.06, 'triangle', 0.08);
  },
  till() {
    noiseBurst(0.16, 0.16, 700);
    tone(140, 0.12, 'sine', 0.12, 0, 70);
  },
  plant() {
    tone(420, 0.09, 'sine', 0.1, 0, 620);
    tone(840, 0.07, 'triangle', 0.05, 0.07);
  },
  water() {
    noiseBurst(0.35, 0.14, 2400);
    tone(520, 0.3, 'sine', 0.04, 0, 260);
  },
  harvest() {
    tone(523, 0.09, 'triangle', 0.1);
    tone(659, 0.09, 'triangle', 0.1, 0.08);
    tone(784, 0.14, 'triangle', 0.12, 0.16);
  },
  coin() {
    tone(988, 0.07, 'square', 0.05);
    tone(1319, 0.12, 'square', 0.05, 0.06);
  },
  error() {
    tone(180, 0.14, 'sawtooth', 0.06, 0, 120);
  },
  refill() {
    tone(300, 0.2, 'sine', 0.09, 0, 720);
    tone(600, 0.15, 'sine', 0.06, 0.12, 900);
  },
  dayEnd() {
    tone(392, 0.16, 'triangle', 0.1);
    tone(523, 0.16, 'triangle', 0.1, 0.14);
    tone(659, 0.28, 'triangle', 0.12, 0.28);
  },
  win() {
    [523, 659, 784, 1047, 1319].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.11, i * 0.12));
  },
  lose() {
    [392, 330, 262, 196].forEach((freq, i) => tone(freq, 0.26, 'triangle', 0.09, i * 0.16));
  },
};

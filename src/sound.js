import { createRandom } from './sim/random.js';

const VOLUME = 0.5;
const FLAPS = 6;
// one full wingbeat in swan-sprite.js
const FLAP_EVERY = 0.44;

const random = createRandom(Date.now());
let audio;

// browsers only allow sound after a click or key press
export function wakeSound() {
  audio ??= new AudioContext();
  audio.resume();
}

export function playSound(name) {
  // it takes a moment to start, so the first honk has to be let through
  if (audio?.state === 'running' || audio?.currentTime === 0) SOUNDS[name](audio, 0.9 + random() * 0.2);
}

export const SOUNDS = {
  honk(audio, pitch) {
    honk(audio, { from: 330 * pitch, to: 370 * pitch, lasts: 0.09 });
    honk(audio, { from: 470 * pitch, to: 350 * pitch, lasts: 0.2, wait: 0.11 });
  },
  splash(audio, pitch) {
    drip(audio, { from: 240 * pitch, to: 760 * pitch, lasts: 0.14, loud: 0.5 });
    drip(audio, { from: 500 * pitch, to: 1200 * pitch, lasts: 0.08, loud: 0.2, wait: 0.12 });
    hiss(audio, { pitch: 1500 * pitch, lasts: 0.3, loud: 0.35 });
  },
  dip(audio, pitch) {
    drip(audio, { from: 420 * pitch, to: 900 * pitch, lasts: 0.1, loud: 0.12 });
  },
  flap(audio, pitch) {
    for (let i = 0; i < FLAPS; i++) {
      hiss(audio, { pitch: 420 * pitch, lasts: 0.16, loud: 0.6 * (1 - i / FLAPS), wait: i * FLAP_EVERY });
    }
  },
};

function honk(audio, { from, to, lasts, wait }) {
  play(audio, tone(audio, 'sawtooth', from, to, lasts, wait), { filter: 'lowpass', pitch: 1100, lasts, loud: 0.3, wait });
}

function drip(audio, { from, to, lasts, loud, wait }) {
  play(audio, tone(audio, 'sine', from, to, lasts, wait), { filter: 'lowpass', pitch: 4000, lasts, loud, wait });
}

function hiss(audio, { pitch, lasts, loud, wait }) {
  const source = audio.createBufferSource();
  source.buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * lasts), audio.sampleRate);
  source.buffer.getChannelData(0).forEach((_, i, all) => { all[i] = random() * 2 - 1; });
  play(audio, source, { filter: 'bandpass', pitch, lasts, loud, wait });
}

function tone(audio, type, from, to, lasts, wait = 0) {
  const start = audio.currentTime + wait;
  const source = audio.createOscillator();
  source.type = type;
  source.frequency.setValueAtTime(from, start);
  source.frequency.exponentialRampToValueAtTime(to, start + lasts);
  return source;
}

function play(audio, source, { filter, pitch, lasts, loud, wait = 0 }) {
  const start = audio.currentTime + wait;
  const muffle = new BiquadFilterNode(audio, { type: filter, frequency: pitch });
  const fade = new GainNode(audio, { gain: 0 });
  // straight on or off clicks
  fade.gain.setValueAtTime(0, start);
  fade.gain.linearRampToValueAtTime(loud * VOLUME, start + 0.01);
  fade.gain.linearRampToValueAtTime(0, start + lasts);
  source.connect(muffle).connect(fade).connect(audio.destination);
  source.start(start);
  source.stop(start + lasts);
}

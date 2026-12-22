import { createRandom } from './sim/random.js';

const VOLUME = 0.5;
// c major pentatonic, any of these sound fine on top of each other
const NOTES = [523.25, 587.33, 659.25, 783.99, 880];

const random = createRandom(Date.now());
const decoder = new OfflineAudioContext(1, 1, 44100);
const clips = {};
let audio;

['plop', 'bubble'].forEach(loadClip);

async function loadClip(name) {
  const response = await fetch(new URL(`../sounds/${name}.mp3`, import.meta.url));
  clips[name] = await decoder.decodeAudioData(await response.arrayBuffer());
}

// browsers only allow sound after a click or key press
export function wakeSound() {
  audio ??= new AudioContext();
  audio.resume();
}

export function playSound(name) {
  // it takes a moment to start, so the first note has to be let through
  if (audio?.state === 'running' || audio?.currentTime === 0) SOUNDS[name](audio, 0.92 + random() * 0.16);
}

export const SOUNDS = {
  arrive(audio) {
    pluck(audio, NOTES[Math.floor(random() * NOTES.length)], 0.2);
  },
  splash(audio, speed) {
    playClip(audio, 'plop', speed, 0.22);
  },
  dip(audio, speed) {
    playClip(audio, 'bubble', speed * 1.2, 0.2);
  },
  flap(audio) {
    [NOTES[0], NOTES[2], NOTES[4]].forEach((pitch, i) => pluck(audio, pitch, 0.12, i * 0.16));
  },
};

function playClip(audio, name, speed, loud) {
  if (!clips[name]) return;
  const source = new AudioBufferSourceNode(audio, { buffer: clips[name], playbackRate: speed });
  source.connect(new GainNode(audio, { gain: loud * VOLUME })).connect(audio.destination);
  source.start();
}

function pluck(audio, pitch, loud, wait = 0) {
  tone(audio, { pitch, loud, wait, rise: 0.008, fall: 0.28 });
  tone(audio, { pitch: pitch * 3, loud: loud * 0.12, wait, rise: 0.004, fall: 0.06 });
}

function tone(audio, { pitch, loud, wait, rise, fall }) {
  const start = audio.currentTime + wait;
  const source = new OscillatorNode(audio, { frequency: pitch });
  const fade = new GainNode(audio, { gain: 0 });
  // straight on or off clicks
  fade.gain.setValueAtTime(0, start);
  fade.gain.linearRampToValueAtTime(loud * VOLUME, start + rise);
  fade.gain.setTargetAtTime(0, start + rise, fall);
  source.connect(fade).connect(audio.destination);
  source.start(start);
  source.stop(start + rise + fall * 7);
}

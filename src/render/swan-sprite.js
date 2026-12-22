import { SPLASH_LASTS } from '../sim/pond.js';
import { isPosing } from '../sim/swan.js';

// rows of a sprite from the waterline down
export const BELOW = 2;

const VIEWS = ['side', 'front-side', 'front', 'front-side', 'side', 'back-side', 'back', 'back-side'];
const FACES_RIGHT = [0, 1, 7];
const FRAME_DISTANCE = 4;
// a dip with every step, so it rocks from side to side
const WADDLE = [0, 3, 1, 2];
const LEGS = 6;
const HIGH = 60;
const SHADOWS = { side: 17, 'front-side': 15, front: 12, 'back-side': 15, back: 12 };
const LOOKS = [null, 'look-0', null, 'look-1'];
const LOOK_SECONDS = 0.8;
const NIBBLES = [0, 1, 0, 1, 0, 1, 1, 1];
const NIBBLE_SECONDS = 0.2;
const DIP_SECONDS = 0.2;
const KICK_SECONDS = 0.15;
const TUCK_SECONDS = 0.4;
const FOLD_SECONDS = 0.12;
const FLAP_HEIGHT = 3;
const BEATS = [0, 1, 2, 1];
const BEAT_SECONDS = 0.11;
const OPENS_FOR = 0.1;
// how far the wings reach below the body when they beat down
const WING_DROP = 14;
const SPLASH_FRAMES = { splash: 5, kick: 3 };

const POSES = {
  preen: ({ left }) => `preen-${pick(NIBBLES, left / NIBBLE_SECONDS)}`,
  dunk: (swan) => (fromEnds(swan) < DIP_SECONDS ? 'dip' : `dunk-${pick([0, 1], swan.left / KICK_SECONDS)}`),
  arrive: ({ height, left, risen }) => {
    if (risen) return height > FLAP_HEIGHT ? 'land-1' : 'side-0';
    return height > 0 ? 'land-0' : left > FOLD_SECONDS ? 'land-1' : 'side-3';
  },
  nap: (swan) => (fromEnds(swan) < TUCK_SECONDS ? 'preen-0' : 'sleep'),
};

export function swanSprite(swan, rects) {
  const { x, y, heading } = swan;
  const name = pose(swan);
  const rise = Math.round(swan.risen * LEGS + swan.height) - (name.startsWith('fly') ? WING_DROP : 0);
  const rect = rects[`${swan.black ? 'black' : 'swan'}-${name}`];
  return {
    rect,
    x: x - rect.w / 2,
    y: y - rect.h + BELOW - rise,
    depth: y,
    rise,
    flip: FACES_RIGHT.includes(heading),
  };
}

export function legsSprite(swan, rects) {
  const { x, heading, paddled, speed } = swan;
  const { rise, flip } = swanSprite(swan, rects);
  const rect = rects[`legs-${VIEWS[heading]}-${speed > 0 ? Math.floor(paddled / FRAME_DISTANCE) % 4 : 'stand'}`];
  return { rect: { ...rect, h: rise < LEGS ? rise : rect.h }, x: x - rect.w / 2, y: swan.y + 1 - rise, flip };
}

export function shadowOf({ x, y, heading, height }) {
  return { x: x + 2, y: y + 1, radius: Math.round(SHADOWS[VIEWS[heading]] * (1 - height / HIGH)) };
}

export function splashSprite({ kind, x, y, age }, rects) {
  const rect = rects[`${kind}-${Math.floor((age / SPLASH_LASTS) * SPLASH_FRAMES[kind])}`];
  return { rect, x: x - rect.w / 2, y: y - rect.h + BELOW, depth: y, flip: false };
}

export function dropletSprite({ x, y, height, size }, rects) {
  return { rect: rects[`droplet-${size}`], x: x - Math.floor(size / 2), y: y - height, depth: y, flip: false };
}

function pose(swan) {
  const { heading, paddled, state, left, flown } = swan;
  if (flown) return flown < OPENS_FOR ? 'land-1' : `fly-${pick(BEATS, flown / BEAT_SECONDS)}`;
  if (isPosing(swan)) return POSES[state](swan);
  const look = state === 'idle' && pick(LOOKS, left / LOOK_SECONDS);
  const step = Math.floor(paddled / FRAME_DISTANCE) % 4;
  return `${VIEWS[heading]}-${look || (state === 'waddle' ? WADDLE[step] : step)}`;
}

function fromEnds({ left, lasts }) {
  return Math.min(left, lasts - left);
}

function pick(list, step) {
  return list[Math.floor(step) % list.length];
}

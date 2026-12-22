import { isPosing } from '../sim/swan.js';

export const WATERLINE = 30;

const VIEWS = ['side', 'front-side', 'front', 'front-side', 'side', 'back-side', 'back', 'back-side'];
const FACES_RIGHT = [0, 1, 7];
const FRAME_DISTANCE = 4;
const LOOKS = [null, 'look-0', null, 'look-1'];
const LOOK_SECONDS = 0.8;
const NIBBLES = [0, 1, 0, 1, 0, 1, 1, 1];
const NIBBLE_SECONDS = 0.2;
const DIP_SECONDS = 0.2;
const KICK_SECONDS = 0.15;
const TUCK_SECONDS = 0.4;

const POSES = {
  preen: ({ left }) => `preen-${pick(NIBBLES, left / NIBBLE_SECONDS)}`,
  dunk: (swan) => (fromEnds(swan) < DIP_SECONDS ? 'dip' : `dunk-${pick([0, 1], swan.left / KICK_SECONDS)}`),
  nap: (swan) => (fromEnds(swan) < TUCK_SECONDS ? 'preen-0' : 'sleep'),
};

export function swanSprite(swan, rects) {
  const { x, y, heading } = swan;
  return {
    rect: rects[`swan-${pose(swan)}`],
    x: x - 21,
    y: y - WATERLINE,
    flip: FACES_RIGHT.includes(heading),
  };
}

export function dropletSprite({ x, y, height }, rects) {
  return { rect: rects.droplet, x, y: y - height, flip: false };
}

function pose(swan) {
  const { heading, paddled, state, left } = swan;
  if (isPosing(swan)) return POSES[state](swan);
  const look = state === 'idle' && pick(LOOKS, left / LOOK_SECONDS);
  return `${VIEWS[heading]}-${look || Math.floor(paddled / FRAME_DISTANCE) % 4}`;
}

function fromEnds({ left, lasts }) {
  return Math.min(left, lasts - left);
}

function pick(list, step) {
  return list[Math.floor(step) % list.length];
}

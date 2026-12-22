import { isSideOn } from '../sim/swan.js';

export const WATERLINE = 30;

const VIEWS = ['side', 'front-side', 'front', 'front-side', 'side', 'back-side', 'back', 'back-side'];
const FACES_RIGHT = [0, 1, 7];
const FRAME_DISTANCE = 4;
const LOOKS = [null, 'look-0', null, 'look-1'];
const LOOK_SECONDS = 0.8;
const NIBBLES = [0, 1, 0, 1, 0, 1, 1, 1];
const NIBBLE_SECONDS = 0.2;

export function swanSprite(swan, rects) {
  const { x, y, heading } = swan;
  return {
    rect: rects[`swan-${pose(swan)}`],
    x: x - 21,
    y: y - WATERLINE,
    flip: FACES_RIGHT.includes(heading),
  };
}

function pose(swan) {
  const { heading, paddled, state, left } = swan;
  if (state === 'preen' && isSideOn(swan)) return `preen-${pick(NIBBLES, left / NIBBLE_SECONDS)}`;
  const look = state === 'idle' && pick(LOOKS, left / LOOK_SECONDS);
  return `${VIEWS[heading]}-${look || Math.floor(paddled / FRAME_DISTANCE) % 4}`;
}

function pick(list, step) {
  return list[Math.floor(step) % list.length];
}

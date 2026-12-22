export const WATERLINE = 30;

const VIEWS = ['side', 'front-side', 'front', 'front-side', 'side', 'back-side', 'back', 'back-side'];
const FACES_RIGHT = [0, 1, 7];
const FRAME_DISTANCE = 4;
const LOOKS = [null, 'look-0', null, 'look-1'];
const LOOK_SECONDS = 0.8;

export function swanSprite({ x, y, heading, paddled, state, left }, rects) {
  const look = state === 'idle' && LOOKS[Math.floor(left / LOOK_SECONDS) % LOOKS.length];
  const frame = look || Math.floor(paddled / FRAME_DISTANCE) % 4;
  return {
    rect: rects[`swan-${VIEWS[heading]}-${frame}`],
    x: x - 21,
    y: y - WATERLINE,
    flip: FACES_RIGHT.includes(heading),
  };
}

export const WATERLINE = 30;

const VIEWS = ['side', 'front-side', 'front', 'front-side', 'side', 'back-side', 'back', 'back-side'];
const FACES_RIGHT = [0, 1, 7];
const FRAME_DISTANCE = 4;

export function swanSprite({ x, y, heading, paddled }, rects) {
  const frame = Math.floor(paddled / FRAME_DISTANCE) % 4;
  return {
    rect: rects[`swan-${VIEWS[heading]}-${frame}`],
    x: x - 21,
    y: y - WATERLINE,
    flip: FACES_RIGHT.includes(heading),
  };
}

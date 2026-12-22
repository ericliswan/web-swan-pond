import { WIDTH, HEIGHT } from './gl.js';

const MOST_OF_THE_HEIGHT = 0.85;

export function fit(width, height) {
  // tall phones crop the sides, otherwise the swans are tiny
  const across = width < height ? WIDTH / 2 : WIDTH;
  const scale = Math.max(1, Math.floor(Math.min(width / across, height * MOST_OF_THE_HEIGHT / HEIGHT)));
  return {
    scale,
    left: Math.floor((WIDTH * scale - width) / 2),
    top: Math.floor((HEIGHT * scale - height) / 2),
  };
}

export function toPond(x, y, width, height) {
  const { scale, left, top } = fit(width, height);
  return { x: Math.floor((x + left) / scale), y: Math.floor((y + top) / scale) };
}

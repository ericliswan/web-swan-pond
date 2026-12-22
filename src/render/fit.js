import { WIDTH, HEIGHT } from './gl.js';

export function fit(width, height) {
  const scale = Math.max(1, Math.ceil(width / WIDTH), Math.ceil(height / HEIGHT));
  return {
    scale,
    left: Math.floor((WIDTH * scale - width) / 2),
    top: Math.floor((HEIGHT * scale - height) / 2),
  };
}

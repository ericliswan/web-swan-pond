import { nightNow, tintPage } from './page.js';
import { SCENES, fit } from './render/fit.js';
import { loadImage } from './render/gl.js';
import { onResize } from './render/resize.js';

const MINUTE = 60 * 1000;

export async function showStill(canvas) {
  canvas.ariaLabel = 'A pixel-art pond with swans.';
  const names = Object.keys(SCENES).flatMap((shape) => [`${shape}/still-day`, `${shape}/still-night`]);
  const stills = new Map(await Promise.all(names.map(async (name) => [name, await loadImage(name)])));
  const context = canvas.getContext('2d');

  function draw() {
    const { shape, width, height, scale, left, top } = fit(canvas.width, canvas.height);
    const night = Math.round(nightNow());
    tintPage(night);
    const still = stills.get(`${shape}/still-${night ? 'night' : 'day'}`);
    context.imageSmoothingEnabled = false;
    // the corner pixel is plain page colour, so stretch it over everything first
    context.drawImage(still, 0, 0, 1, 1, 0, 0, canvas.width, canvas.height);
    context.drawImage(still, -left, -top, width * scale, height * scale);
  }

  onResize(canvas, draw);
  setInterval(draw, MINUTE);
}

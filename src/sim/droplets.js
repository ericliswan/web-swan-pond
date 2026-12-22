import { leaveDot } from './ripples.js';

const GRAVITY = 90;

export function splash(droplets, { x, y }, reach, count, random) {
  for (let i = 0; i < count; i++) {
    const side = random() < 0.5 ? -1 : 1;
    droplets.push({
      x: x + side * reach,
      y,
      height: 0,
      drift: side * (4 + random() * 18),
      rise: 28 + random() * 34,
      size: 1 + Math.floor(random() ** 2 * 3),
    });
  }
}

export function moveDroplets(droplets, ripples, seconds) {
  for (const droplet of droplets) {
    droplet.x += droplet.drift * seconds;
    droplet.rise -= GRAVITY * seconds;
    droplet.height += droplet.rise * seconds;
    if (droplet.height <= 0 && droplet.size > 1) leaveDot(ripples, droplet);
  }
  return droplets.filter((droplet) => droplet.height > 0);
}

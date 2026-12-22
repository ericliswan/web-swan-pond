const GRAVITY = 90;
// past the edge of the body, white on white doesnt show
const REACH = 11;

export function splash(droplets, { x, y }, count, random) {
  for (let i = 0; i < count; i++) {
    const side = random() < 0.5 ? -1 : 1;
    droplets.push({ x: x + side * REACH, y, height: 0, drift: side * (4 + random() * 14), rise: 28 + random() * 28 });
  }
}

export function moveDroplets(droplets, seconds) {
  for (const droplet of droplets) {
    droplet.x += droplet.drift * seconds;
    droplet.rise -= GRAVITY * seconds;
    droplet.height += droplet.rise * seconds;
  }
  return droplets.filter((droplet) => droplet.height > 0);
}

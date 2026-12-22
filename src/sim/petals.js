import { SWAN, push } from './lilies.js';
import { WATER, zoneAt } from './zones.js';

const CURRENT = 1.6;
const WEAVE = 0.7;
const FAR = 78;
const FROM_THE_BOTTOM = 34;

export function movePetals({ petals, lilies, swans, zones, random }, seconds) {
  const afloat = swans.filter((swan) => !swan.risen && !swan.height);
  for (const petal of petals) {
    const nearness = petal.y / 100;
    const way = { x: -CURRENT * nearness, y: WEAVE * nearness * Math.sin(petal.x / 50) };
    for (const swan of afloat) push(way, petal, swan, SWAN);
    for (const lily of lilies) push(way, petal, lily, lily.radius);
    petal.x += way.x * seconds;
    petal.y += way.y * seconds;
    if (zoneAt(zones, petal.x, petal.y) !== WATER) {
      Object.assign(petal, { x: zones.width - 1, y: FAR + random() * (zones.height - FROM_THE_BOTTOM - FAR) });
    }
  }
}

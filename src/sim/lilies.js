import { distance } from './steer.js';
import { WATER, zoneAt } from './zones.js';

export const SWAN = 13;
const PUSH = 3;
const DRIFT_BACK = 0.25;
const SLOW_DOWN = 2.5;
const FARTHEST = 16;
const BOB = 0.9;
const BOB_SECONDS = 4.5;
const SWELL_LENGTH = 150;

export function createLily({ x, y, radius }) {
  return { x, y, radius, home: { x, y }, moving: { x: 0, y: 0 }, bob: 0, age: 0 };
}

export function moveLilies({ lilies, swans, zones }, seconds) {
  const afloat = swans.filter((swan) => !swan.risen && !swan.height);
  for (const lily of lilies) {
    const { home, moving, radius } = lily;
    const way = { x: (home.x - lily.x) * DRIFT_BACK, y: (home.y - lily.y) * DRIFT_BACK };
    for (const swan of afloat) push(way, lily, swan, SWAN + radius);
    for (const other of lilies) {
      if (other !== lily) push(way, lily, other, Math.min(other.radius + radius, distance(home, other.home)));
    }
    moving.x += (way.x - moving.x) * Math.min(SLOW_DOWN * seconds, 1);
    moving.y += (way.y - moving.y) * Math.min(SLOW_DOWN * seconds, 1);
    const next = { x: lily.x + moving.x * seconds, y: lily.y + moving.y * seconds };
    const away = distance(home, next);
    if (away <= distance(home, lily) || (away < FARTHEST && floats(zones, next, radius))) Object.assign(lily, next);
    else lily.moving = { x: 0, y: 0 };

    lily.age += seconds;
    lily.bob = BOB * Math.sin((lily.age / BOB_SECONDS + lily.x / SWELL_LENGTH) * 2 * Math.PI);
  }
}

export function push(way, lily, from, room) {
  const apart = distance(from, lily);
  if (apart >= room || apart === 0) return;
  const hard = (room - apart) / apart * PUSH;
  way.x += (lily.x - from.x) * hard;
  way.y += (lily.y - from.y) * hard;
}

function floats(zones, { x, y }, radius) {
  return [[0, 0], [-radius, 0], [radius, 0], [0, -radius / 2], [0, radius / 2]]
    .every(([dx, dy]) => zoneAt(zones, x + dx, y + dy) === WATER);
}

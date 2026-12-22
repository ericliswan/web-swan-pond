import { fits } from './zones.js';

const SPACE = 36;
// the first one is tiny, otherwise it picks ways it cant take a single step along
const LOOKS = [0.01, 1, 6, 12, 18, 24, 30, 36];
const TURN = Math.PI / 6;
const TURNS = [0, 1, -1, 2, -2, 3, -3];

export function distance(from, to) {
  return Math.hypot(to.x - from.x, (to.y - from.y) * 2);
}

export function angleTo(from, to) {
  return Math.atan2((to.y - from.y) * 2, to.x - from.x);
}

export function ahead({ x, y }, angle, along) {
  return { x: x + Math.cos(angle) * along, y: y + Math.sin(angle) * along / 2 };
}

export function isOpen({ zones, swans }, spot, swan) {
  return fits(zones, spot.x, spot.y) && swans.every((other) => {
    const apart = distance(spot, other);
    return other === swan || apart > SPACE || (swan && apart > distance(swan, other));
  });
}

export function isClear(pond, swan, angle, reach) {
  return LOOKS.every((along) => along > reach || isOpen(pond, ahead(swan, angle, along), swan));
}

export function findWay(pond, swan) {
  const straight = angleTo(swan, swan.target);
  const reach = distance(swan, swan.target);
  const turn = TURNS.find((n) => isClear(pond, swan, straight + n * swan.side * TURN, reach));
  // stick to the side it picked, otherwise it wavers in front of things
  if (turn) swan.side *= Math.sign(turn);
  return turn === undefined ? undefined : straight + Math.abs(turn) * swan.side * TURN;
}

export function pickSpot(pond, random) {
  const { width, cells } = pond.zones;
  let spot;
  do {
    spot = { x: random() * width, y: random() * cells.length / width };
  } while (!isOpen(pond, spot));
  return spot;
}

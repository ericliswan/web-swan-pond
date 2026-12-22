import { fits, stands, wades } from './zones.js';

const SPACE = 36;
// the first one is tiny, otherwise it picks ways it cant take a single step along
const LOOKS = [0.01, 1, 6, 12, 18, 24, 30, 36];
const TURN = Math.PI / 6;
const TURNS = [0, 1, -1, 2, -2, 3, -3];
const WALK = { shortest: 16, longest: 40 };
const WALK_TRIES = 60;
const FARTHEST = 60;
const SPOT_TRIES = 1000;
// theres not much water beside the banks, so without this they hardly ever get out
const AWAY_FROM_BANK = 0.015;

export function distance(from, to) {
  const x = to.x - from.x;
  const y = (to.y - from.y) * 2;
  // Math.hypot is a lot slower, it showed once the pond was full
  return Math.sqrt(x * x + y * y);
}

export function angleTo(from, to) {
  return Math.atan2((to.y - from.y) * 2, to.x - from.x);
}

export function ahead({ x, y }, angle, along) {
  return { x: x + Math.cos(angle) * along, y: y + Math.sin(angle) * along / 2 };
}

export function isOpen({ zones, swans }, spot, swan, hasRoom = fits) {
  return hasRoom(zones, spot.x, spot.y) && swans.every((other) => {
    const apart = distance(spot, other);
    return other === swan || apart > SPACE || (swan && apart > distance(swan, other));
  });
}

export function isClear(pond, swan, angle, reach, hasRoom) {
  return LOOKS.every((along) => along > reach || isOpen(pond, ahead(swan, angle, along), swan, hasRoom));
}

export function findWay(pond, swan) {
  const straight = angleTo(swan, swan.target);
  const reach = distance(swan, swan.target);
  const turn = TURNS.find((n) => isClear(pond, swan, straight + n * swan.side * TURN, reach));
  // stick to the side it picked, otherwise it wavers in front of things
  if (turn) swan.side *= Math.sign(turn);
  return turn === undefined ? undefined : straight + Math.abs(turn) * swan.side * TURN;
}

export function pickSpot(pond, random, suits = () => true) {
  const { width, height } = pond.zones;
  for (let i = 0; i < SPOT_TRIES; i++) {
    const spot = { x: random() * width, y: random() * height };
    if (suits(spot) && isOpen(pond, spot)) return spot;
  }
}

export function pickSwim(pond, random) {
  return pickSpot(pond, random, ({ x, y }) => stands(pond.zones, x, y + 14) || random() < AWAY_FROM_BANK);
}

export function nearestOpen(pond, spot, hasRoom) {
  for (let away = 0; away <= FARTHEST; away += 3) {
    for (let turn = 0; turn < 16; turn++) {
      const near = ahead(spot, turn * Math.PI / 8, away);
      if (isOpen(pond, near, undefined, hasRoom)) return near;
    }
  }
}

export function pickWalk(pond, swan) {
  const { zones } = pond;
  const afloat = fits(zones, swan.x, swan.y);
  for (let i = 0; i < WALK_TRIES; i++) {
    const angle = swan.random() * 2 * Math.PI;
    const along = WALK.shortest + swan.random() * (WALK.longest - WALK.shortest);
    const { x, y } = ahead(swan, angle, along);
    const canStop = stands(zones, x, y) || (!afloat && fits(zones, x, y));
    if (canStop && isClear(pond, swan, angle, along, wades)) return { x, y };
  }
}

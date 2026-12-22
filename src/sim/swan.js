import { ahead, distance, findWay, isClear, isOpen, pickSpot } from './steer.js';

const STATES = {
  glide: { chance: 4, shortest: 3, longest: 8, speed: 6 },
  paddle: { chance: 4, shortest: 2, longest: 6, speed: 16 },
  idle: { chance: 2, shortest: 1, longest: 4, speed: 0 },
  preen: { chance: 1, shortest: 2, longest: 5, speed: 0, sideOn: true },
  dunk: { chance: 1, shortest: 2, longest: 3, speed: 0, sideOn: true },
  nap: { chance: 0.25, atNight: 2, shortest: 10, longest: 30, speed: 0, sideOn: true },
};
const SPEED_UP = 12;
const STOPPING = 12;
const TURN_RATE = Math.PI / 3;
const HEADING_STEP = Math.PI / 4;
// more than half a step, otherwise it flickers between 2 views
const HEADING_SLACK = Math.PI / 6;
// has to be wider than the tightest turn, otherwise it circles forever
const CLOSE_ENOUGH = 18;

export function createSwan(x, y, heading, random) {
  const swan = { x, y, heading, angle: heading * HEADING_STEP, speed: 0, side: 1, paddled: 0, nextRipple: 0, random };
  startState(swan, pickState(random));
  return swan;
}

export function updateSwan(swan, pond, seconds, night = 0) {
  if (isPosing(swan) || !STATES[swan.state].sideOn) swan.left -= seconds;
  if (swan.left <= 0) startState(swan, pickState(swan.random, swan.state, night));

  const { speed, sideOn } = STATES[swan.state];
  let way = swan.angle;
  if (sideOn) way = Math.cos(swan.angle) < 0 ? Math.PI : 0;
  if (speed > 0) way = chooseWay(swan, pond);
  turnTo(swan, way, seconds);
  const safeSpeed = isClear(pond, swan, swan.angle, STOPPING) ? speed : 0;
  swan.speed += limit(safeSpeed - swan.speed, SPEED_UP * seconds);

  const travelled = swan.speed * seconds;
  const next = ahead(swan, swan.angle, travelled);
  if (isOpen(pond, next, swan)) {
    Object.assign(swan, next, { paddled: swan.paddled + travelled });
    return;
  }
  swan.speed = 0;
  // finish the turn before giving up, otherwise it jitters on the spot
  if (Math.abs(turnBetween(swan.angle, way)) < 0.01) swan.target = undefined;
}

export function isPosing({ state, heading, speed }) {
  return Boolean(STATES[state].sideOn) && heading % 4 === 0 && speed === 0;
}

export function hasReached(swan, target) {
  return distance(swan, target) < CLOSE_ENOUGH;
}

export function turnTo(swan, angle, seconds) {
  swan.angle += limit(turnBetween(swan.angle, angle), TURN_RATE * seconds);
  const off = turnBetween(swan.heading * HEADING_STEP, swan.angle);
  if (Math.abs(off) > HEADING_SLACK) swan.heading = (swan.heading + Math.sign(off) + 8) % 8;
}

function chooseWay(swan, pond) {
  if (!swan.target || hasReached(swan, swan.target) || !isOpen(pond, swan.target, swan)) {
    swan.target = pickSpot(pond, swan.random);
  }
  const way = findWay(pond, swan);
  if (way === undefined) swan.target = pickSpot(pond, swan.random);
  return way ?? swan.angle;
}

function startState(swan, state) {
  const { shortest, longest } = STATES[state];
  swan.state = state;
  swan.lasts = between(swan.random, shortest, longest);
  swan.left = swan.lasts;
}

function pickState(random, last, night = 0) {
  const choices = Object.keys(STATES).filter((state) => state !== last);
  const chance = (state) => STATES[state].chance + night * (STATES[state].atNight ?? 0);
  let roll = random() * choices.reduce((sum, state) => sum + chance(state), 0);
  return choices.find((state) => (roll -= chance(state)) < 0);
}

function between(random, low, high) {
  return low + random() * (high - low);
}

function limit(amount, most) {
  return Math.max(-most, Math.min(most, amount));
}

function turnBetween(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

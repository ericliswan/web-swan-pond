import { fits } from './zones.js';

const STATES = {
  glide: { chance: 4, shortest: 3, longest: 8, speed: 6 },
  paddle: { chance: 4, shortest: 2, longest: 6, speed: 16 },
  idle: { chance: 2, shortest: 1, longest: 4, speed: 0 },
};
const SPEED_UP = 12;
const TURN_RATE = Math.PI / 3;
const HEADING_STEP = Math.PI / 4;
// more than half a step, otherwise it flickers between 2 views
const HEADING_SLACK = Math.PI / 6;
// has to be wider than the tightest turn, otherwise it circles forever
const CLOSE_ENOUGH = 18;

export function createSwan(x, y, heading, random) {
  const swan = { x, y, heading, angle: heading * HEADING_STEP, speed: 0, paddled: 0, nextRipple: 0, random };
  startState(swan, pickState(random));
  return swan;
}

export function updateSwan(swan, zones, seconds) {
  swan.left -= seconds;
  if (swan.left <= 0) startState(swan, pickState(swan.random, swan.state));
  if (!swan.target || hasReached(swan, swan.target)) swan.target = pickSpot(swan.random, zones);

  swan.speed += limit(STATES[swan.state].speed - swan.speed, SPEED_UP * seconds);
  const { x, y } = swan;
  if (swan.speed > 0) swimTowards(swan, swan.target, swan.speed, seconds);
  if (fits(zones, swan.x, swan.y)) return;
  Object.assign(swan, { x, y });
  // keep the target until it faces it, otherwise it never finishes turning away
  if (Math.abs(turnBetween(swan.angle, angleTo(swan, swan.target))) < 0.1) swan.target = pickSpot(swan.random, zones);
}

export function hasReached(swan, target) {
  return Math.hypot(target.x - swan.x, (target.y - swan.y) * 2) < CLOSE_ENOUGH;
}

export function swimTowards(swan, target, speed, seconds) {
  swan.angle += limit(turnBetween(swan.angle, angleTo(swan, target)), TURN_RATE * seconds);

  const off = turnBetween(swan.heading * HEADING_STEP, swan.angle);
  if (Math.abs(off) > HEADING_SLACK) swan.heading = (swan.heading + Math.sign(off) + 8) % 8;

  swan.x += Math.cos(swan.angle) * speed * seconds;
  swan.y += Math.sin(swan.angle) * speed * seconds / 2;
  swan.paddled += speed * seconds;
}

function angleTo(swan, target) {
  return Math.atan2((target.y - swan.y) * 2, target.x - swan.x);
}

function startState(swan, state) {
  const { shortest, longest } = STATES[state];
  swan.state = state;
  swan.left = between(swan.random, shortest, longest);
}

function pickState(random, last) {
  const choices = Object.keys(STATES).filter((state) => state !== last);
  let roll = random() * choices.reduce((sum, state) => sum + STATES[state].chance, 0);
  return choices.find((state) => (roll -= STATES[state].chance) < 0);
}

function pickSpot(random, zones) {
  const { width, cells } = zones;
  let x, y;
  do {
    x = random() * width;
    y = random() * cells.length / width;
  } while (!fits(zones, x, y));
  return { x, y };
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

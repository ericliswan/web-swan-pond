import { ahead, angleTo, distance, findWay, isClear, isOpen, pickSwim, pickWalk } from './steer.js';
import { fits, footing, stands, wades } from './zones.js';

const STATES = {
  glide: { chance: 4, shortest: 3, longest: 8, speed: 6, afloat: true },
  paddle: { chance: 4, shortest: 2, longest: 6, speed: 16, afloat: true },
  waddle: { chance: 4, shortest: 2, longest: 5, speed: 8 },
  idle: { chance: 2, shortest: 1, longest: 4, speed: 0 },
  preen: { chance: 1, shortest: 2, longest: 5, speed: 0, sideOn: true },
  dunk: { chance: 1, shortest: 2, longest: 3, speed: 0, sideOn: true, afloat: true },
  follow: { chance: 2, shortest: 5, longest: 15, speed: 20, afloat: true },
  arrive: { chance: 0, shortest: 0.6, longest: 0.6, speed: 0, sideOn: true },
  leave: { chance: 0, speed: 0 },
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
const FACING = 0.2;
const RISE_RATE = 2.5;
const TRAIL = 45;
const NEARBY = 160;
const DROP = 28;
const FALLS_FOR = 0.35;
const HOP = 7;
const HOPS_FOR = 0.4;

export function createSwan(x, y, heading, random) {
  const swan = { x, y, heading, angle: heading * HEADING_STEP, speed: 0, side: 1, paddled: 0, nextRipple: 0, risen: 0, height: 0, random };
  startState(swan, pickState(random, Object.keys(STATES).filter((state) => state !== 'waddle' && state !== 'follow')));
  return swan;
}

export function arrive(swan, onBank) {
  startState(swan, 'arrive');
  swan.risen = onBank ? 1 : 0;
  swan.height = heightNow(swan);
}

export function updateSwan(swan, pond, seconds, night = 0) {
  if (isPosing(swan) || !STATES[swan.state].sideOn) swan.left -= seconds;
  if (isDone(swan, pond)) moveOn(swan, pond, night);
  swan.height = heightNow(swan);

  const { zones } = pond;
  const { speed, sideOn } = STATES[swan.state];
  const walking = swan.state === 'waddle';
  const sitting = swan.state === 'nap' && isPosing(swan);
  swan.risen += limit((sitting ? 0 : footing(zones, swan.x, swan.y)) - swan.risen, RISE_RATE * seconds);

  let way = swan.angle;
  if (sideOn) way = Math.cos(swan.angle) < 0 ? Math.PI : 0;
  if (speed > 0) way = walking ? angleTo(swan, swan.target) : chooseWay(swan, pond);
  turnTo(swan, way, seconds);
  const canGo = walking ? Math.abs(turnBetween(swan.angle, way)) < FACING : isClear(inTheWay(swan, pond), swan, swan.angle, STOPPING);
  const safeSpeed = canGo ? pace(swan) : 0;
  swan.speed += limit(safeSpeed - swan.speed, SPEED_UP * seconds);

  const travelled = swan.speed * seconds;
  const next = ahead(swan, swan.angle, travelled);
  const onBank = stands(zones, swan.x, swan.y) ? stands : fits;
  if (isOpen(pond, next, swan, walking ? wades : onBank)) {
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

function heightNow({ state, lasts, left, risen }) {
  if (state !== 'arrive') return 0;
  const since = lasts - left;
  if (risen) return HOP * Math.max(0, 1 - (since * 2 / HOPS_FOR - 1) ** 2);
  return DROP * Math.max(0, 1 - (since / FALLS_FOR) ** 2);
}

function chooseWay(swan, pond) {
  if (swan.state === 'follow') return trail(swan, pond);
  const walk = swan.target && hasReached(swan, swan.target) && pickWalk(pond, swan);
  if (walk) {
    startWalk(swan, walk);
    return angleTo(swan, walk);
  }
  if (!swan.target || hasReached(swan, swan.target) || !isOpen(pond, swan.target, swan)) {
    swan.target = pickSwim(pond, swan.random);
  }
  const way = swan.target && findWay(pond, swan);
  if (way === undefined) swan.target = pickSwim(pond, swan.random);
  return way ?? swan.angle;
}

// it slows down for the leader anyway, stopping for it too makes it jerky
function inTheWay({ state, leader }, { zones, swans }) {
  return { zones, swans: state === 'follow' ? swans.filter((other) => other !== leader) : swans };
}

function pace(swan) {
  const { speed } = STATES[swan.state];
  if (swan.state !== 'follow') return speed;
  return Math.max(0, Math.min(speed, swan.leader.speed + distance(swan, swan.leader) - TRAIL));
}

function trail(swan, pond) {
  const { leader } = swan;
  if (distance(swan, leader) <= TRAIL) return angleTo(swan, leader);
  swan.target = ahead(leader, angleTo(leader, swan), TRAIL);
  return findWay(pond, swan) ?? swan.angle;
}

// not follow, otherwise 2 swans could end up chasing each other in a circle
function isSwimming({ state }) {
  return state === 'glide' || state === 'paddle';
}

function isLeaving(other, swan) {
  return distance(swan, ahead(other, other.angle, 1)) > distance(swan, other);
}

function findLeader({ swans }, swan) {
  return swans.filter((other) => other !== swan && isSwimming(other) && distance(swan, other) < NEARBY && isLeaving(other, swan))
    .sort((a, b) => distance(swan, a) - distance(swan, b))[0];
}

function isDone(swan, pond) {
  if (swan.state === 'follow' && !isSwimming(swan.leader)) return true;
  if (swan.state !== 'waddle') return swan.left <= 0;
  const left = distance(swan, swan.target);
  return left < 1 || !isClear(pond, swan, angleTo(swan, swan.target), left, wades);
}

function moveOn(swan, pond, night) {
  const walk = pickWalk(pond, swan);
  const leader = findLeader(pond, swan);
  const afloat = fits(pond.zones, swan.x, swan.y);
  let choices = Object.keys(STATES).filter((state) => state !== swan.state
    && (state !== 'waddle' || walk) && (state !== 'follow' || leader) && (afloat || !STATES[state].afloat)
    && (swan.state !== 'arrive' || !STATES[state].sideOn));
  // halfway up the bank it can only keep going, or wait for room
  if (!afloat && !stands(pond.zones, swan.x, swan.y)) choices = [walk ? 'waddle' : 'idle'];
  if (swan.state === 'waddle') swan.target = undefined;
  const state = pickState(swan.random, choices, night);
  if (state === 'waddle') startWalk(swan, walk);
  else startState(swan, state);
  if (state === 'follow') swan.leader = leader;
}

function startWalk(swan, target) {
  startState(swan, 'waddle');
  swan.target = target;
}

function startState(swan, state) {
  const { shortest, longest } = STATES[state];
  swan.state = state;
  swan.lasts = between(swan.random, shortest, longest);
  swan.left = swan.lasts;
}

function pickState(random, choices, night = 0) {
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

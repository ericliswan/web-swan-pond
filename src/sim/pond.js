import { moveDroplets, splash } from './droplets.js';
import { flyOff, isInSight, takeOff } from './flight.js';
import { createLily, moveLilies } from './lilies.js';
import { movePetals } from './petals.js';
import { createRandom } from './random.js';
import { growRipples, leaveRings, leaveWake } from './ripples.js';
import { nearestOpen, pickSpot } from './steer.js';
import { arrive, createSwan, isPosing, updateSwan } from './swan.js';
import { BANK, WATER, fits, stands, zoneAt } from './zones.js';

export const SPLASH_LASTS = 0.45;

const MAX_SWANS = 40;
const BLACK_ONES = 1 / 20;
const THROWN_UP = 14;
const DRIPS = 6;
const KICKED_UP = 3;
const KICKS = 1.6;
const RUNNING_KICKS = 9;
const SKIMS = 5;
// past the edge of the body, white on white doesnt show
const REACH = 11;
const FOOT = 16;

export function createPond(zones, random, count, lilies = [], petals = []) {
  const pond = {
    zones,
    random,
    swans: [],
    leaving: [],
    lilies: lilies.map(createLily),
    petals: petals.map(({ x, y }) => ({ x, y })),
    ripples: [],
    splashes: [],
    droplets: [],
    sounds: [],
  };
  for (let i = 0; i < count; i++) spawn(pond, pickSpot(pond, random), Math.floor(random() * 8));
  return pond;
}

export function addSwan(pond, clicked) {
  const zone = zoneAt(pond.zones, clicked.x, clicked.y);
  if (zone !== WATER && zone !== BANK) return;
  const onBank = zone === BANK;
  const everyone = { ...pond, swans: [...pond.swans, ...pond.leaving] };
  const spot = nearestOpen(everyone, clicked, onBank ? stands : fits);
  if (!spot) return;
  if (pond.swans.length === MAX_SWANS) sendOff(pond, pond.swans.shift());
  const swan = spawn(pond, spot, pond.random() < 0.5 ? 0 : 4);
  arrive(swan, onBank);
  pond.sounds.push('arrive');
  return swan;
}

export function addSwanAnywhere(pond) {
  const spot = pickSpot(pond, pond.random);
  return spot && addSwan(pond, spot);
}

export function updatePond(pond, seconds, night = 0) {
  for (const swan of pond.swans) {
    const wasUnder = isUnder(swan);
    const wasUp = swan.height > 0;
    updateSwan(swan, pond, seconds, night);
    if (['paddle', 'follow'].includes(swan.state)) leaveWake(pond.ripples, swan);
    if (!wasUnder && isUnder(swan)) hitWater(pond, swan, 'dip');
    if (wasUp && swan.height === 0 && !swan.risen) {
      hitWater(pond, swan, 'splash');
      leaveRings(pond.ripples, swan);
    }
    if (isUnder(swan) && swan.random() < KICKS * seconds) kick(pond, swan);
    if (wasUnder && !isUnder(swan)) {
      splash(pond.droplets, swan, REACH, DRIPS, swan.random);
      leaveRings(pond.ripples, swan);
    }
  }
  for (const swan of pond.leaving) {
    const wasWaiting = !swan.flown;
    flyOff(swan, seconds);
    if (wasWaiting && swan.flown) pond.sounds.push('flap');
    if (!swan.flown || swan.height > SKIMS || !fits(pond.zones, swan.x, swan.y)) continue;
    leaveWake(pond.ripples, swan);
    if (swan.random() < RUNNING_KICKS * seconds) kick(pond, swan);
  }
  pond.leaving = pond.leaving.filter((swan) => isInSight(swan, pond.zones.width));
  moveLilies(pond, seconds);
  movePetals(pond, seconds);
  pond.ripples = growRipples(pond.ripples, seconds);
  for (const thrown of pond.splashes) thrown.age += seconds;
  pond.splashes = pond.splashes.filter(({ age }) => age < SPLASH_LASTS);
  pond.droplets = moveDroplets(pond.droplets, pond.ripples, seconds);
}

function spawn(pond, { x, y }, heading) {
  const swan = createSwan(x, y, heading, createRandom(pond.random() * 2 ** 32));
  swan.black = pond.random() < BLACK_ONES;
  pond.swans.push(swan);
  return swan;
}

function sendOff(pond, swan) {
  if (isUnder(swan)) hitWater(pond, swan, 'dip');
  takeOff(swan, pond.zones.width);
  pond.leaving.push(swan);
}

function hitWater(pond, swan, sound) {
  pond.sounds.push(sound);
  pond.splashes.push({ kind: 'splash', x: swan.x, y: swan.y, age: 0 });
  splash(pond.droplets, swan, REACH, THROWN_UP, swan.random);
}

function kick(pond, { x, y, heading, random }) {
  const foot = { x: heading === 0 ? x - FOOT : x + FOOT, y };
  pond.splashes.push({ kind: 'kick', ...foot, age: 0 });
  splash(pond.droplets, foot, 2, KICKED_UP, random);
}

function isUnder(swan) {
  return swan.state === 'dunk' && isPosing(swan);
}

import { moveDroplets, splash } from './droplets.js';
import { createRandom } from './random.js';
import { growRipples, leaveRings, leaveWake } from './ripples.js';
import { pickSpot } from './steer.js';
import { createSwan, isPosing, updateSwan } from './swan.js';

export const SPLASH_LASTS = 0.45;

const THROWN_UP = 14;
const DRIPS = 6;
const KICKED_UP = 3;
const KICKS = 1.6;
// past the edge of the body, white on white doesnt show
const REACH = 11;
const FOOT = 16;

export function createPond(zones, random, count) {
  const pond = { zones, swans: [], ripples: [], splashes: [], droplets: [] };
  for (let i = 0; i < count; i++) {
    const { x, y } = pickSpot(pond, random);
    pond.swans.push(createSwan(x, y, Math.floor(random() * 8), createRandom(random() * 2 ** 32)));
  }
  return pond;
}

export function updatePond(pond, seconds, night = 0) {
  for (const swan of pond.swans) {
    const wasUnder = isUnder(swan);
    updateSwan(swan, pond, seconds, night);
    if (['paddle', 'follow'].includes(swan.state)) leaveWake(pond.ripples, swan);
    if (!wasUnder && isUnder(swan)) hitWater(pond, swan);
    if (isUnder(swan) && swan.random() < KICKS * seconds) kick(pond, swan);
    if (wasUnder && !isUnder(swan)) {
      splash(pond.droplets, swan, REACH, DRIPS, swan.random);
      leaveRings(pond.ripples, swan);
    }
  }
  pond.ripples = growRipples(pond.ripples, seconds);
  for (const thrown of pond.splashes) thrown.age += seconds;
  pond.splashes = pond.splashes.filter(({ age }) => age < SPLASH_LASTS);
  pond.droplets = moveDroplets(pond.droplets, pond.ripples, seconds);
}

function hitWater(pond, swan) {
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

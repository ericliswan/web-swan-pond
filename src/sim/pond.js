import { moveDroplets, splash } from './droplets.js';
import { createRandom } from './random.js';
import { growRipples, leaveRings, leaveWake } from './ripples.js';
import { pickSpot } from './steer.js';
import { createSwan, isPosing, updateSwan } from './swan.js';

const SPLASH = 8;
const KICKED_UP = 4;

export function createPond(zones, random, count) {
  const pond = { zones, swans: [], ripples: [], droplets: [] };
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
    if (isUnder(swan) !== wasUnder) splash(pond.droplets, swan, SPLASH, swan.random);
    if (isUnder(swan) && swan.random() < KICKED_UP * seconds) splash(pond.droplets, swan, 1, swan.random);
    if (wasUnder && !isUnder(swan)) leaveRings(pond.ripples, swan);
  }
  pond.ripples = growRipples(pond.ripples, seconds);
  pond.droplets = moveDroplets(pond.droplets, seconds);
}

function isUnder(swan) {
  return swan.state === 'dunk' && isPosing(swan);
}

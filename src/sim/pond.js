import { createRandom } from './random.js';
import { growRipples, leaveWake } from './ripples.js';
import { pickSpot } from './steer.js';
import { createSwan, updateSwan } from './swan.js';

export function createPond(zones, random, count) {
  const pond = { zones, swans: [], ripples: [] };
  for (let i = 0; i < count; i++) {
    const { x, y } = pickSpot(pond, random);
    pond.swans.push(createSwan(x, y, Math.floor(random() * 8), createRandom(random() * 2 ** 32)));
  }
  return pond;
}

export function updatePond(pond, seconds) {
  for (const swan of pond.swans) {
    updateSwan(swan, pond, seconds);
    if (swan.state === 'paddle') leaveWake(pond.ripples, swan);
  }
  pond.ripples = growRipples(pond.ripples, seconds);
}

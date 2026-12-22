import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPond, updatePond } from '../src/sim/pond.js';
import { createRandom } from '../src/sim/random.js';
import { distance } from '../src/sim/steer.js';
import { createSwan } from '../src/sim/swan.js';
import { fits } from '../src/sim/zones.js';
import { readZones } from './zone-map.js';

const SECONDS = 1 / 60;
const TEN_MINUTES = 60 * 600;
const zones = readZones();
// 41 used to get wedged in a notch in the far bank
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 41];

test('5 swans left alone for 10 minutes never overlap, hit a rock or get stuck', () => {
  for (const seed of SEEDS) {
    const pond = createPond(zones, createRandom(seed), 5);
    const last = pond.swans.map(({ x, y }) => ({ x, y, trying: 0 }));
    for (let i = 0; i < TEN_MINUTES; i++) {
      updatePond(pond, SECONDS, seed % 2);
      pond.swans.forEach((swan, n) => {
        const where = `seed ${seed}, swan ${n}, ${(i * SECONDS).toFixed()} s, at ${swan.x.toFixed()}, ${swan.y.toFixed()}`;
        assert.ok(fits(zones, swan.x, swan.y), `out of the water: ${where}`);
        for (const other of pond.swans.slice(n + 1)) assert.ok(distance(swan, other) > 35.9, `overlapping: ${where}`);
        if (distance(swan, last[n]) > 20) last[n] = { x: swan.x, y: swan.y, trying: 0 };
        if (['glide', 'paddle'].includes(swan.state)) last[n].trying += SECONDS;
        assert.ok(last[n].trying < 20, `stuck: ${where}`);
      });
    }
  }
});

test('a swan goes around another one in its way', () => {
  const swan = createSwan(120, 150, 0, createRandom(1));
  const other = createSwan(200, 150, 0, createRandom(2));
  const pond = { zones, swans: [swan, other], ripples: [], droplets: [] };
  for (let i = 0; i < 60 * 20 && swan.x < 260; i++) {
    Object.assign(swan, { state: 'paddle', left: 5, target: { x: 300, y: 150 } });
    Object.assign(other, { state: 'idle', left: 5 });
    updatePond(pond, SECONDS);
  }
  assert.ok(swan.x >= 260, `only got to ${swan.x}, ${swan.y}`);
  assert.equal(other.x, 200);
});

test('the same seed gives the same pond', () => {
  const [one, two, other] = [5, 5, 6].map((seed) => {
    const pond = createPond(zones, createRandom(seed), 3);
    for (let i = 0; i < 60 * 60; i++) updatePond(pond, SECONDS);
    return pond.swans.map(({ x, y, state, left }) => [x, y, state, left]);
  });
  assert.deepEqual(one, two);
  assert.notDeepEqual(one, other);
});

test('dunking throws droplets, and leaves rings once the swan is back up', () => {
  const swan = createSwan(200, 150, 0, createRandom(1));
  Object.assign(swan, { state: 'dunk', left: 2, speed: 16 });
  const pond = { zones, swans: [swan], ripples: [], droplets: [] };
  let most = 0;
  while (swan.state === 'dunk') {
    assert.equal(pond.ripples.length, 0);
    updatePond(pond, SECONDS);
    most = Math.max(most, pond.droplets.length);
  }
  assert.ok(most > 0);
  assert.equal(pond.ripples.length, 2);
  Object.assign(swan, { state: 'idle', left: 9 });
  for (let i = 0; i < 60 * 4; i++) updatePond(pond, SECONDS);
  assert.deepEqual([pond.droplets, pond.ripples], [[], []]);
});

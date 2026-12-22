import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addSwan, addSwanAnywhere, createPond, updatePond } from '../src/sim/pond.js';
import { createRandom } from '../src/sim/random.js';
import { distance } from '../src/sim/steer.js';
import { createSwan } from '../src/sim/swan.js';
import { BLOCKED, WATER, fits, stands, wades, zoneAt } from '../src/sim/zones.js';
import { readZones } from './zone-map.js';

const SECONDS = 1 / 60;
const TEN_MINUTES = 60 * 600;
const zones = readZones();
// 41 used to get wedged in a notch in the far bank
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 41];

for (const shape of ['wide', 'tall']) test(`5 swans left alone for 10 minutes in the ${shape} pond never overlap, hit a rock or get stuck`, () => {
  const zones = readZones(shape);
  for (const seed of SEEDS) {
    const pond = createPond(zones, createRandom(seed), 5);
    const last = pond.swans.map(({ x, y }) => ({ x, y, trying: 0, walking: 0 }));
    for (let i = 0; i < TEN_MINUTES; i++) {
      updatePond(pond, SECONDS, seed % 2);
      pond.swans.forEach((swan, n) => {
        const where = `seed ${seed}, swan ${n}, ${(i * SECONDS).toFixed()} s, at ${swan.x.toFixed()}, ${swan.y.toFixed()}`;
        assert.ok(fits(zones, swan.x, swan.y) || wades(zones, swan.x, swan.y), `off the pond: ${where}`);
        for (const other of pond.swans.slice(n + 1)) assert.ok(distance(swan, other) > 35.9, `overlapping: ${where}`);
        if (distance(swan, last[n]) > 20) Object.assign(last[n], { x: swan.x, y: swan.y, trying: 0 });
        if (['glide', 'paddle', 'follow'].includes(swan.state)) last[n].trying += SECONDS;
        assert.ok(last[n].trying < 20, `stuck: ${where}`);
        last[n].walking = swan.state === 'waddle' ? last[n].walking + SECONDS : 0;
        assert.ok(last[n].walking < 20, `still walking: ${where}`);
      });
    }
  }
});

test('a swan goes around another one in its way', () => {
  const swan = createSwan(120, 150, 0, createRandom(1));
  const other = createSwan(200, 150, 0, createRandom(2));
  const pond = { zones, swans: [swan, other], leaving: [], lilies: [], petals: [], ripples: [], splashes: [], droplets: [], sounds: [] };
  for (let i = 0; i < 60 * 20 && swan.x < 260; i++) {
    Object.assign(swan, { state: 'paddle', left: 5, target: { x: 300, y: 150 } });
    Object.assign(other, { state: 'idle', left: 5 });
    updatePond(pond, SECONDS);
  }
  assert.ok(swan.x >= 260, `only got to ${swan.x}, ${swan.y}`);
  assert.equal(other.x, 200);
});

test('swans get out on the bank and back in, only where it touches the water', () => {
  let [out, back] = [0, 0];
  for (let seed = 1; seed <= 6; seed++) {
    const pond = createPond(zones, createRandom(seed), 5);
    const wasOut = pond.swans.map(() => false);
    for (let i = 0; i < TEN_MINUTES; i++) {
      const before = pond.swans.map(({ x, y }) => ({ x, y }));
      updatePond(pond, SECONDS);
      pond.swans.forEach((swan, n) => {
        assert.ok(distance(before[n], swan) < 0.5, `seed ${seed}, swan ${n} jumped`);
        if (!wasOut[n] && stands(zones, swan.x, swan.y)) out++;
        else if (wasOut[n] && fits(zones, swan.x, swan.y)) back++;
        else return;
        wasOut[n] = !wasOut[n];
      });
    }
  }
  assert.ok(out > 6 && back > 6, `${out} out, ${back} back in`);
});

test('a swan following another one stays just behind it', () => {
  const leader = createSwan(150, 150, 0, createRandom(1));
  const swan = createSwan(60, 190, 4, createRandom(2));
  const pond = { zones, swans: [leader, swan], leaving: [], lilies: [], petals: [], ripples: [], splashes: [], droplets: [], sounds: [] };
  const spots = [{ x: 350, y: 150 }, { x: 350, y: 200 }, { x: 150, y: 200 }];
  for (let i = 0; i < 60 * 40; i++) {
    if (distance(leader, spots[0]) < 20 && spots.length > 1) spots.shift();
    Object.assign(leader, { state: 'paddle', left: 5, target: spots[0] });
    Object.assign(swan, { state: 'follow', left: 5, leader });
    updatePond(pond, SECONDS);
    const gap = distance(swan, leader);
    if (i > 60 * 20) assert.ok(gap > 36 && gap < 60, `${gap} behind after ${i * SECONDS} s`);
  }
  assert.equal(spots.length, 1);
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

test('dunking throws up a splash, and leaves rings once the swan is back up', () => {
  const swan = createSwan(200, 150, 0, createRandom(1));
  Object.assign(swan, { state: 'dunk', left: 2, speed: 16 });
  const pond = { zones, swans: [swan], leaving: [], lilies: [], petals: [], ripples: [], splashes: [], droplets: [], sounds: [] };
  let [splashed, most] = [0, 0];
  while (swan.state === 'dunk') {
    assert.ok(pond.ripples.every(({ radius }) => radius < 8), 'only dots from the droplets so far');
    updatePond(pond, SECONDS);
    splashed = Math.max(splashed, pond.splashes.filter(({ kind }) => kind === 'splash').length);
    most = Math.max(most, pond.droplets.length);
  }
  assert.equal(splashed, 1);
  assert.deepEqual(pond.sounds, ['dip']);
  assert.ok(most > 0);
  assert.ok(pond.ripples.filter(({ radius }) => radius > 6).length >= 2);
  Object.assign(swan, { state: 'idle', left: 9 });
  for (let i = 0; i < 60 * 4; i++) updatePond(pond, SECONDS);
  assert.deepEqual([pond.splashes, pond.droplets, pond.ripples], [[], [], []]);
});

test('clicking the water drops a swan in with a splash', () => {
  const pond = createPond(zones, createRandom(1), 0);
  addSwan(pond, { x: 240, y: 170 });
  const [swan] = pond.swans;
  assert.deepEqual([swan.x, swan.y], [240, 170]);
  let falling = 0;
  for (; swan.height > 0; falling += SECONDS) {
    assert.equal(pond.splashes.length, 0);
    updatePond(pond, SECONDS);
  }
  assert.ok(falling > 0.2 && falling < 0.6, `fell for ${falling} s`);
  assert.equal(pond.splashes.length, 1);
  assert.deepEqual(pond.sounds, ['arrive', 'splash']);
  assert.equal(pond.ripples.filter(({ radius }) => radius > 6).length, 2);
  for (let i = 0; i < 60; i++) updatePond(pond, SECONDS);
  assert.ok(!['arrive', 'preen', 'dunk', 'nap'].includes(swan.state), `${swan.state} straight after landing`);
});

test('clicking the bank makes a swan hop on the spot without a splash', () => {
  const pond = createPond(zones, createRandom(1), 0);
  addSwan(pond, { x: 430, y: 242 });
  const [swan] = pond.swans;
  assert.ok(stands(zones, swan.x, swan.y));
  let highest = 0;
  while (swan.state === 'arrive') {
    updatePond(pond, SECONDS);
    highest = Math.max(highest, swan.height);
  }
  assert.ok(highest > 6 && highest < 8, `hopped ${highest} high`);
  assert.deepEqual([swan.height, pond.splashes, pond.ripples, pond.sounds], [0, [], [], ['arrive']]);
});

test('clicking rocks, plants or past the edge adds nothing, and a crowded spot uses the nearest gap', () => {
  const pond = createPond(zones, createRandom(1), 0);
  for (let y = -40; y < 310; y += 7) {
    for (let x = -40; x < 520; x += 7) {
      const before = pond.swans.length;
      const added = addSwan(pond, { x, y });
      assert.equal(added, pond.swans.length > before ? pond.swans.at(-1) : undefined);
      if (added) assert.notEqual(zoneAt(zones, x, y), BLOCKED, `added one at ${x}, ${y}`);
      pond.swans.length = Math.min(pond.swans.length, 12);
    }
  }
  assert.equal(pond.swans.length, 12);
  pond.swans.forEach((swan, n) => {
    assert.ok(fits(zones, swan.x, swan.y) || stands(zones, swan.x, swan.y));
    for (const other of pond.swans.slice(n + 1)) assert.ok(distance(swan, other) > 36);
  });
});

test('swans added from the keyboard land all over the open water', () => {
  const pond = createPond(zones, createRandom(1), 0);
  for (let n = 1; n <= 30; n++) {
    const swan = addSwanAnywhere(pond);
    assert.equal(pond.swans.length, n);
    assert.ok(fits(zones, swan.x, swan.y));
    for (const other of pond.swans.slice(0, -1)) assert.ok(distance(swan, other) > 36);
  }
  const across = pond.swans.map(({ x }) => x);
  assert.ok(Math.min(...across) < 120 && Math.max(...across) > 360);
});

for (const shape of ['wide', 'tall']) test(`the 41st swan makes the oldest one fly off, and a full ${shape} pond keeps going`, () => {
  const zones = readZones(shape);
  const random = createRandom(3);
  const pond = createPond(zones, createRandom(1), 0);
  const click = () => addSwan(pond, { x: random() * zones.width, y: random() * zones.height });
  while (pond.swans.length < 40) click();
  for (let i = 0; i < 60 * 30; i++) updatePond(pond, SECONDS);
  assert.equal(pond.leaving.length, 0);
  const [oldest, next] = pond.swans;
  while (pond.leaving.length === 0) click();
  pond.sounds.length = 0;
  assert.deepEqual([pond.leaving[0], pond.swans[0], pond.swans.length], [oldest, next, 40]);
  let flying = 0;
  for (; pond.leaving.length > 0; flying += SECONDS) {
    updatePond(pond, SECONDS);
    assert.ok(flying < 10, `still at ${oldest.x}, ${oldest.y}`);
  }
  assert.equal(pond.sounds.filter((sound) => sound === 'flap').length, 1);
  assert.ok(oldest.x < 0 || oldest.x > zones.width || oldest.height > oldest.y, 'gone before it was off the screen');
  pond.swans.forEach((swan, n) => {
    for (const other of pond.swans.slice(n + 1)) assert.ok(distance(swan, other) > 35.9);
  });
});

test('about 1 swan in 20 is black', () => {
  const random = createRandom(1);
  let black = 0;
  for (let i = 0; i < 500; i++) black += createPond(zones, random, 4).swans.filter((swan) => swan.black).length;
  assert.ok(black > 70 && black < 130, `${black} in 2000`);
});

test('swans push lilies out of the way and they drift back to where they started', () => {
  const pads = [{ x: 200, y: 150, radius: 13 }, { x: 222, y: 150, radius: 8 }, { x: 87, y: 199, radius: 13 }];
  const pond = createPond(zones, createRandom(1), 0, pads);
  const swan = createSwan(160, 146, 0, createRandom(1));
  pond.swans.push(swan);
  let farthest = 0;
  for (let i = 0; i < 60 * 15 && swan.x < 260; i++) {
    Object.assign(swan, { state: 'paddle', left: 5, target: { x: 300, y: 146 } });
    updatePond(pond, SECONDS);
    farthest = Math.max(farthest, distance(pond.lilies[0], pads[0]));
    assert.ok(distance(pond.lilies[0], pads[0]) < 16);
  }
  assert.ok(farthest > 5, `only moved ${farthest}`);
  assert.ok(distance(pond.lilies[2], pads[2]) < 0.01, 'moved without a swan near it');

  pond.swans = [];
  for (let i = 0; i < 60 * 40; i++) updatePond(pond, SECONDS);
  pond.lilies.forEach((lily, n) => assert.ok(distance(lily, pads[n]) < 0.5, `lily ${n} never got back`));
});

for (const shape of ['wide', 'tall']) test(`petals keep drifting on the water in the ${shape} pond without bunching up`, () => {
  const zones = readZones(shape);
  const petals = Array.from({ length: 40 }, (_, n) => ({ x: zones.width / 40 * n, y: 90 + 3 * n }));
  const pond = createPond(zones, createRandom(1), 3, [{ x: 200, y: 150, radius: 13 }], petals);
  for (let i = 0; i < 60 * 300; i++) {
    updatePond(pond, SECONDS);
    for (const { x, y } of pond.petals) assert.equal(zoneAt(zones, x, y), WATER, `on land at ${x}, ${y}`);
  }
  for (let top = 75; top < zones.height - 20; top += 25) {
    const close = pond.petals.filter(({ y }) => y >= top && y < top + 25).length;
    assert.ok(close < 15, `${close} petals between ${top} and ${top + 25}`);
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from '../src/sim/random.js';
import { createSwan, hasReached, swimTowards, updateSwan } from '../src/sim/swan.js';
import { fits } from '../src/sim/zones.js';
import { readZones } from './zone-map.js';

const SECONDS = 1 / 60;
const PADDLE_SPEED = 16;
const zones = readZones();

function newSwan(x, y, heading, seed = 1) {
  return createSwan(x, y, heading, createRandom(seed));
}

function swimUntilThere(swan, target) {
  const headings = [swan.heading];
  for (let i = 0; i < 60 * 60 && !hasReached(swan, target); i++) {
    swimTowards(swan, target, PADDLE_SPEED, SECONDS);
    if (swan.heading !== headings.at(-1)) headings.push(swan.heading);
  }
  return headings;
}

test('a swan turns around one step at a time', () => {
  for (const [target, start] of [[{ x: 0, y: 150 }, 0], [{ x: 400, y: 150 }, 4]]) {
    const headings = swimUntilThere(newSwan(200, 150, start), target);
    assert.equal(headings.length, 5);
    assert.equal(headings.at(-1), (start + 4) % 8);
    headings.slice(1).forEach((heading, i) => {
      assert.ok([1, 7].includes((heading - headings[i] + 8) % 8), `${headings}`);
    });
  }
});

test('a swan gets to any point near it without circling', () => {
  for (let heading = 0; heading < 8; heading++) {
    for (let x = 160; x <= 240; x += 5) {
      for (let y = 130; y <= 170; y += 5) {
        const swan = newSwan(200, 150, heading);
        swimUntilThere(swan, { x, y });
        assert.ok(hasReached(swan, { x, y }), `heading ${heading} to ${x}, ${y}`);
      }
    }
  }
});

test('up and down is half as fast as across', () => {
  const across = newSwan(200, 150, 0);
  const down = newSwan(200, 150, 2);
  swimTowards(across, { x: 400, y: 150 }, PADDLE_SPEED, 1);
  swimTowards(down, { x: 200, y: 260 }, PADDLE_SPEED, 1);
  assert.equal(across.x - 200, PADDLE_SPEED);
  assert.equal(down.y - 150, PADDLE_SPEED / 2);
});

test('a swan keeps changing what it does, for the right length of time', () => {
  const allowed = { glide: [3, 8], paddle: [2, 6], idle: [1, 4] };
  const swan = newSwan(200, 150, 0);
  const seen = {};
  let state = swan.state;
  let lasted = 0;
  for (let i = 0; i < 60 * 600; i++) {
    updateSwan(swan, zones, SECONDS);
    lasted += SECONDS;
    if (swan.state === state) continue;
    const [shortest, longest] = allowed[state];
    assert.ok(lasted > shortest - 0.1 && lasted < longest + 0.1, `${state} for ${lasted} s`);
    seen[state] = (seen[state] ?? 0) + 1;
    state = swan.state;
    lasted = 0;
  }
  assert.ok(seen.glide > seen.idle && seen.paddle > seen.idle && seen.idle > 10, JSON.stringify(seen));
});

test('the same seed gives the same swan', () => {
  const [one, two, other] = [5, 5, 6].map((seed) => {
    const swan = newSwan(200, 150, 0, seed);
    for (let i = 0; i < 60 * 60; i++) updateSwan(swan, zones, SECONDS);
    return [swan.x, swan.y, swan.state, swan.left];
  });
  assert.deepEqual(one, two);
  assert.notDeepEqual(one, other);
});

test('a swan stays in the water and keeps getting around', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const swan = newSwan(200, 115, 0, seed);
    let from = { x: swan.x, y: swan.y };
    let still = 0;
    for (let i = 0; i < 60 * 600; i++) {
      updateSwan(swan, zones, SECONDS);
      assert.ok(fits(zones, swan.x, swan.y), `seed ${seed}: ${swan.x}, ${swan.y}`);
      still += SECONDS;
      if (Math.hypot(swan.x - from.x, swan.y - from.y) < 10) continue;
      from = { x: swan.x, y: swan.y };
      still = 0;
    }
    assert.ok(still < 30, `seed ${seed} stuck at ${swan.x}, ${swan.y}`);
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from '../src/sim/random.js';
import { ahead, angleTo } from '../src/sim/steer.js';
import { createSwan, hasReached, isPosing, turnTo, updateSwan } from '../src/sim/swan.js';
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
    turnTo(swan, angleTo(swan, target), SECONDS);
    Object.assign(swan, ahead(swan, swan.angle, PADDLE_SPEED * SECONDS));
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
  assert.equal(ahead({ x: 200, y: 150 }, 0, 16).x, 216);
  assert.equal(ahead({ x: 200, y: 150 }, Math.PI / 2, 16).y, 158);
});

test('a swan keeps changing what it does, for the right length of time', () => {
  const allowed = { glide: [3, 8], paddle: [2, 6], idle: [1, 4], preen: [2, 6.6], dunk: [2, 4.6], nap: [10, 31.6], waddle: [0, 9] };
  const swan = newSwan(200, 150, 0);
  const pond = { zones, swans: [swan] };
  const seen = {};
  let state = swan.state;
  let lasted = 0;
  let walkingTo;
  for (let i = 0; i < 60 * 600; i++) {
    updateSwan(swan, pond, SECONDS);
    lasted += SECONDS;
    if (swan.state === state && (state !== 'waddle' || swan.target === walkingTo)) continue;
    const [shortest, longest] = allowed[state];
    assert.ok((swan.state === 'waddle' || lasted > shortest - 0.1) && lasted < longest + 0.1, `${state} for ${lasted} s`);
    seen[state] = (seen[state] ?? 0) + 1;
    state = swan.state;
    walkingTo = swan.target;
    lasted = 0;
  }
  assert.ok(seen.glide > seen.idle && seen.paddle > seen.idle && seen.idle > 10 && seen.preen > 5 && seen.dunk > 5, JSON.stringify(seen));
});

test('a swan stops side on before it starts preening', () => {
  for (let heading = 0; heading < 8; heading++) {
    const swan = newSwan(200, 150, heading);
    Object.assign(swan, { state: 'preen', left: 3, speed: 16 });
    const pond = { zones, swans: [swan] };
    for (let i = 0; i < 60 * 2; i++) {
      updateSwan(swan, pond, SECONDS);
      if (!isPosing(swan)) assert.equal(swan.left, 3);
    }
    assert.ok(isPosing(swan) && swan.left < 3 && swan.state === 'preen', `heading ${heading}`);
  }
});

test('swans nap a lot more at night', () => {
  const [day, night] = [0, 1].map((dark) => {
    let napping = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const swan = newSwan(200, 150, 0, seed);
      const pond = { zones, swans: [swan] };
      for (let i = 0; i < 10 * 600; i++) {
        updateSwan(swan, pond, 0.1, dark);
        if (swan.state === 'nap') napping += 1 / (20 * 10 * 600);
      }
    }
    return napping;
  });
  assert.ok(day > 0.03 && day < 0.2 && night > 0.3 && night < 0.6, `${day} by day, ${night} at night`);
});

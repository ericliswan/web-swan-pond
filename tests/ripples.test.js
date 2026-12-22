import { test } from 'node:test';
import assert from 'node:assert/strict';
import { growRipples, leaveWake } from '../src/sim/ripples.js';
import { createRandom } from '../src/sim/random.js';
import { createSwan, swimTowards } from '../src/sim/swan.js';

const SECONDS = 1 / 60;

test('only a moving swan leaves rings, and they all fade once it stops', () => {
  const swan = createSwan(100, 150, 0, createRandom(1));
  let ripples = [];
  let most = 0;
  for (let i = 0; i < 60 * 10; i++) {
    swimTowards(swan, { x: 1000, y: 150 }, 16, SECONDS);
    leaveWake(ripples, swan);
    ripples = growRipples(ripples, SECONDS);
    most = Math.max(most, ripples.length);
  }
  assert.ok(most >= 2 && most <= 4, `${most} rings at once`);
  assert.ok(ripples[0].radius > ripples.at(-1).radius);
  assert.ok(ripples.every((ripple) => ripple.x <= swan.x));

  for (let i = 0; i < 60 * 4; i++) {
    leaveWake(ripples, swan);
    ripples = growRipples(ripples, SECONDS);
  }
  assert.equal(ripples.length, 0);
});

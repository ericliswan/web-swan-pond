import { test } from 'node:test';
import assert from 'node:assert/strict';
import { growRipples, leaveWake } from '../src/sim/ripples.js';

const SECONDS = 1 / 60;

test('only a moving swan leaves rings, and they all fade once it stops', () => {
  const swan = { x: 100, y: 150, paddled: 0, nextRipple: 0 };
  let ripples = [];
  let most = 0;
  for (let i = 0; i < 60 * 10; i++) {
    swan.x += 16 * SECONDS;
    swan.paddled += 16 * SECONDS;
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

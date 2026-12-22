import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFireflies, moveFireflies } from '../src/sim/fireflies.js';
import { createRandom } from '../src/sim/random.js';

test('fireflies blink out of step and stay over the pond', () => {
  const fireflies = createFireflies(createRandom(1));
  for (let i = 0; i < 60 * 120; i++) {
    moveFireflies(fireflies, 1 / 60);
    const lit = fireflies.filter(({ glow }) => glow > 0).length;
    assert.ok(lit > 0 && lit < fireflies.length, `${lit} lit after ${i / 60} s`);
    for (const { x, y } of fireflies) assert.ok(x > 20 && x < 460 && y > 30 && y < 250, `strayed to ${x}, ${y}`);
  }
});

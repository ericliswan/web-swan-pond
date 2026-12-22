import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SCENES } from '../src/render/fit.js';
import { createFireflies, moveFireflies } from '../src/sim/fireflies.js';
import { createRandom } from '../src/sim/random.js';

for (const [shape, { width, height }] of Object.entries(SCENES)) test(`fireflies blink out of step and stay over the ${shape} pond`, () => {
  const fireflies = createFireflies(createRandom(1), { width, height });
  for (let i = 0; i < 60 * 120; i++) {
    moveFireflies(fireflies, 1 / 60);
    const lit = fireflies.filter(({ glow }) => glow > 0).length;
    assert.ok(lit > 0 && lit < fireflies.length, `${lit} lit after ${i / 60} s`);
    for (const { x, y } of fireflies) assert.ok(x > 20 && x < width - 20 && y > 30 && y < height - 20, `strayed to ${x}, ${y}`);
  }
});

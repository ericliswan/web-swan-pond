import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from '../src/sim/random.js';

function draw(seed, count) {
  const random = createRandom(seed);
  return Array.from({ length: count }, random);
}

test('the same seed repeats the same numbers, another seed does not', () => {
  assert.deepEqual(draw(7, 50), draw(7, 50));
  assert.notDeepEqual(draw(7, 50), draw(8, 50));
});

test('numbers are spread evenly from 0 up to 1', () => {
  const buckets = new Array(10).fill(0);
  for (const number of draw(1, 10000)) {
    assert.ok(number >= 0 && number < 1);
    buckets[Math.floor(number * 10)] += 1;
  }
  assert.ok(buckets.every((count) => count > 850 && count < 1150), `${buckets}`);
});

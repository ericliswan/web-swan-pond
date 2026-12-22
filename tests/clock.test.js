import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nightAmount } from '../src/clock.js';

const at = (...time) => nightAmount(new Date(2026, 0, 15, ...time));

test('night turns to day in the minute after 6:00', () => {
  assert.equal(at(5, 59, 59, 999), 1);
  assert.equal(at(6, 0), 1);
  assert.equal(at(6, 0, 30), 0.5);
  assert.equal(at(6, 1), 0);
});

test('day turns to night in the minute after 18:00', () => {
  assert.equal(at(17, 59, 59, 999), 0);
  assert.equal(at(18, 0), 0);
  assert.equal(at(18, 0, 30), 0.5);
  assert.equal(at(18, 1), 1);
});

test('it stays night through midnight', () => {
  assert.equal(at(23, 59, 59, 999), 1);
  assert.equal(at(0, 0), 1);
});

test('the change is 16 even steps', () => {
  const amounts = Array.from({ length: 601 }, (_, i) => at(18, 0, 0, i * 100));
  assert.deepEqual([...new Set(amounts)], Array.from({ length: 17 }, (_, i) => i / 16));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNight } from '../src/clock.js';

const at = (...time) => new Date(2026, 0, 15, ...time);

test('day starts at 6:00', () => {
  assert.equal(isNight(at(5, 59, 59, 999)), true);
  assert.equal(isNight(at(6, 0)), false);
});

test('night starts at 18:00', () => {
  assert.equal(isNight(at(17, 59, 59, 999)), false);
  assert.equal(isNight(at(18, 0)), true);
});

test('it stays night through midnight', () => {
  assert.equal(isNight(at(23, 59, 59, 999)), true);
  assert.equal(isNight(at(0, 0)), true);
});

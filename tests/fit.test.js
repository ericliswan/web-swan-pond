import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fit } from '../src/render/fit.js';

test('the pond sits in the middle of the page with space around it', () => {
  assert.deepEqual(fit(1440, 900), { scale: 2, left: -240, top: -180 });
  assert.deepEqual(fit(2880, 1800), { scale: 5, left: -240, top: -225 });
});

test('a tall phone crops the sides but shows at least half the pond', () => {
  assert.deepEqual(fit(1170, 2532), { scale: 4, left: 375, top: -726 });
});

test('any window gets the biggest whole scale that fits, in the middle', () => {
  for (let width = 1; width < 4000; width += 37) {
    for (let height = 1; height < 4000; height += 41) {
      const { scale, left, top } = fit(width, height);
      const right = 480 * scale - width - left;
      const bottom = 270 * scale - height - top;
      const across = width < height ? 240 : 480;
      const fits = (size) => across * size <= width && 270 * size <= height * 0.85;
      assert.ok(Number.isInteger(scale) && scale >= 1);
      assert.ok(right - left >= 0 && right - left <= 1 && bottom - top >= 0 && bottom - top <= 1);
      assert.ok(scale === 1 || fits(scale));
      assert.ok(!fits(scale + 1));
    }
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fit } from '../src/render/fit.js';

test('an exact multiple of the scene is not cropped', () => {
  assert.deepEqual(fit(480, 270), { scale: 1, left: 0, top: 0 });
  assert.deepEqual(fit(1920, 1080), { scale: 4, left: 0, top: 0 });
});

test('one pixel over a multiple moves up to the next whole scale', () => {
  assert.equal(fit(1921, 1080).scale, 5);
  assert.equal(fit(1920, 1081).scale, 5);
});

test('the scene covers any window at the smallest whole scale, cropped evenly', () => {
  for (let width = 1; width < 4000; width += 37) {
    for (let height = 1; height < 4000; height += 41) {
      const { scale, left, top } = fit(width, height);
      const right = 480 * scale - width - left;
      const bottom = 270 * scale - height - top;
      assert.ok(Number.isInteger(scale) && scale >= 1);
      assert.ok(left >= 0 && top >= 0 && right - left >= 0 && right - left <= 1 && bottom - top >= 0 && bottom - top <= 1);
      assert.ok(scale === 1 || 480 * (scale - 1) < width || 270 * (scale - 1) < height);
    }
  }
});

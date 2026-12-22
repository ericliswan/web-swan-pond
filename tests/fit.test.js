import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, fit, toPond } from '../src/render/fit.js';
import { readZones } from './zone-map.js';

const placed = ({ shape, scale, left, top }) => [shape, scale, left, top];

test('the pond sits in the middle of the page with space around it', () => {
  assert.deepEqual(placed(fit(1440, 900)), ['wide', 2, -240, -180]);
  assert.deepEqual(placed(fit(2880, 1800)), ['wide', 5, -240, -225]);
});

test('phones and tablets held upright get the tall pond', () => {
  assert.deepEqual(placed(fit(1170, 2532)), ['tall', 4, -105, -466]);
  assert.deepEqual(placed(fit(1170, 1992)), ['tall', 4, -105, -196]);
  assert.deepEqual(placed(fit(750, 1106)), ['tall', 2, -135, -153]);
  assert.deepEqual(placed(fit(1536, 2048)), ['tall', 4, -288, -224]);
  for (const [width, height] of [[2532, 1170], [1334, 750], [2048, 1536]]) assert.equal(fit(width, height).shape, 'wide');
});

test('each pond is the size of the map drawn for it', () => {
  for (const [shape, { width, height }] of Object.entries(SCENES)) {
    const zones = readZones(shape);
    assert.deepEqual([zones.width, zones.height], [width, height]);
  }
});

test('any window gets the pond that covers the most of it, in the middle', () => {
  for (let width = 1; width < 4000; width += 37) {
    for (let height = 1; height < 4000; height += 41) {
      const view = fit(width, height);
      const right = view.width * view.scale - width - view.left;
      const bottom = view.height * view.scale - height - view.top;
      const fits = (scene, size) => scene.width * size <= width && scene.height * size <= height * 0.85;
      assert.ok(Number.isInteger(view.scale) && view.scale >= 1);
      assert.ok(right - view.left >= 0 && right - view.left <= 1 && bottom - view.top >= 0 && bottom - view.top <= 1);
      assert.ok(!fits(view, view.scale + 1));
      if (!fits(view, view.scale)) {
        assert.equal(view.scale, 1);
        assert.ok(Object.values(SCENES).every((scene) => !fits(scene, 1)), `${width} by ${height} cuts off a pond when the other one fits`);
      }
      for (const scene of Object.values(SCENES)) {
        const most = Math.sqrt(view.width * view.height * view.scale ** 2 / (scene.width * scene.height));
        assert.ok(!fits(scene, Math.floor(most) + 1), `${width} by ${height} has room for a bigger one`);
      }
    }
  }
});

test('a click lands on the pond pixel under it', () => {
  assert.deepEqual(toPond(720, 450, 1440, 900), { x: 240, y: 135 });
  assert.deepEqual(toPond(241, 181, 1440, 900), { x: 0, y: 0 });
  assert.deepEqual(toPond(0, 0, 1440, 900), { x: -120, y: -90 });
  assert.deepEqual(toPond(105, 466, 1170, 2532), { x: 0, y: 0 });
  assert.deepEqual(toPond(1064, 2065, 1170, 2532), { x: 239, y: 399 });
});

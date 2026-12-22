import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WATER, fits, zoneAt } from '../src/sim/zones.js';
import { readZones } from './zone-map.js';

const zones = readZones();

test('the map has water in the middle, rocks at the back and banks in the corners', () => {
  assert.equal(zones.cells.length, 480 * 270);
  assert.deepEqual([[240, 150], [240, 20], [40, 245], [440, 240]].map(([x, y]) => zoneAt(zones, x, y)), [WATER, 2, 1, 1]);
});

test('a swan only fits where its whole body is in the water', () => {
  assert.ok(fits(zones, 240, 150));
  for (const [x, y] of [[240, 20], [240, 56], [40, 245], [30, 150], [450, 150], [240, 245], [-5, 150], [240, 900]]) {
    assert.ok(!fits(zones, x, y), `${x}, ${y}`);
  }
});

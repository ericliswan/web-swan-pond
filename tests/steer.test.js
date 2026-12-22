import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ahead, findWay, isOpen } from '../src/sim/steer.js';
import { readZones } from './zone-map.js';

test('a swan never picks a way it cant take the first step of', () => {
  const zones = readZones();
  // right on the edge of a pixel, with rock just to the left
  const swan = { x: 417.5, y: 80.2, side: 1 };
  const pond = { zones, swans: [swan] };
  for (let x = 60; x <= 420; x += 20) {
    swan.target = { x, y: 200 };
    const way = findWay(pond, swan);
    assert.ok(way === undefined || isOpen(pond, ahead(swan, way, 0.05), swan), `towards ${x}`);
  }
});

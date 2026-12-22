import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plantSprite } from '../src/render/plant-sprite.js';

const { sprites, placed } = JSON.parse(readFileSync(new URL('../assets/sprites.json', import.meta.url)));

for (const shape of ['wide', 'tall']) test(`every plant in the ${shape} pond leans both ways in the wind and always has a frame to show`, () => {
  const plants = placed[shape].filter(({ plant }) => plant !== undefined).map((spot) => ({ ...spot, rect: sprites[spot.sprite] }));
  assert.equal(plants.length, { wide: 10, tall: 9 }[shape]);
  for (const spot of plants) {
    const seen = new Set();
    for (let time = 0; time < 120; time += 0.1) seen.add(plantSprite(spot, sprites, time).rect);
    assert.ok(!seen.has(undefined));
    assert.equal(seen.size, 5);
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the page has one canvas, with a text description', () => {
  const canvases = html.match(/<canvas[^>]*>/g) ?? [];
  assert.equal(canvases.length, 1);
  assert.match(canvases[0], /aria-label="[^"]+"/);
});

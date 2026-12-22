import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PADDLE_SPEED, createSwan, hasReached, swimTowards } from '../src/sim/swan.js';

const SECONDS = 1 / 60;

function swimUntilThere(swan, target) {
  const headings = [swan.heading];
  for (let i = 0; i < 60 * 60 && !hasReached(swan, target); i++) {
    swimTowards(swan, target, PADDLE_SPEED, SECONDS);
    if (swan.heading !== headings.at(-1)) headings.push(swan.heading);
  }
  return headings;
}

test('a swan turns around one step at a time', () => {
  for (const [target, start] of [[{ x: 0, y: 150 }, 0], [{ x: 400, y: 150 }, 4]]) {
    const headings = swimUntilThere(createSwan(200, 150, start), target);
    assert.equal(headings.length, 5);
    assert.equal(headings.at(-1), (start + 4) % 8);
    headings.slice(1).forEach((heading, i) => {
      assert.ok([1, 7].includes((heading - headings[i] + 8) % 8), `${headings}`);
    });
  }
});

test('a swan gets to any point near it without circling', () => {
  for (let heading = 0; heading < 8; heading++) {
    for (let x = 160; x <= 240; x += 5) {
      for (let y = 130; y <= 170; y += 5) {
        const swan = createSwan(200, 150, heading);
        swimUntilThere(swan, { x, y });
        assert.ok(hasReached(swan, { x, y }), `heading ${heading} to ${x}, ${y}`);
      }
    }
  }
});

test('up and down is half as fast as across', () => {
  const across = createSwan(200, 150, 0);
  const down = createSwan(200, 150, 2);
  swimTowards(across, { x: 400, y: 150 }, PADDLE_SPEED, 1);
  swimTowards(down, { x: 200, y: 260 }, PADDLE_SPEED, 1);
  assert.equal(across.x - 200, PADDLE_SPEED);
  assert.equal(down.y - 150, PADDLE_SPEED / 2);
});

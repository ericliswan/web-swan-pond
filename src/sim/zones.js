export const WATER = 0;

// past here the pond fades into the page
const EDGE = { left: 42, right: 438, bottom: 238 };
const BODY = [[-14, 0], [14, 0], [0, -4], [0, 4], [-10, -3], [10, -3], [-10, 3], [10, 3]];

export function zoneAt({ width, cells }, x, y) {
  return cells[Math.round(y) * width + Math.round(x)];
}

export function fits(zones, x, y) {
  return x >= EDGE.left && x <= EDGE.right && y <= EDGE.bottom
    && BODY.every(([dx, dy]) => zoneAt(zones, x + dx, y + dy) === WATER);
}

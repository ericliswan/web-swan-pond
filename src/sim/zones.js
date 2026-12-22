export const WATER = 0;
export const BANK = 1;
export const BLOCKED = 2;

// past here the pond fades into the page
const EDGE = { side: 42, bottom: 32 };
const BODY = [[-14, 0], [14, 0], [0, -4], [0, 4], [-10, -3], [10, -3], [-10, 3], [10, 3]];
const BANK_EDGE = { left: 40, right: 35, bottom: 24 };
const FEET = [[0, 0], [-6, 0], [6, 0], [0, -3], [0, 3]];

export function zoneAt({ width, cells }, x, y) {
  const column = Math.round(x);
  return column < 0 || column >= width ? BLOCKED : cells[Math.round(y) * width + column];
}

export function fits(zones, x, y) {
  return x >= EDGE.side && x <= zones.width - EDGE.side && y <= zones.height - EDGE.bottom
    && BODY.every(([dx, dy]) => zoneAt(zones, x + dx, y + dy) === WATER);
}

export function wades(zones, x, y) {
  return x >= BANK_EDGE.left && x <= zones.width - BANK_EDGE.right && y <= zones.height - BANK_EDGE.bottom
    && FEET.every(([dx, dy]) => zoneAt(zones, x + dx, y + dy) !== BLOCKED);
}

export function footing(zones, x, y) {
  return FEET.filter(([dx, dy]) => zoneAt(zones, x + dx, y + dy) === BANK).length / FEET.length;
}

export function stands(zones, x, y) {
  // most spots arent bank at all, so look once before checking every foot
  return zoneAt(zones, x, y) === BANK && wades(zones, x, y) && footing(zones, x, y) === 1;
}

const LASTS = 3.2;
const FIRST_RADIUS = 13;
const GROWTH = 6;
const APART = 18;
const RING_GAP = 6;

export function leaveWake(ripples, swan) {
  if (swan.paddled < swan.nextRipple) return;
  swan.nextRipple = swan.paddled + APART;
  addRipple(ripples, swan, FIRST_RADIUS);
}

export function leaveRings(ripples, swan) {
  addRipple(ripples, swan, FIRST_RADIUS);
  addRipple(ripples, swan, FIRST_RADIUS - RING_GAP);
}

export function leaveDot(ripples, droplet) {
  addRipple(ripples, droplet, 1, 0.7);
}

export function growRipples(ripples, seconds) {
  for (const ripple of ripples) {
    ripple.radius += GROWTH * seconds;
    ripple.faded += seconds / LASTS;
  }
  return ripples.filter((ripple) => ripple.faded < 1);
}

function addRipple(ripples, { x, y }, radius, faded = 0) {
  ripples.push({ x, y, radius, faded });
}

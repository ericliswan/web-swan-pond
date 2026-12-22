const LASTS = 3.2;
const FIRST_RADIUS = 13;
const GROWTH = 6;
const APART = 18;

export function leaveWake(ripples, swan) {
  if (swan.paddled < swan.nextRipple) return;
  swan.nextRipple = swan.paddled + APART;
  ripples.push({ x: swan.x, y: swan.y, radius: FIRST_RADIUS, faded: 0 });
}

export function growRipples(ripples, seconds) {
  for (const ripple of ripples) {
    ripple.radius += GROWTH * seconds;
    ripple.faded += seconds / LASTS;
  }
  return ripples.filter((ripple) => ripple.faded < 1);
}

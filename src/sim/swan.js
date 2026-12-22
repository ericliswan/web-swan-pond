export const PADDLE_SPEED = 16;
const TURN_RATE = Math.PI / 3;
const HEADING_STEP = Math.PI / 4;
// more than half a step, otherwise it flickers between 2 views
const HEADING_SLACK = Math.PI / 6;
// has to be wider than the tightest turn, otherwise it circles forever
const CLOSE_ENOUGH = 18;

export function createSwan(x, y, heading) {
  return { x, y, heading, angle: heading * HEADING_STEP, paddled: 0, nextRipple: 0 };
}

export function hasReached(swan, target) {
  return Math.hypot(target.x - swan.x, (target.y - swan.y) * 2) < CLOSE_ENOUGH;
}

export function swimTowards(swan, target, speed, seconds) {
  const wanted = Math.atan2((target.y - swan.y) * 2, target.x - swan.x);
  const most = TURN_RATE * seconds;
  swan.angle += Math.max(-most, Math.min(most, turnBetween(swan.angle, wanted)));

  const off = turnBetween(swan.heading * HEADING_STEP, swan.angle);
  if (Math.abs(off) > HEADING_SLACK) swan.heading = (swan.heading + Math.sign(off) + 8) % 8;

  swan.x += Math.cos(swan.angle) * speed * seconds;
  swan.y += Math.sin(swan.angle) * speed * seconds / 2;
  swan.paddled += speed * seconds;
}

function turnBetween(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

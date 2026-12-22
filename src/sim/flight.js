import { turnTo } from './swan.js';

const TURN_HURRY = 2;
const SPEED_UP = 60;
const TOP_SPEED = 110;
const LIFTS_AT = 45;
const CLIMB = 0.5;
// half the width of the flying sprite
const REACH = 32;

export function takeOff(swan, width) {
  const { x, y } = swan;
  Object.assign(swan, { state: 'leave', speed: 0, flown: 0, leftFrom: { x, y }, way: x < width / 2 ? 0 : Math.PI });
}

export function flyOff(swan, seconds) {
  turnTo(swan, swan.way, seconds * TURN_HURRY);
  if (Math.abs(Math.cos(swan.angle) - Math.cos(swan.way)) > 0.001 || swan.heading % 4) return;
  swan.flown += seconds;
  swan.speed = Math.min(TOP_SPEED, swan.speed + SPEED_UP * seconds);
  swan.x += Math.cos(swan.way) * swan.speed * seconds;
  swan.height += Math.max(0, swan.speed - LIFTS_AT) * CLIMB * seconds;
}

export function isInSight({ x, y, height }, width) {
  return x > -REACH && x < width + REACH && height < y;
}

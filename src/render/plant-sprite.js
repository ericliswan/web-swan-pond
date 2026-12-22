import { windAt } from './wind.js';

export function plantSprite(spot, rects, time) {
  const frame = 2 + Math.round(2 * windAt(spot.x + spot.rect.w / 2, time));
  return { ...spot, rect: rects[`plant-${spot.plant}-${frame}`] };
}

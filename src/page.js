import { nightAmount } from './clock.js';

const FORCED_TIMES = new Map([['day', 0], ['night', 1]]);
const forcedTime = FORCED_TIMES.get(new URLSearchParams(location.search).get('time'));

let shown;

export function nightNow() {
  return forcedTime ?? nightAmount(new Date());
}

export function tintPage(night) {
  if (night === shown) return;
  shown = night;
  document.documentElement.style.setProperty('--night', night);
}

tintPage(nightNow());

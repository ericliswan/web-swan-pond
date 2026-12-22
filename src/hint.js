import { fit } from './render/fit.js';
import { HEIGHT } from './render/gl.js';

const KEY = 'has-added-a-swan';
const hint = document.getElementById('hint');

function hasAddedOne() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function showHint() {
  hint.classList.toggle('shown', !hasAddedOne());
}

export function hideHint() {
  hint.classList.remove('shown');
  try {
    localStorage.setItem(KEY, 'yes');
  } catch {}
}

export function placeHint({ width, height }) {
  const { scale, top } = fit(width, height);
  const underPond = (HEIGHT * scale - top) / height * 100;
  hint.style.top = `min(${underPond}%, 100% - 2.5em)`;
}

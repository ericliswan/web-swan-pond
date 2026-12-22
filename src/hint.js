import { fit } from './render/fit.js';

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

export function placeHint(canvas) {
  const { height, scale, top } = fit(canvas.width, canvas.height);
  const underPond = (height * scale - top) / canvas.height * 100;
  hint.style.top = `min(${underPond}%, 100% - 2.5em)`;
}

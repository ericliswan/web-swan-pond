import { nightAmount } from './clock.js';
import { createContext, loadSprites, loadTexture } from './render/gl.js';
import { createIndexBuffer } from './render/index-buffer.js';
import { createLayerPass } from './render/layer-pass.js';
import { createPalettePass } from './render/palette-pass.js';
import { onResize } from './render/resize.js';
import { createSpritePass } from './render/sprite-pass.js';
import { createWaterPass } from './render/water-pass.js';

const WATER_RATE = 10;
const FORCED_TIMES = new Map([['day', 0], ['night', 1]]);

const forcedTime = FORCED_TIMES.get(new URLSearchParams(location.search).get('time'));
const canvas = document.getElementById('pond');
const gl = createContext(canvas);
const [palette, noise, sheet, foam, farBank, nearBank, frontGrass, { rects, placed }] = await Promise.all([
  loadTexture(gl, 'palette', gl.RGB8, gl.RGB),
  loadTexture(gl, 'noise', gl.R8, gl.RED),
  ...['sprites', 'foam', 'far-bank', 'near-bank', 'front-grass'].map((name) => loadTexture(gl, name, gl.R8, gl.RED)),
  loadSprites(),
]);
const scene = createIndexBuffer(gl);
const drawWater = createWaterPass(gl, noise, farBank);
const drawLayer = createLayerPass(gl);
const drawSprites = createSpritePass(gl, sheet);
const showScene = createPalettePass(gl, palette);

let waterUpdates = 0;
let nextUpdate = 0;

function updateWater() {
  scene.bind();
  drawWater(waterUpdates / WATER_RATE);
  [foam, farBank].forEach(drawLayer);
  drawSprites([...placed, { rect: rects[`swan-side-${Math.floor(waterUpdates / 2) % 4}`], x: 206, y: 138, flip: false }]);
  [nearBank, frontGrass].forEach(drawLayer);
  waterUpdates += 1;
}

function showPond() {
  showScene(scene.texture, forcedTime ?? nightAmount(new Date()));
}

function frame(now) {
  requestAnimationFrame(frame);
  if (now < nextUpdate) return;
  nextUpdate = Math.max(nextUpdate + 1000 / WATER_RATE, now);
  updateWater();
  showPond();
}

updateWater();
onResize(canvas, showPond);
requestAnimationFrame(frame);

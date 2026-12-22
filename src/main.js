import { nightAmount } from './clock.js';
import { createContext, loadSprites, loadTexture } from './render/gl.js';
import { createIndexBuffer } from './render/index-buffer.js';
import { createLayerPass } from './render/layer-pass.js';
import { createPalettePass } from './render/palette-pass.js';
import { createReflectionPass } from './render/reflection-pass.js';
import { onResize } from './render/resize.js';
import { createRipplePass } from './render/ripple-pass.js';
import { createSpritePass } from './render/sprite-pass.js';
import { swanSprite } from './render/swan-sprite.js';
import { createWaterPass } from './render/water-pass.js';
import { growRipples, leaveWake } from './sim/ripples.js';
import { PADDLE_SPEED, createSwan, hasReached, swimTowards } from './sim/swan.js';

const WATER_RATE = 10;
const LONGEST_STEP = 0.1;
const ROUTE = [{ x: 380, y: 148 }, { x: 300, y: 205 }, { x: 160, y: 200 }, { x: 130, y: 150 }, { x: 50, y: 150 }, { x: 200, y: 115 }];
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
const water = createIndexBuffer(gl);
const scene = createIndexBuffer(gl);
const drawWater = createWaterPass(gl, noise, farBank);
const drawLayer = createLayerPass(gl);
const drawReflections = createReflectionPass(gl, sheet, water.texture);
const drawRipples = createRipplePass(gl);
const drawSprites = createSpritePass(gl, sheet);
const showScene = createPalettePass(gl, palette, noise);

const swan = createSwan(200, 115, 0);
let ripples = [];
let stop = 0;
let waterUpdates = 0;
let nextUpdate = 0;
let lastFrame;

function updateWater() {
  water.bind();
  drawWater(waterUpdates / WATER_RATE);
  waterUpdates += 1;
}

function drawPond() {
  const swans = [swanSprite(swan, rects)];
  scene.bind();
  drawLayer(water.texture);
  drawReflections(swans, waterUpdates / WATER_RATE);
  drawRipples(ripples);
  [foam, farBank].forEach(drawLayer);
  drawSprites([...placed, ...swans]);
  [nearBank, frontGrass].forEach(drawLayer);
  showScene(scene.texture, forcedTime ?? nightAmount(new Date()));
}

function frame(now) {
  requestAnimationFrame(frame);
  if (now >= nextUpdate) {
    nextUpdate = Math.max(nextUpdate + 1000 / WATER_RATE, now);
    updateWater();
  }
  const seconds = Math.min((now - (lastFrame ?? now)) / 1000, LONGEST_STEP);
  lastFrame = now;
  if (hasReached(swan, ROUTE[stop])) stop = (stop + 1) % ROUTE.length;
  swimTowards(swan, ROUTE[stop], PADDLE_SPEED, seconds);
  leaveWake(ripples, swan);
  ripples = growRipples(ripples, seconds);
  drawPond();
}

updateWater();
onResize(canvas, drawPond);
requestAnimationFrame(frame);

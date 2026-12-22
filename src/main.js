import { nightAmount } from './clock.js';
import { hideHint, placeHint, showHint } from './hint.js';
import { fireflySprite } from './render/firefly-sprite.js';
import { toPond } from './render/fit.js';
import { createContext, loadSprites, loadTexture } from './render/gl.js';
import { createGrassPass } from './render/grass-pass.js';
import { createIndexBuffer } from './render/index-buffer.js';
import { createLayerPass } from './render/layer-pass.js';
import { lilySprite, petalSprite, toLily } from './render/lily-sprite.js';
import { createPalettePass } from './render/palette-pass.js';
import { plantSprite } from './render/plant-sprite.js';
import { createReflectionPass } from './render/reflection-pass.js';
import { onResize } from './render/resize.js';
import { createRipplePass } from './render/ripple-pass.js';
import { createShadowPass } from './render/shadow-pass.js';
import { createSpritePass } from './render/sprite-pass.js';
import { dropletSprite, legsSprite, shadowOf, splashSprite, swanSprite } from './render/swan-sprite.js';
import { createWaterPass } from './render/water-pass.js';
import { loadZones } from './render/zone-map.js';
import { createFireflies, moveFireflies } from './sim/fireflies.js';
import { addSwan, addSwanAnywhere, createPond, updatePond } from './sim/pond.js';
import { createRandom } from './sim/random.js';
import { fits } from './sim/zones.js';

const WATER_RATE = 10;
const LONGEST_STEP = 0.1;
const SWANS = 2;
const FORCED_TIMES = new Map([['day', 0], ['night', 1]]);

const forcedTime = FORCED_TIMES.get(new URLSearchParams(location.search).get('time'));
const canvas = document.getElementById('pond');
const gl = createContext(canvas);
const [palette, noise, sheet, foam, farBank, nearBank, frontGrass, { rects, placed }, zones] = await Promise.all([
  loadTexture(gl, 'palette', gl.RGB8, gl.RGB),
  loadTexture(gl, 'noise', gl.R8, gl.RED),
  ...['sprites', 'foam', 'far-bank', 'near-bank', 'front-grass'].map((name) => loadTexture(gl, name, gl.R8, gl.RED)),
  loadSprites(),
  loadZones(),
]);
const water = createIndexBuffer(gl);
const bank = createIndexBuffer(gl);
const scene = createIndexBuffer(gl);
const drawWater = createWaterPass(gl, noise, bank.texture);
const drawLayer = createLayerPass(gl);
const drawReflections = createReflectionPass(gl, sheet, water.texture);
const drawShadows = createShadowPass(gl);
const drawRipples = createRipplePass(gl);
const drawSprites = createSpritePass(gl, sheet);
const drawGrass = createGrassPass(gl, frontGrass);
const showScene = createPalettePass(gl, palette, noise);

const pads = placed.filter(({ sprite }) => sprite.startsWith('pad'));
const swaying = placed.filter(({ plant }) => plant !== undefined);
const pond = createPond(zones, createRandom(Date.now()), SWANS, pads.map(toLily), placed.filter(({ sprite }) => sprite === 'petal'));
const fireflies = createFireflies(createRandom(Date.now()));
let waterUpdates = 0;
let nextUpdate = 0;
let lastFrame;

function nightNow() {
  return forcedTime ?? nightAmount(new Date());
}

function updateWater() {
  const time = waterUpdates / WATER_RATE;
  bank.bind();
  drawLayer(farBank);
  drawSprites(swaying.map((spot) => plantSprite(spot, rects, time)));
  water.bind();
  drawWater(time);
  waterUpdates += 1;
}

function drawPond() {
  const byDepth = [...pond.swans, ...pond.leaving].sort((a, b) => a.y - b.y);
  const swans = byDepth.map((swan) => swanSprite(swan, rects));
  const isAfloat = (_, i) => {
    const { x, y } = byDepth[i].leftFrom ?? byDepth[i];
    return fits(zones, x, y);
  };
  const ashore = byDepth.flatMap((swan, i) => (isAfloat(swan, i) ? [] : [...(swan.flown ? [] : [legsSprite(swan, rects)]), swans[i]]));
  scene.bind();
  drawLayer(water.texture);
  drawReflections(swans, waterUpdates / WATER_RATE);
  drawShadows(byDepth.map(shadowOf), water.texture);
  drawRipples(pond.ripples);
  [foam, bank.texture].forEach(drawLayer);
  const splashes = pond.splashes.map((splash) => splashSprite(splash, rects));
  const droplets = pond.droplets.map((droplet) => dropletSprite(droplet, rects));
  const plants = [
    ...placed.filter(({ pad }) => pad !== undefined).map((plant) => lilySprite(plant, pond.lilies[plant.pad])),
    ...pond.petals.map((petal) => petalSprite(petal, rects)),
  ];
  drawSprites([...plants, ...swans.filter(isAfloat), ...splashes, ...droplets].sort((a, b) => a.depth - b.depth));
  drawLayer(nearBank);
  drawShadows(byDepth.filter((swan, i) => !isAfloat(swan, i)).map(shadowOf), nearBank);
  drawSprites(ashore);
  drawGrass(waterUpdates / WATER_RATE);
  const night = nightNow();
  const out = fireflies.slice(0, Math.round(fireflies.length * night));
  drawSprites(out.filter(({ glow }) => glow > 0).map((firefly) => fireflySprite(firefly, rects)));
  showScene(scene.texture, night);
}

function frame(now) {
  requestAnimationFrame(frame);
  if (now >= nextUpdate) {
    nextUpdate = Math.max(nextUpdate + 1000 / WATER_RATE, now);
    updateWater();
  }
  const seconds = Math.min((now - (lastFrame ?? now)) / 1000, LONGEST_STEP);
  lastFrame = now;
  updatePond(pond, seconds, nightNow());
  moveFireflies(fireflies, seconds);
  drawPond();
}

canvas.addEventListener('click', ({ clientX, clientY }) => {
  const { left, top, width, height } = canvas.getBoundingClientRect();
  const x = (clientX - left) * canvas.width / width;
  const y = (clientY - top) * canvas.height / height;
  if (addSwan(pond, toPond(x, y, canvas.width, canvas.height))) hideHint();
});

window.addEventListener('keydown', ({ key, repeat, ctrlKey, altKey, metaKey }) => {
  if (![' ', 'Enter'].includes(key) || repeat || ctrlKey || altKey || metaKey) return;
  if (addSwanAnywhere(pond)) hideHint();
});

updateWater();
onResize(canvas, () => {
  drawPond();
  placeHint(canvas);
});
showHint();
requestAnimationFrame(frame);

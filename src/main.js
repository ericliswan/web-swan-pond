import { nightAmount } from './clock.js';
import { hideHint, placeHint, showHint } from './hint.js';
import { fireflySprite } from './render/firefly-sprite.js';
import { SCENES, fit, toPond } from './render/fit.js';
import { createContext, loadSprites, loadTexture } from './render/gl.js';
import { createGrassPass } from './render/grass-pass.js';
import { createLayerPass } from './render/layer-pass.js';
import { lilySprite, petalSprite, toLily } from './render/lily-sprite.js';
import { createPalettePass } from './render/palette-pass.js';
import { plantSprite } from './render/plant-sprite.js';
import { createReflectionPass } from './render/reflection-pass.js';
import { onResize } from './render/resize.js';
import { createRipplePass } from './render/ripple-pass.js';
import { loadScene } from './render/scene.js';
import { createShadowPass } from './render/shadow-pass.js';
import { createSpritePass } from './render/sprite-pass.js';
import { dropletSprite, legsSprite, shadowOf, splashSprite, swanSprite } from './render/swan-sprite.js';
import { createWaterPass } from './render/water-pass.js';
import { createFireflies, moveFireflies } from './sim/fireflies.js';
import { addSwan, addSwanAnywhere, createPond, updatePond } from './sim/pond.js';
import { createRandom } from './sim/random.js';
import { fits } from './sim/zones.js';
import { showStill } from './still.js';

const WATER_RATE = 10;
const CALM_WATER_RATE = 2;
const LONGEST_STEP = 0.1;
const SWANS = 2;
const FORCED_TIMES = new Map([['day', 0], ['night', 1]]);

const forcedTime = FORCED_TIMES.get(new URLSearchParams(location.search).get('time'));
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.getElementById('pond');
const gl = createContext(canvas);
if (!gl) {
  showStill(canvas, nightNow);
  throw new Error('This browser has no WebGL2, so the pond is a still picture.');
}
const [palette, noise, sheet, { rects, placed }, ...scenes] = await Promise.all([
  loadTexture(gl, 'palette', gl.RGB8, gl.RGB),
  loadTexture(gl, 'noise', gl.R8, gl.RED),
  loadTexture(gl, 'sprites', gl.R8, gl.RED),
  loadSprites(),
  ...Object.keys(SCENES).map((shape) => loadScene(gl, shape)),
]);
const drawWater = createWaterPass(gl, noise);
const drawLayer = createLayerPass(gl);
const drawReflections = createReflectionPass(gl, sheet);
const drawShadows = createShadowPass(gl);
const drawRipples = createRipplePass(gl);
const drawSprites = createSpritePass(gl, sheet);
const drawGrass = createGrassPass(gl);
const showScene = createPalettePass(gl, palette, noise);

let scene;
let pond;
let fireflies;
let waterUpdates = 0;
let windTime = 0;
let nextUpdate = 0;
let lastFrame;

function nightNow() {
  return forcedTime ?? nightAmount(new Date());
}

function show(shape) {
  scene = scenes.find((one) => one.shape === shape);
  const pads = placed[shape].filter(({ sprite }) => sprite.includes('pad'));
  const petals = placed[shape].filter(({ sprite }) => sprite === 'petal');
  const before = pond?.swans ?? [];
  pond = createPond(scene.zones, createRandom(Date.now()), before.length || SWANS, pads.map(toLily), petals);
  before.forEach(({ black }, i) => Object.assign(pond.swans[i], { black }));
  fireflies = createFireflies(createRandom(Date.now()), scene.zones);
  updateWater();
}

function updateWater() {
  const { water, bank, farBank } = scene;
  const time = waterUpdates / WATER_RATE;
  if (!lessMotion.matches) windTime = time;
  bank.bind();
  drawLayer(farBank);
  drawSprites(placed[scene.shape].filter(({ plant }) => plant).map((spot) => plantSprite(spot, rects, windTime)));
  water.bind();
  drawWater(time, bank.texture);
  waterUpdates += 1;
}

function drawPond() {
  const { zones, water, bank, picture, foam, nearBank, frontGrass } = scene;
  const byDepth = [...pond.swans, ...pond.leaving].sort((a, b) => a.y - b.y);
  const swans = byDepth.map((swan) => swanSprite(swan, rects));
  const isAfloat = (_, i) => {
    const { x, y } = byDepth[i].leftFrom ?? byDepth[i];
    return fits(zones, x, y);
  };
  const ashore = byDepth.flatMap((swan, i) => (isAfloat(swan, i) ? [] : [...(swan.flown ? [] : [legsSprite(swan, rects)]), swans[i]]));
  picture.bind();
  drawLayer(water.texture);
  drawReflections(swans, waterUpdates / WATER_RATE, water.texture);
  drawShadows(byDepth.map(shadowOf), water.texture);
  drawRipples(pond.ripples);
  [foam, bank.texture].forEach(drawLayer);
  const splashes = pond.splashes.map((splash) => splashSprite(splash, rects));
  const droplets = pond.droplets.map((droplet) => dropletSprite(droplet, rects));
  const lilies = lessMotion.matches ? pond.lilies.map((lily) => ({ ...lily, bob: 0 })) : pond.lilies;
  const plants = [
    ...placed[scene.shape].filter(({ pad }) => pad !== undefined).map((plant) => lilySprite(plant, lilies[plant.pad])),
    ...pond.petals.map((petal) => petalSprite(petal, rects)),
  ];
  drawSprites([...plants, ...swans.filter(isAfloat), ...splashes, ...droplets].sort((a, b) => a.depth - b.depth));
  drawLayer(nearBank);
  drawShadows(byDepth.filter((swan, i) => !isAfloat(swan, i)).map(shadowOf), nearBank);
  drawSprites(ashore);
  drawGrass(frontGrass, windTime);
  const night = nightNow();
  const out = fireflies.slice(0, Math.round(fireflies.length * night));
  drawSprites(out.filter(({ glow }) => glow > 0).map((firefly) => fireflySprite(firefly, rects)));
  showScene(picture.texture, night);
}

function frame(now) {
  requestAnimationFrame(frame);
  if (now >= nextUpdate) {
    nextUpdate = Math.max(nextUpdate + 1000 / (lessMotion.matches ? CALM_WATER_RATE : WATER_RATE), now);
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

show(fit(canvas.width, canvas.height).shape);
onResize(canvas, () => {
  const { shape } = fit(canvas.width, canvas.height);
  if (shape !== scene.shape) show(shape);
  drawPond();
  placeHint(canvas);
});
showHint();
requestAnimationFrame(frame);

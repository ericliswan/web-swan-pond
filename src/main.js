import { createContext, loadTexture } from './render/gl.js';
import { createIndexBuffer } from './render/index-buffer.js';
import { createLayerPass } from './render/layer-pass.js';
import { createPalettePass } from './render/palette-pass.js';
import { onResize } from './render/resize.js';
import { createWaterPass } from './render/water-pass.js';

const LAYERS = ['far-bank', 'near-bank', 'front-grass'];

const canvas = document.getElementById('pond');
const gl = createContext(canvas);
const [palette, noise, ...layers] = await Promise.all([
  loadTexture(gl, 'palette', gl.RGB8, gl.RGB),
  loadTexture(gl, 'noise', gl.R8, gl.RED),
  ...LAYERS.map((name) => loadTexture(gl, name, gl.R8, gl.RED)),
]);
const scene = createIndexBuffer(gl);
const drawWater = createWaterPass(gl, noise);
const drawLayer = createLayerPass(gl);
const showScene = createPalettePass(gl, palette);

scene.bind();
drawWater();
layers.forEach(drawLayer);
onResize(canvas, () => showScene(scene.texture));

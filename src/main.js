import { createContext, loadTexture } from './render/gl.js';
import { createIndexBuffer } from './render/index-buffer.js';
import { createLayerPass } from './render/layer-pass.js';
import { createPalettePass } from './render/palette-pass.js';

const WATER = 3;
const LAYERS = ['far-bank', 'near-bank', 'front-grass'];

const canvas = document.getElementById('pond');
canvas.width = canvas.clientWidth;
canvas.height = canvas.clientHeight;

const gl = createContext(canvas);
const [palette, ...layers] = await Promise.all([
  loadTexture(gl, 'palette', gl.RGB8, gl.RGB),
  ...LAYERS.map((name) => loadTexture(gl, name, gl.R8, gl.RED)),
]);
const scene = createIndexBuffer(gl);
const drawLayer = createLayerPass(gl);
const showScene = createPalettePass(gl, palette);

scene.clear(WATER);
layers.forEach(drawLayer);
showScene(scene.texture);

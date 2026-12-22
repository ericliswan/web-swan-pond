import { createContext, loadTexture } from './render/gl.js';
import { createIndexBuffer } from './render/index-buffer.js';
import { createPalettePass } from './render/palette-pass.js';

const WATER = 3;

const canvas = document.getElementById('pond');
canvas.width = canvas.clientWidth;
canvas.height = canvas.clientHeight;

const gl = createContext(canvas);
const scene = createIndexBuffer(gl);
const showScene = createPalettePass(gl, await loadTexture(gl, 'palette', gl.RGB8, gl.RGB));

scene.clear(WATER);
showScene(scene.texture);

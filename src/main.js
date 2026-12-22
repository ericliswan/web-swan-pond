import { createContext } from './render/gl.js';
import { createIndexBuffer } from './render/index-buffer.js';

const WATER = 3;

const gl = createContext(document.getElementById('pond'));
const scene = createIndexBuffer(gl);
scene.clear(WATER);

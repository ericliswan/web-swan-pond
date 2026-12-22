import { SCENES } from './fit.js';
import { loadTexture } from './gl.js';
import { createIndexBuffer } from './index-buffer.js';
import { loadZones } from './zone-map.js';

export async function loadScene(gl, shape) {
  const { width, height } = SCENES[shape];
  const [foam, farBank, nearBank, frontGrass, zones] = await Promise.all([
    ...['foam', 'far-bank', 'near-bank', 'front-grass'].map((name) => loadTexture(gl, `${shape}/${name}`, gl.R8, gl.RED)),
    loadZones(shape),
  ]);
  const [water, bank, picture] = Array.from({ length: 3 }, () => createIndexBuffer(gl, width, height));
  return { shape, foam, farBank, nearBank, frontGrass, zones, water, bank, picture };
}

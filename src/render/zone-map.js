import { loadImage } from './gl.js';

export async function loadZones(shape) {
  const image = await loadImage(`${shape}/zones`);
  const { width, height } = image;
  const context = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  // firefox changes a few channels in private windows, so go with what 2 of the 3 say
  const cells = Uint8Array.from({ length: width * height }, (_, i) => {
    const [r, g, b] = data.subarray(i * 4);
    return (r & g) | (g & b) | (r & b);
  });
  return { width, height, cells };
}

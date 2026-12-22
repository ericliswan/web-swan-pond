import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

export function readZones(shape = 'wide') {
  const png = readFileSync(new URL(`../assets/${shape}/zones.png`, import.meta.url));
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const packed = [];
  for (let at = 8; at < png.length; at += png.readUInt32BE(at) + 12) {
    if (png.toString('latin1', at + 4, at + 8) === 'IDAT') packed.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  }
  const rows = inflateSync(Buffer.concat(packed));
  const cells = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const filter = rows[y * (width + 1)];
    for (let x = 0; x < width; x++) {
      const left = x && cells[y * width + x - 1];
      const up = y && cells[(y - 1) * width + x];
      const corner = x && y && cells[(y - 1) * width + x - 1];
      const nearest = [left, up, corner].sort((a, b) => Math.abs(left + up - corner - a) - Math.abs(left + up - corner - b))[0];
      cells[y * width + x] = rows[y * (width + 1) + x + 1] + [0, left, up, (left + up) >> 1, nearest][filter];
    }
  }
  return { width, height, cells };
}

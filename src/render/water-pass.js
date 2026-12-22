import { WIDTH, createProgram } from './gl.js';

export function createWaterPass(gl, noise) {
  const program = createProgram(gl, `
uniform sampler2D noise;
out vec4 index;

const int DEEP = 1;
const int W1 = 2;
const int W2 = 3;
const int W3 = 4;
const int W4 = 5;

// which 128px tile of noise.png to read, same order as art/export.py
const int BASE = 0;

float cell(ivec2 p, int tile) {
  return texelFetch(noise, (p & 127) + ivec2(0, tile * 128), 0).r;
}

float smoothNoise(vec2 p, int tile) {
  ivec2 i = ivec2(floor(p));
  vec2 f = smoothstep(0.0, 1.0, fract(p));
  return mix(
    mix(cell(i, tile), cell(i + ivec2(1, 0), tile), f.x),
    mix(cell(i + ivec2(0, 1), tile), cell(i + ivec2(1, 1), tile), f.x),
    f.y);
}

float layeredNoise(vec2 p, int tile, int layers) {
  float sum = 0.0;
  float total = 0.0;
  float weight = 0.5;
  for (int k = 0; k < layers; k++) {
    sum += weight * smoothNoise(p * float(1 << k), tile + k);
    total += weight;
    weight *= 0.5;
  }
  return sum / total;
}

int baseTone(float y, vec2 uv) {
  float tone = layeredNoise(uv * vec2(0.75, 2.0), BASE, 3) + (y - 120.0) / 900.0;
  if (tone < 0.33) return DEEP;
  if (tone < 0.40) return W1;
  if (tone > 0.63) return W4;
  if (tone > 0.53) return W3;
  return W2;
}

void main() {
  vec2 pixel = floor(gl_FragCoord.xy);
  float depth = (pixel.y + 70.0) / 200.0;
  vec2 uv = vec2((pixel.x - ${WIDTH / 2}.0) / depth / 46.0, log(depth) * 7.6);
  index = vec4(float(baseTone(pixel.y, uv)) / 255.0);
}`);

  return () => {
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

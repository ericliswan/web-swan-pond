import { createProgram } from './gl.js';
import { SMOOTH_NOISE } from './noise.js';

export function createWaterPass(gl, noise) {
  const program = createProgram(gl, `${SMOOTH_NOISE}
uniform sampler2D bank;
uniform float time;
out vec4 index;

const int ABYSS = 0;
const int DEEP = 1;
const int W1 = 2;
const int W2 = 3;
const int W3 = 4;
const int W4 = 5;

// which 128px tile of noise.png to read, same order as art/export.py
const int BASE = 0;
const int BEND = 9;
const int EDGE = 10;

// water tone for each bank colour, palette numbers 8 to 22
const int REFLECTED[15] = int[](
  ABYSS, ABYSS, DEEP, W1, W2,
  DEEP, W1, W2, W2,
  ABYSS, ABYSS, DEEP, W1, W2, W2);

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

float depthAt(vec2 pixel) {
  return (pixel.y + 70.0) / 200.0;
}

vec2 pondAt(vec2 pixel) {
  float depth = depthAt(pixel);
  return vec2((pixel.x - float(textureSize(bank, 0).x) / 2.0) / depth / 46.0, log(depth) * 7.6);
}

int openWater(float tone) {
  if (tone < 0.33) return DEEP;
  if (tone < 0.40) return W1;
  if (tone > 0.63) return W4;
  if (tone > 0.53) return W3;
  return W2;
}

// every wave in the pond comes from this, 1 whole number for each crest
float waves(vec2 pixel) {
  vec2 pond = pondAt(pixel);
  return pond.y * 1.3 - pond.x * 0.12 - time * 0.22 + 1.6 * smoothNoise(pond * vec2(0.45, 0.6) + vec2(time * 0.03, 0.0), BEND);
}

float shoreAt(float x) {
  return floor(58.0 + 16.0 * pow(abs(x - 225.0) / 240.0, 2.0) + 5.0 * sin(x / 37.0) + 3.0 * sin(x / 13.0 + 1.0));
}

// the far bank upside down, squashed to 70% by skipping rows, or -1 for open water
int reflection(vec2 pixel) {
  float below = pixel.y - shoreAt(pixel.x);
  if (below > 46.0) return -1;
  float sway = sin(6.2832 * waves(pixel) * 2.0);
  float x = clamp(pixel.x + round(sway * clamp(below / 10.0, 0.0, 2.0)), 0.0, float(textureSize(bank, 0).x - 1));
  float shore = shoreAt(x);
  below = pixel.y - shore;
  float end = mix(12.0, 46.0, layeredNoise(pixel / vec2(11.0, 1.6) + vec2(time * 0.2, 0.0), EDGE, 2));
  if (below > end) return -1;

  ivec2 source = ivec2(int(x) / 3 * 3 + 1, max(shore - floor(below / 0.7) - 1.0, 0.0));
  int seen = int(texelFetch(bank, source, 0).r * 255.0 + 0.5);
  int tone = seen < 8 || seen > 22 ? DEEP : REFLECTED[seen - 8];
  return below > end * 0.6 ? max(tone, DEEP) : tone;
}

void main() {
  vec2 pixel = floor(gl_FragCoord.xy);
  float swell = 0.035 * sin(6.2832 * waves(pixel));
  float base = layeredNoise(pondAt(pixel) * vec2(0.75, 2.0) + vec2(time * 0.04, 0.0), BASE, 3) + swell;
  int tone = openWater(base + (pixel.y - 120.0) * 0.3 / float(textureSize(bank, 0).y) - 0.14 * (1.0 - smoothstep(60.0, 130.0, pixel.y)));
  int mirrored = reflection(pixel);
  if (mirrored >= 0) tone = mirrored;
  index = vec4(float(tone) / 255.0);
}`);

  const time = gl.getUniformLocation(program, 'time');

  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, 'bank'), 1);

  return (seconds, bank) => {
    gl.useProgram(program);
    gl.uniform1f(time, seconds);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, bank);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

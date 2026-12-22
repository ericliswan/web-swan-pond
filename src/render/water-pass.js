import { WIDTH, createProgram } from './gl.js';

export function createWaterPass(gl, noise, bank) {
  const program = createProgram(gl, `
uniform sampler2D noise;
uniform sampler2D bank;
uniform float time;
out vec4 index;

const int ABYSS = 0;
const int DEEP = 1;
const int W1 = 2;
const int W2 = 3;
const int W3 = 4;
const int W4 = 5;
const int LINE1 = 6;
const int LINE2 = 7;

const int UNDER = -1;
const int FAINT = 1;

// which 128px tile of noise.png to read, same order as art/export.py
const int BASE = 0;
const int PATCHES = 3;
const int GLINT_X = 5;
const int GLINT_Y = 6;
const int CHANCE = 7;
const int SIZE = 8;
const int START = 9;
const int BEND = 9;
const int WOBBLE = 9;
const int SPEED = 10;
const int EDGE = 10;

const vec2 GLINT_CELLS = vec2(1.3, 2.9);

// water tone for each bank colour, palette numbers 8 to 22
const int REFLECTED[15] = int[](
  ABYSS, ABYSS, DEEP, W1, W2,
  DEEP, W1, W2, W2,
  ABYSS, ABYSS, DEEP, W1, W2, W2);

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

float depthAt(vec2 pixel) {
  return (pixel.y + 70.0) / 200.0;
}

vec2 pondAt(vec2 pixel) {
  float depth = depthAt(pixel);
  return vec2((pixel.x - ${WIDTH / 2}.0) / depth / 46.0, log(depth) * 7.6);
}

int openWater(float tone) {
  if (tone < 0.33) return DEEP;
  if (tone < 0.40) return W1;
  if (tone > 0.63) return W4;
  if (tone > 0.53) return W3;
  return W2;
}

vec2 pixelAt(vec2 pond) {
  float depth = exp(pond.y / 7.6);
  return vec2(pond.x * depth * 46.0 + ${WIDTH / 2}.0, depth * 200.0 - 70.0);
}

// flat dashes of light that grow, split in the middle and go, 1 at a time in each cell
// 0 for none, FAINT, LINE1, LINE2, or UNDER for the dark edge below a dash
int glint(vec2 pixel) {
  int found = 0;
  ivec2 home = ivec2(floor(pondAt(pixel) * GLINT_CELLS));
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      ivec2 c = home + ivec2(x, y);
      float life = time / mix(2.5, 4.5, cell(c, SPEED)) + cell(c, START);
      float age = fract(life);
      ivec2 seed = c + int(life) * ivec2(37, 17);
      vec2 pond = (vec2(c) + vec2(cell(seed, GLINT_X), cell(seed, GLINT_Y))) / GLINT_CELLS;
      float patches = smoothstep(0.45, 0.62, layeredNoise(pond * vec2(0.5, 0.8) + floor(life) * 0.06, PATCHES, 2));
      float chance = cell(seed, CHANCE);
      if (chance > 0.25 + 0.5 * patches) continue;

      vec2 away = pixel - floor(pixelAt(pond));
      float reach = mix(3.0, 15.0, pow(cell(seed, SIZE), 2.0)) * depthAt(pixel) * smoothstep(0.0, 0.3, age);
      float along = abs(away.x) / reach;
      float gap = smoothstep(0.5, 1.0, age);
      // stop before the ends shrink to single pixels
      if (along > 1.0 || along < gap || reach * (1.0 - gap) < 2.0) continue;

      float bend = reach < 6.0 || along < 0.6 ? 0.0 : cell(seed, BEND) < 0.5 ? 1.0 : -1.0;
      if (away.y == bend) {
        found = max(found, chance > 0.6 * patches ? FAINT : along < 0.5 ? LINE2 : LINE1);
      } else if (away.y == bend + 1.0 && found == 0) {
        found = UNDER;
      }
    }
  }
  return found;
}

float shoreAt(float x) {
  return floor(58.0 + 16.0 * pow(abs(x - 225.0) / 240.0, 2.0) + 5.0 * sin(x / 37.0) + 3.0 * sin(x / 13.0 + 1.0));
}

// the far bank upside down, squashed to 70% by skipping rows, or -1 for open water
int reflection(vec2 pixel) {
  float below = pixel.y - shoreAt(pixel.x);
  if (below > 46.0) return -1;
  float sway = sin(pixel.y * 1.1 + time * 1.3 + 4.0 * smoothNoise(vec2(pixel.y / 3.0, time * 0.3), WOBBLE));
  float x = clamp(pixel.x + round(sway * clamp(below / 10.0, 0.0, 2.0)), 0.0, ${WIDTH - 1}.0);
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
  float base = layeredNoise(pondAt(pixel) * vec2(0.75, 2.0), BASE, 3);
  int tone = openWater(base + (pixel.y - 120.0) / 900.0 - 0.14 * (1.0 - smoothstep(60.0, 130.0, pixel.y)));
  int mirrored = reflection(pixel);
  if (mirrored >= 0) tone = mirrored;

  int light = glint(pixel);
  if (light == UNDER) tone = max(tone - 1, ABYSS);
  if (light == FAINT) tone = min(tone + 1, W4);
  if (light >= LINE1) tone = mirrored >= 0 ? tone + 2 : light;
  index = vec4(float(tone) / 255.0);
}`);

  const time = gl.getUniformLocation(program, 'time');

  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, 'bank'), 1);

  return (seconds) => {
    gl.useProgram(program);
    gl.uniform1f(time, seconds);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, bank);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

import { WIDTH, createProgram } from './gl.js';

export function createWaterPass(gl, noise) {
  const program = createProgram(gl, `
uniform sampler2D noise;
uniform float time;
out vec4 index;

const int DEEP = 1;
const int W1 = 2;
const int W2 = 3;
const int W3 = 4;
const int W4 = 5;
const int LINE1 = 6;
const int LINE2 = 7;

// which 128px tile of noise.png to read, same order as art/export.py
const int BASE = 0;
const int WARP_X = 3;
const int WARP_Y = 5;
const int THICKNESS = 7;
const int START_ANGLE = 9;
const int SPEED = 10;
const int CELL_POINTS = 13;

const vec2 CELL_SCALE = vec2(0.9, 1.6);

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

float cellAngle(ivec2 c) {
  return cell(c, START_ANGLE) * 6.2832 + time * mix(0.35, 0.7, cell(c, SPEED));
}

// circles slowly but never leaves its cell, lightLine only looks 1 cell away
vec2 cellPoint(ivec2 c) {
  ivec2 at = (c & 63) + ivec2(0, CELL_POINTS * 128);
  vec2 centre = vec2(texelFetch(noise, at, 0).r, texelFetch(noise, at + ivec2(64, 0), 0).r);
  float angle = cellAngle(c);
  return mix(vec2(0.2), vec2(0.8), centre) + 0.2 * vec2(cos(angle), sin(angle));
}

float depthAt(vec2 pixel) {
  return (pixel.y + 70.0) / 200.0;
}

vec2 pondAt(vec2 pixel) {
  float depth = depthAt(pixel);
  return vec2((pixel.x - ${WIDTH / 2}.0) / depth / 46.0, log(depth) * 7.6);
}

int baseTone(vec2 pixel) {
  float tone = layeredNoise(pondAt(pixel) * vec2(0.75, 2.0), BASE, 3) + (pixel.y - 120.0) / 900.0;
  if (tone < 0.33) return DEEP;
  if (tone < 0.40) return W1;
  if (tone > 0.63) return W4;
  if (tone > 0.53) return W3;
  return W2;
}

// 0 for no line, otherwise LINE1 or the brighter LINE2 in its middle
int lightLine(vec2 pixel) {
  vec2 pond = pondAt(pixel);
  vec2 warp = vec2(layeredNoise(pond * 1.2, WARP_X, 2), layeredNoise(pond * 1.2, WARP_Y, 2)) - 0.5;
  vec2 p = pond * CELL_SCALE + warp * vec2(1.2, 1.7);

  ivec2 home = ivec2(floor(p));
  ivec2 cells[3];
  vec2 away[3];
  vec3 d = vec3(9.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      ivec2 c = home + ivec2(x, y);
      vec2 v = p - vec2(c) - cellPoint(c);
      float l = length(v);
      if (l < d.x) {
        d = vec3(l, d.xy);
        cells[1] = cells[0]; away[1] = away[0];
        cells[0] = c; away[0] = v;
      } else if (l < d.y) {
        d = vec3(d.x, l, d.y);
        cells[1] = c; away[1] = v;
      } else if (l < d.z) {
        d.z = l;
      }
    }
  }

  vec2 slope = away[1] / d.y - away[0] / d.x;
  vec2 across = vec2(dot(slope, dFdx(p)), dot(slope, dFdy(p)));
  float pixelsAway = (d.y - d.x) / length(across);
  float flatness = abs(across.y) / length(across);

  float fade = 0.5 + 0.5 * sin((cellAngle(cells[0]) + cellAngle(cells[1])) * 0.5);
  float patches = layeredNoise(pond * vec2(0.8, 0.9), THICKNESS, 2);
  float width = 1.5
    // thin out where 3 cells meet, otherwise the lines join up and look like branches
    * smoothstep(0.0, 0.25, d.z - d.y)
    * smoothstep(0.05, 0.6, fade)
    * smoothstep(0.3, 0.6, patches)
    * smoothstep(0.1, 0.8, flatness);
  if (width < 0.5 || pixelsAway > width) return 0;
  return pixelsAway < width - 1.0 ? LINE2 : LINE1;
}

void main() {
  vec2 pixel = floor(gl_FragCoord.xy);
  int tone = baseTone(pixel);
  int line = lightLine(pixel);
  int lineAbove = lightLine(pixel - vec2(1.0, 2.0));
  if (line > 0) tone = line;
  else if (lineAbove > 0) tone -= 1;
  index = vec4(float(tone) / 255.0);
}`);

  const time = gl.getUniformLocation(program, 'time');

  return (seconds) => {
    gl.useProgram(program);
    gl.uniform1f(time, seconds);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

import { createProgram } from './gl.js';
import { BELOW } from './swan-sprite.js';

const SQUASH = 0.62;
const SWAY = 4;

export function createReflectionPass(gl, sheet) {
  const program = createProgram(gl, `
uniform sampler2D sheet;
uniform sampler2D water;
uniform ivec4 source;
uniform ivec2 corner;
uniform bool flip;
uniform float time;
out vec4 index;

const int W1 = 2;
const int W4 = 5;
const int LINE1 = 6;
const int S1 = 32;
const int OH = 37;

int read(sampler2D image, ivec2 pixel) {
  return int(texelFetch(image, pixel, 0).r * 255.0 + 0.5);
}

void main() {
  ivec2 spot = ivec2(gl_FragCoord.xy);
  ivec2 pixel = spot - corner;
  float below = float(pixel.y);
  if (below > 3.0 && sin(float(spot.y) * 1.9 - time * 2.8) > 1.2 - below * 0.035) discard;

  // 2 rows at a time, single rows look like static
  float sway = sin(float(spot.y / 2) * 1.1 - time * 2.8) * (0.4 + below * 0.13);
  pixel.x += int(round(sway));
  if (pixel.x < 0 || pixel.x >= source.z) discard;
  if (flip) pixel.x = source.z - 1 - pixel.x;

  int seen = read(sheet, source.xy + ivec2(pixel.x, source.w - ${BELOW + 1} - int(below / ${SQUASH})));
  if (seen == 255) discard;
  int tone = W1;
  if (seen >= S1 && seen <= OH) tone = pixel.y >= 6 && read(water, spot) < W4 ? W4 : LINE1;
  index = vec4(float(tone) / 255.0);
}`);
  const source = gl.getUniformLocation(program, 'source');
  const corner = gl.getUniformLocation(program, 'corner');
  const mirrored = gl.getUniformLocation(program, 'flip');
  const time = gl.getUniformLocation(program, 'time');

  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, 'water'), 1);

  return (sprites, seconds, water) => {
    gl.useProgram(program);
    gl.uniform1f(time, seconds);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sheet);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, water);
    gl.enable(gl.SCISSOR_TEST);
    for (const { rect, x, y, rise, flip } of sprites) {
      const left = Math.round(x);
      const top = Math.round(y) + rect.h - BELOW + 1 + rise * 2;
      gl.scissor(left - SWAY, top, rect.w + SWAY * 2, Math.floor((rect.h - BELOW) * SQUASH));
      gl.uniform4i(source, rect.x, rect.y, rect.w, rect.h);
      gl.uniform2i(corner, left, top);
      gl.uniform1i(mirrored, flip);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.SCISSOR_TEST);
  };
}

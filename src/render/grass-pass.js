import { createProgram } from './gl.js';
import { WIND } from './wind.js';

export function createGrassPass(gl) {
  const program = createProgram(gl, `${WIND}
uniform sampler2D grass;
uniform float time;
out vec4 index;

void main() {
  ivec2 pixel = ivec2(gl_FragCoord.xy);
  ivec2 size = textureSize(grass, 0);
  float height = float(size.y - pixel.y) / 90.0;
  int lean = int(round(5.0 * height * height * windAt(float(pixel.x), time)));
  index = texelFetch(grass, ivec2(clamp(pixel.x - lean, 0, size.x - 1), pixel.y), 0);
  if (index.r == 1.0) discard;
}`);
  const time = gl.getUniformLocation(program, 'time');

  return (grass, seconds) => {
    gl.useProgram(program);
    gl.uniform1f(time, seconds);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, grass);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

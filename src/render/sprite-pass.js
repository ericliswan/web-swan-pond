import { WIDTH, HEIGHT, createProgram } from './gl.js';

export function createSpritePass(gl, sheet) {
  const program = createProgram(gl, `
uniform sampler2D sheet;
uniform ivec4 source;
uniform ivec2 corner;
uniform bool flip;
out vec4 index;

void main() {
  ivec2 pixel = ivec2(gl_FragCoord.xy) - corner;
  if (flip) pixel.x = source.z - 1 - pixel.x;
  index = texelFetch(sheet, source.xy + pixel, 0);
  if (index.r == 1.0) discard;
}`);
  const source = gl.getUniformLocation(program, 'source');
  const corner = gl.getUniformLocation(program, 'corner');
  const mirrored = gl.getUniformLocation(program, 'flip');

  return (sprites) => {
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sheet);
    for (const { rect, x, y, flip } of sprites) {
      const left = Math.round(x);
      const top = Math.round(y);
      gl.viewport(left, top, rect.w, rect.h);
      gl.uniform4i(source, rect.x, rect.y, rect.w, rect.h);
      gl.uniform2i(corner, left, top);
      gl.uniform1i(mirrored, flip);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.viewport(0, 0, WIDTH, HEIGHT);
  };
}

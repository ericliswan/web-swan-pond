import { createProgram } from './gl.js';

export function createLayerPass(gl) {
  const program = createProgram(gl, `
uniform sampler2D layer;
out vec4 index;

void main() {
  index = texelFetch(layer, ivec2(gl_FragCoord.xy), 0);
  if (index.r == 1.0) discard;
}`);

  return (layer) => {
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, layer);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

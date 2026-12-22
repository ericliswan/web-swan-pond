import { createProgram } from './gl.js';

export function createPalettePass(gl, palette) {
  const program = createProgram(gl, `
uniform sampler2D scene;
uniform sampler2D palette;
uniform int canvasHeight;
out vec4 colour;

void main() {
  ivec2 pixel = ivec2(gl_FragCoord.x, canvasHeight - 1 - int(gl_FragCoord.y));
  int index = int(texelFetch(scene, pixel, 0).r * 255.0 + 0.5);
  colour = texelFetch(palette, ivec2(index, 0), 0);
}`);
  const canvasHeight = gl.getUniformLocation(program, 'canvasHeight');
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, 'palette'), 1);

  return (scene) => {
    const { width, height } = gl.canvas;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(program);
    gl.uniform1i(canvasHeight, height);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, palette);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

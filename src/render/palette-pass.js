import { fit } from './fit.js';
import { createProgram } from './gl.js';

export function createPalettePass(gl, palette) {
  const program = createProgram(gl, `
uniform sampler2D scene;
uniform sampler2D palette;
uniform float night;
uniform int canvasHeight;
uniform int scale;
uniform ivec2 crop;
out vec4 colour;

void main() {
  ivec2 pixel = ivec2(gl_FragCoord.x, canvasHeight - 1 - int(gl_FragCoord.y));
  int index = int(texelFetch(scene, (pixel + crop) / scale, 0).r * 255.0 + 0.5);
  colour = mix(texelFetch(palette, ivec2(index, 0), 0), texelFetch(palette, ivec2(index, 1), 0), night);
}`);
  const night = gl.getUniformLocation(program, 'night');
  const canvasHeight = gl.getUniformLocation(program, 'canvasHeight');
  const scale = gl.getUniformLocation(program, 'scale');
  const crop = gl.getUniformLocation(program, 'crop');
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, 'palette'), 1);

  return (scene, amount) => {
    const { width, height } = gl.canvas;
    const view = fit(width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(program);
    gl.uniform1f(night, amount);
    gl.uniform1i(canvasHeight, height);
    gl.uniform1i(scale, view.scale);
    gl.uniform2i(crop, view.left, view.top);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, palette);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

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
uniform vec2 shown;
out vec4 colour;

const float CORNER = 80.0;
const float MIST = 52.0;

vec4 paint(int index) {
  return mix(texelFetch(palette, ivec2(index, 0), 0), texelFetch(palette, ivec2(index, 1), 0), night);
}

float distanceInside(vec2 spot) {
  vec2 past = abs(spot + 0.5 - vec2(textureSize(scene, 0)) / 2.0) - (shown / 2.0 - CORNER);
  return CORNER - length(max(past, 0.0)) - min(max(past.x, past.y), 0.0);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, float(canvasHeight) - gl_FragCoord.y);
  vec2 spot = floor((pixel + vec2(crop)) / float(scale));
  int index = int(texelFetch(scene, ivec2(spot), 0).r * 255.0 + 0.5);
  colour = mix(paint(textureSize(palette, 0).x - 1), paint(index), smoothstep(0.0, MIST, distanceInside(spot)));
}`);
  const night = gl.getUniformLocation(program, 'night');
  const canvasHeight = gl.getUniformLocation(program, 'canvasHeight');
  const scale = gl.getUniformLocation(program, 'scale');
  const crop = gl.getUniformLocation(program, 'crop');
  const shown = gl.getUniformLocation(program, 'shown');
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
    gl.uniform2f(shown, Math.min(view.width, width / view.scale), Math.min(view.height, height / view.scale));
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, palette);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

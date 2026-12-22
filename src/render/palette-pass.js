import { fit } from './fit.js';
import { WIDTH, HEIGHT, createProgram } from './gl.js';
import { SMOOTH_NOISE } from './noise.js';

export function createPalettePass(gl, palette, noise) {
  const program = createProgram(gl, `${SMOOTH_NOISE}
uniform sampler2D scene;
uniform sampler2D palette;
uniform float night;
uniform int canvasHeight;
uniform int scale;
uniform ivec2 crop;
uniform vec2 shown;
out vec4 colour;

const float CORNER = 46.0;

vec4 paint(int index) {
  return mix(texelFetch(palette, ivec2(index, 0), 0), texelFetch(palette, ivec2(index, 1), 0), night);
}

float distanceInside(vec2 spot) {
  vec2 past = abs(spot + 0.5 - vec2(textureSize(scene, 0)) / 2.0) - (shown / 2.0 - CORNER);
  return CORNER - length(max(past, 0.0)) - min(max(past.x, past.y), 0.0);
}

float wobble(vec2 spot) {
  return 14.0 * smoothNoise(spot / vec2(40.0, 26.0), 0) + 6.0 * smoothNoise(spot / vec2(9.0, 6.0), 1) - 10.0;
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, float(canvasHeight) - gl_FragCoord.y);
  vec2 spot = floor((pixel + vec2(crop)) / float(scale));
  int index = int(texelFetch(scene, ivec2(spot), 0).r * 255.0 + 0.5);

  // 18 to 25 are leaves and bulrushes, they stick out past the edge (less for the dark ones at the back)
  bool leaf = index >= 18 && index <= 25;
  float poke = !leaf || (index == 18 && spot.y < 100.0) ? 0.0 : spot.y > 100.0 ? 9.0 : index == 19 ? 5.0 : 13.0;
  float inside = distanceInside(spot);
  float pond = smoothstep(12.0, 24.0, inside + wobble(spot) + poke) * clamp(inside / 3.0, 0.0, 1.0);
  colour = mix(paint(textureSize(palette, 0).x - 1), paint(index), pond);
}`);
  const night = gl.getUniformLocation(program, 'night');
  const canvasHeight = gl.getUniformLocation(program, 'canvasHeight');
  const scale = gl.getUniformLocation(program, 'scale');
  const crop = gl.getUniformLocation(program, 'crop');
  const shown = gl.getUniformLocation(program, 'shown');
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, 'palette'), 1);
  gl.uniform1i(gl.getUniformLocation(program, 'noise'), 2);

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
    gl.uniform2f(shown, Math.min(WIDTH, width / view.scale), Math.min(HEIGHT, height / view.scale));
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, palette);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

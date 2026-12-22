import { createProgram } from './gl.js';

const FLATNESS = 0.28;

export function createShadowPass(gl) {
  const program = createProgram(gl, `
uniform sampler2D ground;
uniform vec2 centre;
uniform float radius;
out vec4 index;

// where each run of colours starts in the palette, darkest first
const int ROCK = 8;
const int MOSS = 13;
const int LEAF = 17;

void main() {
  ivec2 spot = ivec2(gl_FragCoord.xy);
  vec2 away = vec2(spot) - centre;
  float reach = length(vec2(away.x, away.y / ${FLATNESS}));
  int seen = int(texelFetch(ground, spot, 0).r * 255.0 + 0.5);
  if (reach > radius || seen == 255) discard;
  int darkest = seen < ROCK ? 0 : seen < MOSS ? ROCK : seen < LEAF ? MOSS : LEAF;
  index = vec4(float(max(seen - (reach > radius - 3.0 ? 1 : 2), darkest)) / 255.0);
}`);
  const centre = gl.getUniformLocation(program, 'centre');
  const radius = gl.getUniformLocation(program, 'radius');

  return (shadows, ground) => {
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, ground);
    gl.enable(gl.SCISSOR_TEST);
    for (const shadow of shadows) {
      if (shadow.radius <= 0) continue;
      const x = Math.round(shadow.x);
      const y = Math.round(shadow.y);
      const tall = Math.ceil(shadow.radius * FLATNESS);
      gl.scissor(x - shadow.radius, y - tall, shadow.radius * 2 + 1, tall * 2 + 1);
      gl.uniform2f(centre, x, y);
      gl.uniform1f(radius, shadow.radius);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.SCISSOR_TEST);
  };
}

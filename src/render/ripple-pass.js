import { createProgram } from './gl.js';

export function createRipplePass(gl) {
  const program = createProgram(gl, `
uniform vec2 centre;
uniform float radius;
uniform float faded;
out vec4 index;

const float W4 = 5.0;
const float LINE1 = 6.0;
const float LINE2 = 7.0;

const float FLATNESS = 0.36;
const float DASHES = 14.0;

bool inside(vec2 away) {
  return length(vec2(away.x, away.y / FLATNESS)) <= radius;
}

bool onEdge(vec2 away) {
  return inside(away) && !(inside(away + vec2(0, 1)) && inside(away - vec2(0, 1)) && inside(away + vec2(1, 0)) && inside(away - vec2(1, 0)));
}

void main() {
  vec2 away = floor(gl_FragCoord.xy) - centre;
  if (!onEdge(away)) discard;

  float turn = atan(away.y / FLATNESS, away.x) / 6.2832;
  // start each ring somewhere else, otherwise the gaps line up behind the swan
  float along = fract((turn + centre.x * 0.618) * DASHES);
  if (abs(along - 0.5) > 0.46 - 0.4 * faded) discard;
  index = vec4((faded < 0.3 ? LINE2 : faded < 0.75 ? LINE1 : W4) / 255.0);
}`);
  const centre = gl.getUniformLocation(program, 'centre');
  const radius = gl.getUniformLocation(program, 'radius');
  const faded = gl.getUniformLocation(program, 'faded');

  return (ripples) => {
    gl.useProgram(program);
    gl.enable(gl.SCISSOR_TEST);
    for (const ripple of ripples) {
      const x = Math.round(ripple.x);
      const y = Math.round(ripple.y);
      const reach = Math.ceil(ripple.radius);
      gl.scissor(x - reach, y - reach, reach * 2 + 1, reach * 2 + 1);
      gl.uniform2f(centre, x, y);
      gl.uniform1f(radius, ripple.radius);
      gl.uniform1f(faded, ripple.faded);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.SCISSOR_TEST);
  };
}

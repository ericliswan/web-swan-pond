export const WIDTH = 480;
export const HEIGHT = 270;

const HEADER = `#version 300 es
precision highp float;
precision highp sampler2D;
`;

const FULL_SCREEN = `
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0);
}`;

export function createContext(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  return gl;
}

export function createTexture(gl) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

export async function loadTexture(gl, name, internalFormat, format) {
  const image = new Image();
  image.src = new URL(`../../assets/${name}.png`, import.meta.url);
  await image.decode();
  const texture = createTexture(gl);
  gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, format, gl.UNSIGNED_BYTE, image);
  return texture;
}

export async function loadSprites() {
  const response = await fetch(new URL('../../assets/sprites.json', import.meta.url));
  const { sprites, placed } = await response.json();
  return { rects: sprites, placed: placed.map(({ sprite, ...spot }) => ({ rect: sprites[sprite], depth: depthOf(spot, sprite, sprites), ...spot })) };
}

// pads lie flat so nothing hides behind them, but a lotus stands up
function depthOf({ y }, sprite, sprites) {
  return sprite === 'lotus' ? y + sprites.lotus.h : y;
}

export function createProgram(gl, fragment) {
  const program = gl.createProgram();
  const shaders = [[gl.VERTEX_SHADER, FULL_SCREEN], [gl.FRAGMENT_SHADER, fragment]].map(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, HEADER + source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error([gl.getProgramInfoLog(program), ...shaders.map((s) => gl.getShaderInfoLog(s))].join('\n'));
  }
  return program;
}

// same wind for the shader and the js, change both together
export const WIND = `
float windAt(float x, float time) {
  return sin(time * 1.1 - x / 60.0) * (0.7 + 0.3 * sin(time * 0.23 - x / 190.0));
}
`;

export function windAt(x, time) {
  return Math.sin(time * 1.1 - x / 60) * (0.7 + 0.3 * Math.sin(time * 0.23 - x / 190));
}

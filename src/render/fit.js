export const SCENES = {
  wide: { width: 480, height: 270 },
  tall: { width: 240, height: 400 },
};
const MOST_OF_THE_HEIGHT = 0.85;

export function fit(width, height) {
  const views = Object.entries(SCENES).map(([shape, scene]) => {
    const room = Math.min(width / scene.width, height * MOST_OF_THE_HEIGHT / scene.height);
    const scale = Math.max(1, Math.floor(room));
    return {
      shape,
      ...scene,
      scale,
      left: Math.floor((scene.width * scale - width) / 2),
      top: Math.floor((scene.height * scale - height) / 2),
      covers: room < 1 ? room : scale ** 2 * scene.width * scene.height,
    };
  });
  return views.reduce((best, view) => (view.covers > best.covers ? view : best));
}

export function toPond(x, y, width, height) {
  const { scale, left, top } = fit(width, height);
  return { x: Math.floor((x + left) / scale), y: Math.floor((y + top) / scale) };
}

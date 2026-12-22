export function fireflySprite({ x, y, glow }, rects) {
  const rect = rects[`firefly-${glow > 0.45 ? 2 : glow > 0.2 ? 1 : 0}`];
  return { rect, x: x - (rect.w - 1) / 2, y: y - (rect.h - 1) / 2, flip: false };
}

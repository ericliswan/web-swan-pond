export function toLily({ x, y, rect }) {
  return { x: x + rect.w / 2, y: y + rect.h / 2, radius: rect.w / 2 };
}

export function lilySprite(plant, { x, y, home, bob }) {
  const down = y - home.y + bob;
  return { ...plant, x: plant.x + x - home.x, y: plant.y + down, depth: plant.depth + down };
}

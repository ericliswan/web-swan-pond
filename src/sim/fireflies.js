const FIREFLIES = 30;
const GLOWS_FOR = 2.2;

export function createFireflies(random, { width, height }) {
  const fireflies = Array.from({ length: FIREFLIES }, () => ({
    // the cosine keeps most of them by the plants at the top and bottom
    home: { x: 50 + random() * (width - 100), y: height / 2 + 5 - (height / 2 - 43) * Math.cos(Math.PI * random()) },
    pace: 0.25 + random() * 0.3,
    every: 3.5 + random() * 3,
    age: random() * 100,
  }));
  moveFireflies(fireflies, 0);
  return fireflies;
}

export function moveFireflies(fireflies, seconds) {
  for (const firefly of fireflies) {
    firefly.age += seconds;
    const { home, pace, every, age } = firefly;
    firefly.x = home.x + 22 * Math.sin(age * pace) + 4 * Math.sin(age * 1.3);
    firefly.y = home.y + 9 * Math.sin(age * pace * 1.6) + 3 * Math.sin(age * 1.7);
    firefly.glow = Math.max(0, 1 - (age % every) / GLOWS_FOR);
  }
}

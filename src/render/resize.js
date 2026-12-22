export function onResize(canvas, draw) {
  const observer = new ResizeObserver(([entry]) => {
    const exact = entry.devicePixelContentBoxSize?.[0];
    canvas.width = exact?.inlineSize ?? Math.round(entry.contentRect.width * devicePixelRatio);
    canvas.height = exact?.blockSize ?? Math.round(entry.contentRect.height * devicePixelRatio);
    draw();
    canvas.style.visibility = 'visible';
  });

  // Safari has no device-pixel-content-box and throws here.
  try {
    observer.observe(canvas, { box: 'device-pixel-content-box' });
  } catch {
    const measure = () => {
      observer.unobserve(canvas);
      observer.observe(canvas);
      matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', measure, { once: true });
    };
    measure();
  }
}

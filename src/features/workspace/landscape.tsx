import { memo, useEffect, useRef } from "react";

// Static ink-wash illustration. A seeded generator keeps every ridge fixed across resizes.
function paint(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  if (!ctx) return;
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(2, window.devicePixelRatio);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  let seed = 307;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const horizon = h * 0.77;
  const sunX = w * 0.78;
  const sunY = h * 0.36;
  const radius = Math.min(h * 0.111, w * 0.047);
  const sky = ctx.createRadialGradient(sunX, sunY, radius, sunX, sunY, h * 0.8);
  sky.addColorStop(0, "#f6c99533");
  sky.addColorStop(1, "#f6d4ae00");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.beginPath();
  ctx.arc(sunX, sunY, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#e9b080ac";
  ctx.fill();
  function pine(x: number, y: number, size: number) {
    const lean = (random() - 0.5) * size * 0.09;
    ctx.beginPath();
    ctx.moveTo(x + lean, y - size);
    for (const side of [-1, 1]) {
      ctx.moveTo(x + lean, y - size);
      for (let j = 1; j < 17; j++) {
        const t = j / 17;
        const cx = x + lean * (1 - t);
        const cy = y - size + t * size;
        const branch = side * t * size * (0.09 + random() * 0.12);
        ctx.lineTo(cx + branch * 0.4, cy - size * 0.07);
        ctx.lineTo(cx + branch, cy);
        ctx.lineTo(cx + branch * 0.56, cy - size * 0.015);
        ctx.lineTo(cx + branch * 0.72, cy + size * 0.02);
        ctx.lineTo(cx, cy + size * 0.01);
      }
      ctx.lineTo(x, y + 2);
    }
    ctx.fill();
  }
  function range(points: number[], ink: string, trees: number, base: number) {
    const values: number[] = [];
    const noise = [9, 23, 53, 120].map((span) =>
      Array.from({ length: Math.ceil(w / span) + 1 }, () => random() - 0.5)
    );
    for (let x = 0; x <= w; x++) {
      const position = (x / w) * (points.length - 1);
      const i = Math.min(Math.floor(position), points.length - 2);
      let level = points[i] + (points[i + 1] - points[i]) * (position - i);
      for (const [j, span] of [9, 23, 53, 120].entries()) {
        const n = Math.floor(x / span);
        level +=
          (noise[j][n] * (1 - (x % span) / span) + noise[j][n + 1] * ((x % span) / span)) *
          [0.012, 0.026, 0.045, 0.065][j];
      }
      values.push(h * level + random() * 1.4);
    }
    const wash = ctx.createLinearGradient(0, h * Math.min(...points), 0, base);
    wash.addColorStop(0, ink);
    wash.addColorStop(1, ink + "55");
    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.moveTo(0, base);
    values.forEach((y, x) => ctx.lineTo(x, Math.min(base, y)));
    ctx.lineTo(w, base);
    ctx.fill();
    if (trees) {
      ctx.fillStyle = ink;
      for (let x = 0; x < w; x += 1 + Math.floor(random() * trees * 0.055)) {
        const factor = Math.max(0, 1 - Math.min(x, w - x) / (w * 0.3));
        const size = trees * (0.22 + random() ** 3) * factor;
        if (values[x] < base && size > 2) pine(x, values[x] + size * 0.22, size);
      }
    }
  }
  range(
    [
      0.24, 0.35, 0.31, 0.44, 0.48, 0.43, 0.49, 0.58, 0.55, 0.48, 0.56, 0.47, 0.41, 0.32, 0.43,
      0.36, 0.24,
    ],
    "#c6d3c8",
    0,
    horizon
  );
  range(
    [0.33, 0.45, 0.41, 0.52, 0.55, 0.65, 0.61, 0.56, 0.64, 0.64, 0.56, 0.51, 0.57, 0.48, 0.4],
    "#a4bcb4",
    0,
    horizon
  );
  range(
    [0.44, 0.5, 0.57, 0.59, 0.68, 0.71, 0.74, 0.63, 0.68, 0.62, 0.58, 0.51],
    "#83a69d",
    h * 0.064,
    horizon
  );
  range(
    [0.54, 0.58, 0.68, 0.71, 0.79, 0.84, 0.82, 0.73, 0.69, 0.65, 0.58],
    "#658f85",
    h * 0.12,
    horizon
  );
  // Ripples on the lake mirror the mountain silhouettes.
  ctx.save();
  ctx.globalAlpha = 0.21;
  for (let i = 0; i < h - horizon; i++) {
    const shift = (random() - 0.5) * (4 + i * 0.5);
    ctx.drawImage(canvas, 0, (horizon - i - 1) * dpr, w * dpr, dpr, shift, horizon + i, w, 1);
  }
  ctx.restore();
  for (let i = 0; i < 550; i++) {
    ctx.fillStyle = random() > 0.5 ? "#ffffff7a" : "#71938b28";
    ctx.fillRect(random() * w, horizon + random() * (h - horizon), random() * 30, 0.6);
  }
  range(
    [0.61, 0.72, 0.81, 0.85, 0.95, 1.05, 1.04, 1.02, 0.92, 0.88, 0.78, 0.74, 0.66],
    "#47766c",
    h * 0.25,
    h
  );
  range([0.72, 0.84, 0.97, 1.1, 1.2, 1.2, 1.06, 1.02, 0.92, 0.76], "#2b564f", h * 0.44, h);
  ctx.strokeStyle = "#49645c";
  ctx.lineCap = "round";
  for (const [u, v, s] of [
    [0.14, 0.18, 6],
    [0.16, 0.11, 8],
    [0.186, 0.16, 5],
    [0.2, 0.09, 4],
    [0.175, 0.23, 3],
  ]) {
    const x = u * w,
      y = v * h,
      r = Math.min(s, w * 0.009);
    ctx.beginPath();
    ctx.moveTo(x - r, y - r * 0.47);
    ctx.quadraticCurveTo(x - r * 0.2, y - r * 0.3, x, y + r * 0.23);
    ctx.quadraticCurveTo(x + r * 0.35, y - r * 0.56, x + r, y - r * 0.67);
    ctx.lineWidth = r * 0.18;
    ctx.stroke();
  }
}

export const Landscape = memo(function Landscape() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const observer = new ResizeObserver(() => paint(canvas));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="landscape" />;
});

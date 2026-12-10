/**
 * A chunky 3D tram drawn on a 2D canvas over the map (the "Uber car" look).
 *
 * Each car's footprint follows the line (so it bends on curves) and is projected to the screen;
 * the body is extruded "up" by an amount that grows with the map pitch, so you see roof only
 * from straight above and roof + sides when tilted. Faces are shaded against a fixed light, with
 * a skirt, a yellow body, a band of dark windows and a roof with equipment, like a city tram.
 * Sizes are in screen pixels (converted to metres per frame) so it stays readable at any zoom.
 */

type LL = [number, number];
type P = [number, number];
export type TramOpts = {
  /** point on the line at a distance in metres */
  at: (d: number) => LL;
  total: number;
  /** distance of the front of the first car, metres */
  head: number;
  cars: number;
  carPx: number;
  gapPx: number;
  widthPx: number;
  heightPx: number;
};

const rad = Math.PI / 180;
const YELLOW: [number, number, number] = [246, 196, 0];
const ROOF: [number, number, number] = [255, 214, 64];
const GLASS: [number, number, number] = [26, 32, 44];
const SKIRT: [number, number, number] = [44, 46, 52];
const LIGHT: P = norm([-0.45, 0.9]); // screen-space light, from the viewer's upper left

function norm([x, y]: P): P {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const rgb = ([r, g, b]: [number, number, number], k: number, a = 1) =>
  `rgba(${Math.round(Math.min(255, r * k))},${Math.round(Math.min(255, g * k))},${Math.round(Math.min(255, b * k))},${a})`;

function poly(ctx: CanvasRenderingContext2D, pts: P[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

export function drawTram3D(ctx: CanvasRenderingContext2D, map: any, o: TramOpts) {
  const c = map.getCenter();
  const mpp = (40075016.686 * Math.cos(c.lat * rad)) / (512 * 2 ** map.getZoom());
  const carM = o.carPx * mpp, gapM = o.gapPx * mpp, halfW = (o.widthPx / 2) * mpp;
  const lift = Math.sin(map.getPitch() * rad); // 0 top-down → sides hidden
  const mLat = 111320, mLng = 111320 * Math.cos(c.lat * rad);
  const N = 6; // samples along each car, so long cars bend with the curve

  const tangent = (d: number): P => {
    const a = o.at(Math.max(0, d - 2)), b = o.at(Math.min(o.total, d + 2));
    return norm([(b[0] - a[0]) * mLng, (b[1] - a[1]) * mLat]);
  };
  const side = (d: number, s: number, w: number): P => {
    const p = o.at(d), [tx, ty] = tangent(d);
    const ll: LL = [p[0] + (-ty * s * w) / mLng, p[1] + (tx * s * w) / mLat];
    const q = map.project(ll);
    return [q.x, q.y];
  };

  type Car = { L: P[]; R: P[]; up: number; depth: number; head: boolean; tail: boolean };
  const cars: Car[] = [];
  for (let i = 0; i < o.cars; i++) {
    const front = o.head - i * (carM + gapM);
    const back = front - carM;
    if (back < -carM * 0.02) continue;
    const L: P[] = [], R: P[] = [];
    for (let j = 0; j <= N; j++) {
      const d = back + (carM * j) / N;
      // round the cab ends a little
      const nose = (i === 0 && j === N) || (i === o.cars - 1 && j === 0) ? 0.74 : 1;
      L.push(side(d, 1, halfW * nose));
      R.push(side(d, -1, halfW * nose));
    }
    // perspective scale at this car. Length shrinks when the car points into the screen and width
    // when it runs across it, so use whichever is foreshortened least
    const len = Math.hypot(L[N][0] - L[0][0], L[N][1] - L[0][1]);
    const mid = N >> 1;
    const wid = Math.hypot(L[mid][0] - R[mid][0], L[mid][1] - R[mid][1]);
    const s = Math.max(0.55, Math.min(1.4, Math.max(len / o.carPx, wid / o.widthPx)));
    const up = o.heightPx * s * lift;
    const depth = (L[0][1] + L[N][1] + R[0][1] + R[N][1]) / 4;
    cars.push({ L, R, up, depth, head: i === 0, tail: i === o.cars - 1 });
  }
  cars.sort((a, b) => a.depth - b.depth); // far first

  ctx.lineJoin = "round";
  for (const car of cars) drawCar(ctx, car);
}

function drawCar(ctx: CanvasRenderingContext2D, { L, R, up, head, tail }: { L: P[]; R: P[]; up: number; head: boolean; tail: boolean }) {
  const ring: P[] = [...L, ...R.slice().reverse()];
  const roof = (p: P, h = 1): P => [p[0], p[1] - up * h];

  // soft ground shadow
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  poly(ctx, ring);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fill();
  ctx.restore();

  // orientation of the ring on screen, so we know which way each wall faces
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const sgn = area > 0 ? 1 : -1;

  // walls facing the viewer, far to near
  const walls: { a: P; b: P; n: P; depth: number; end: "front" | "back" | null }[] = [];
  const n = L.length - 1;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const nrm = norm([(b[1] - a[1]) * sgn, -(b[0] - a[0]) * sgn]);
    if (nrm[1] < -0.05 && up > 0.5) continue; // faces away from us
    const end = i === n ? "front" : i === ring.length - 1 ? "back" : null;
    walls.push({ a, b, n: nrm, depth: (a[1] + b[1]) / 2, end });
  }
  walls.sort((x, y) => x.depth - y.depth);
  const bands: [number, number, [number, number, number], number][] = [
    [0, 0.13, SKIRT, 1],
    [0.13, 0.46, YELLOW, 1],
    [0.46, 0.8, GLASS, 1],
    [0.8, 1, YELLOW, 1.04],
  ];
  for (const w of walls) {
    const lightK = 0.66 + 0.42 * Math.max(0, w.n[0] * LIGHT[0] + w.n[1] * LIGHT[1]);
    for (const [h0, h1, col, boost] of bands) {
      poly(ctx, [roof(w.a, h0), roof(w.b, h0), roof(w.b, h1), roof(w.a, h1)]);
      ctx.fillStyle = rgb(col, lightK * boost);
      ctx.fill();
    }
    // glass reflection
    poly(ctx, [roof(w.a, 0.7), roof(w.b, 0.7), roof(w.b, 0.78), roof(w.a, 0.78)]);
    ctx.fillStyle = "rgba(160,190,230,0.18)";
    ctx.fill();
    // lights on the cab ends
    if ((w.end === "front" && head) || (w.end === "back" && tail)) {
      const warm = w.end === "front";
      for (const t of [0.22, 0.78]) {
        const p = roof(lerp(w.a, w.b, t), 0.28);
        const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], Math.max(4, up * 0.55));
        g.addColorStop(0, warm ? "rgba(255,247,215,1)" : "rgba(255,70,60,0.95)");
        g.addColorStop(0.35, warm ? "rgba(255,226,140,0.7)" : "rgba(255,40,40,0.5)");
        g.addColorStop(1, "rgba(255,200,100,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p[0], p[1], Math.max(4, up * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // roof
  const top = ring.map((p) => roof(p));
  poly(ctx, top);
  ctx.fillStyle = rgb(ROOF, 1);
  ctx.fill();
  ctx.strokeStyle = "rgba(120,90,0,0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // roof equipment: a pale strip with a dark box (pantograph on the lead car)
  const strip: P[] = [], stripR: P[] = [];
  for (let j = 1; j < n; j++) {
    // pale strip down the middle of the roof
    strip.push(lerp(roof(L[j]), roof(R[j]), 0.3));
    stripR.push(lerp(roof(L[j]), roof(R[j]), 0.7));
  }
  poly(ctx, [...strip, ...stripR.reverse()]);
  ctx.fillStyle = "rgba(236,232,220,0.95)";
  ctx.fill();
  const mid = Math.floor(n / 2);
  const a = lerp(roof(L[mid - 1], 1.1), roof(L[mid + 1], 1.1), 0.25), b = lerp(roof(L[mid - 1], 1.1), roof(L[mid + 1], 1.1), 0.75);
  const c = lerp(roof(R[mid - 1], 1.1), roof(R[mid + 1], 1.1), 0.75), d = lerp(roof(R[mid - 1], 1.1), roof(R[mid + 1], 1.1), 0.25);
  const box: P[] = [lerp(a, d, 0.38), lerp(b, c, 0.38), lerp(b, c, 0.62), lerp(a, d, 0.62)];
  poly(ctx, box);
  ctx.fillStyle = head ? "#2a2f3a" : "#5b606b";
  ctx.fill();
}

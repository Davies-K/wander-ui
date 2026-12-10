"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as I from "@/components/icons";
import { drawTram3D } from "./tram3d";

/**
 * "Directions" ride: a demo tram line from a nearby hub to the selected place, with an animated
 * three-car tram that rides it (pausing at stops), a camera that follows, glass pop-ups and a
 * journey card. Front-end only: the line is a smooth made-up path, not a real timetable.
 */

export type RideTarget = { id: string; name: string; lat: number; lng: number };
type LL = [number, number]; // [lng, lat]

const HUBS = [
  { name: "Alexanderplatz", lat: 52.5219, lng: 13.4132 },
  { name: "Berlin Hbf", lat: 52.5251, lng: 13.3694 },
  { name: "Ostkreuz", lat: 52.5031, lng: 13.4691 },
];
const TRAM = "#f6c400";
const CARS = 3,
  CAR_PX = 46,
  GAP_PX = 4;
const RIDE_MS = 6000,
  OVERVIEW_MS = 1500;
const STOP_AT = [0, 0.27, 0.52, 0.77, 1]; // fractions of the line where it stops
const SRC = { all: "ride-all", done: "ride-done", stops: "ride-stops" };

/* ---------- geometry ---------- */
const R = 6371008.8,
  rad = Math.PI / 180;
function dist(a: LL, b: LL) {
  const dLat = (b[1] - a[1]) * rad,
    dLng = (b[0] - a[0]) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/** A gentle S-shaped line (cubic Bézier) so it reads like a tram line, not a straight ruler. */
function buildLine(a: LL, b: LL, n = 240) {
  const k = Math.cos(a[1] * rad); // work in locally square units
  const ax = a[0] * k,
    ay = a[1],
    bx = b[0] * k,
    by = b[1];
  const dx = bx - ax,
    dy = by - ay,
    len = Math.hypot(dx, dy) || 1;
  const px = -dy / len,
    py = dx / len; // perpendicular
  const c1 = [ax + dx * 0.3 + px * len * 0.16, ay + dy * 0.3 + py * len * 0.16];
  const c2 = [ax + dx * 0.7 - px * len * 0.12, ay + dy * 0.7 - py * len * 0.12];
  const pts: LL[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      u = 1 - t;
    const x =
      u * u * u * ax +
      3 * u * u * t * c1[0] +
      3 * u * t * t * c2[0] +
      t * t * t * bx;
    const y =
      u * u * u * ay +
      3 * u * u * t * c1[1] +
      3 * u * t * t * c2[1] +
      t * t * t * by;
    pts.push([x / k, y]);
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++)
    cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  return { pts, cum, total: cum[cum.length - 1] };
}
type Line = ReturnType<typeof buildLine>;
/** Point at distance d (metres) along the line, plus the index of the vertex before it. */
function at(line: Line, d: number): { p: LL; i: number } {
  const { pts, cum, total } = line;
  const x = Math.max(0, Math.min(total, d));
  let lo = 0,
    hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= x) lo = mid;
    else hi = mid;
  }
  const f = (x - cum[lo]) / (cum[hi] - cum[lo] || 1);
  return {
    p: [
      pts[lo][0] + (pts[hi][0] - pts[lo][0]) * f,
      pts[lo][1] + (pts[hi][1] - pts[lo][1]) * f,
    ],
    i: lo,
  };
}
const ease = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

/** Ride timeline: one continuous run from start to end (no dwelling), eased in and out. */
function schedule() {
  const inner = STOP_AT.slice(1, -1);
  return (ms: number) => {
    const f = ease(Math.min(1, ms / RIDE_MS));
    return { f, stop: inner.filter((x) => f >= x).length };
  };
}

export default function Journey({
  map: m,
  lib: L,
  host,
  target,
  mapbox,
  onClose,
}: {
  map: any;
  lib: any;
  host: HTMLElement;
  target: RideTarget;
  mapbox: boolean;
  onClose: () => void;
}) {
  const origin = useMemo(() => {
    const t: LL = [target.lng, target.lat];
    return HUBS.find((h) => dist([h.lng, h.lat], t) > 1400) ?? HUBS[1];
  }, [target]);
  const line = useMemo(
    () => buildLine([origin.lng, origin.lat], [target.lng, target.lat]),
    [origin, target],
  );
  const mins = Math.max(4, Math.round((line.total / 1000 / 19) * 60) + 1); // ~19 km/h average tram speed
  const stops = STOP_AT.length - 2;

  const [stage, setStage] = useState<"overview" | "riding" | "arrived">(
    "overview",
  );
  const [stop, setStop] = useState(0);
  const bar = useRef<HTMLDivElement>(null);
  const tramDot = useRef<HTMLSpanElement>(null);
  const left = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    const box = m.getContainer() as HTMLElement;
    box.classList.add("is-riding");

    /* --- layers: full line (dashed), ridden part (tram yellow), stops --- */
    const slot = mapbox ? { slot: "top" } : {};
    const fc = (features: any[]) => ({ type: "FeatureCollection", features });
    const lineF = (pts: LL[]) => ({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: pts },
    });
    const stopPts = STOP_AT.map((f, i) => ({
      type: "Feature",
      properties: { end: i === 0 || i === STOP_AT.length - 1 ? 1 : 0 },
      geometry: { type: "Point", coordinates: at(line, f * line.total).p },
    }));
    const add = () => {
      if (m.getSource(SRC.all)) return;
      m.addSource(SRC.all, { type: "geojson", data: fc([lineF(line.pts)]) });
      m.addSource(SRC.done, { type: "geojson", data: fc([]) });
      m.addSource(SRC.stops, { type: "geojson", data: fc(stopPts) });
      m.addLayer({
        id: "ride-all-casing",
        type: "line",
        source: SRC.all,
        ...slot,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "rgba(20,22,30,0.55)", "line-width": 9 },
      });
      m.addLayer({
        id: "ride-all",
        type: "line",
        source: SRC.all,
        ...slot,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#ffffff",
          "line-width": 3.2,
          "line-dasharray": [1.2, 1.6],
        },
      });
      m.addLayer({
        id: "ride-done-glow",
        type: "line",
        source: SRC.done,
        ...slot,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": TRAM,
          "line-width": 16,
          "line-opacity": 0.28,
          "line-blur": 6,
        },
      });
      m.addLayer({
        id: "ride-done",
        type: "line",
        source: SRC.done,
        ...slot,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": TRAM, "line-width": 6 },
      });
      m.addLayer({
        id: "ride-stops",
        type: "circle",
        source: SRC.stops,
        ...slot,
        paint: {
          "circle-radius": ["case", ["==", ["get", "end"], 1], 7, 5],
          "circle-color": "#ffffff",
          "circle-stroke-color": "#16181f",
          "circle-stroke-width": 2.5,
        },
      });
    };
    try {
      add();
    } catch {
      m.once("idle", () => {
        try {
          add();
        } catch {}
      });
    }

    /* --- "you are here" dot at the hub --- */
    const you = document.createElement("div");
    you.className = "you-dot";
    you.innerHTML = `<span></span><b></b>`;
    (you.querySelector("b") as HTMLElement).textContent = origin.name;
    const youMk = new L.Marker({ element: you })
      .setLngLat([origin.lng, origin.lat])
      .addTo(m);

    /* --- the tram: drawn in 3D on its own canvas (above the tiles, under the pins) --- */
    const layer = document.createElement("canvas");
    layer.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";
    host.parentElement?.insertBefore(layer, host.nextSibling);
    const ctx = layer.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const mpp = () => (40075016.686 * Math.cos(m.getCenter().lat * rad)) / (512 * 2 ** m.getZoom());
    let headD = 0;
    const drawTram = () => {
      const W = layer.clientWidth, H = layer.clientHeight;
      if (layer.width !== Math.round(W * dpr) || layer.height !== Math.round(H * dpr)) {
        layer.width = Math.round(W * dpr);
        layer.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawTram3D(ctx, m, {
        at: (d) => at(line, d).p,
        total: line.total,
        head: headD,
        cars: CARS,
        carPx: CAR_PX,
        gapPx: GAP_PX,
        widthPx: 20,
        heightPx: 20,
      });
    };
    // the whole train starts laid out behind the first stop
    const trainLen = () => CARS * (CAR_PX + GAP_PX) * mpp();
    const setDone = (d: number) => {
      const { p, i } = at(line, d);
      (m.getSource(SRC.done) as any)?.setData(
        fc([lineF([...line.pts.slice(0, i + 1), p])]),
      );
    };

    /* --- camera: overview of the whole line, then follow the tram --- */
    const pad = desktop
      ? { left: 440, right: 70, top: 90, bottom: 210 }
      : { left: 30, right: 30, top: 90, bottom: 230 };
    const lngs = line.pts.map((p) => p[0]),
      lats = line.pts.map((p) => p[1]);
    const brg =
      (Math.atan2(target.lng - origin.lng, target.lat - origin.lat) / rad) *
      0.25; // a hint of the travel direction
    m.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      {
        padding: pad,
        pitch: 48,
        bearing: brg,
        duration: reduce ? 0 : 1400,
        essential: true,
      },
    );

    let follow = !reduce;
    const stopFollow = () => (follow = false);
    m.on("dragstart", stopFollow);
    m.on("wheel", stopFollow);
    m.on("move", drawTram);

    let raf = 0,
      t0 = 0,
      lastStop = -1,
      z0 = 0,
      zEnd = 0,
      p0 = 0;
    const tl = schedule();
    const frame = (now: number) => {
      if (!t0) {
        t0 = now;
        z0 = m.getZoom();
        zEnd = Math.min(z0 + 1.3, 16);
        p0 = m.getPitch();
      }
      const ms = now - t0;
      const { f, stop: s } = tl(ms);
      const tLen = trainLen();
      headD = tLen + f * (line.total - tLen);
      setDone(headD);
      drawTram();
      if (bar.current) bar.current.style.width = `${f * 100}%`;
      if (tramDot.current) tramDot.current.style.left = `${f * 100}%`;
      if (left.current)
        left.current.textContent = `${Math.max(1, Math.ceil(mins * (1 - f)))} min`;
      if (s !== lastStop) {
        lastStop = s;
        setStop(s);
      }
      if (follow) {
        // glide in closer over the first second while keeping the tram near the middle; easing
        // the centre makes the camera feel weighted rather than glued to the tram
        const ahead = at(line, Math.min(line.total, headD + 120)).p;
        const c = m.getCenter();
        const zIn = 1 - (1 - Math.min(1, ms / 1400)) ** 3;
        m.jumpTo({
          center: [
            c.lng + (ahead[0] - c.lng) * 0.08,
            c.lat + (ahead[1] - c.lat) * 0.08,
          ],
          zoom: z0 + (zEnd - z0) * zIn,
          pitch: p0 + (58 - p0) * zIn,
        });
      }
      if (f < 1) raf = requestAnimationFrame(frame);
      else arrive();
    };
    const arrive = () => {
      setStage("arrived");
      if (left.current) left.current.textContent = "Here";
      setDone(line.total);
      m.flyTo({
        center: [target.lng, target.lat],
        zoom: 16.2,
        pitch: 62,
        bearing: -18,
        duration: reduce ? 0 : 2200,
        essential: true,
        padding: desktop
          ? { left: 420, right: 0, top: 0, bottom: 40 }
          : { left: 0, right: 0, top: 0, bottom: 0 },
      });
    };

    let startTimer = 0;
    if (reduce) {
      headD = line.total;
      drawTram();
      arrive();
    } else {
      // lay the train out at the start, then go once the overview has settled
      headD = trainLen();
      setDone(headD);
      drawTram();
      startTimer = window.setTimeout(() => {
        setStage("riding");
        raf = requestAnimationFrame(frame);
      }, OVERVIEW_MS);
    }

    return () => {
      window.clearTimeout(startTimer);
      cancelAnimationFrame(raf);
      m.off("dragstart", stopFollow);
      m.off("wheel", stopFollow);
      m.off("move", drawTram);
      box.classList.remove("is-riding");
      youMk.remove();
      layer.remove();
      for (const id of [
        "ride-stops",
        "ride-done",
        "ride-done-glow",
        "ride-all",
        "ride-all-casing",
      ])
        if (m.getLayer(id)) m.removeLayer(id);
      for (const id of Object.values(SRC))
        if (m.getSource(id)) m.removeSource(id);
    };
  }, [m, L, host, line, origin, target, mapbox, mins]);

  const status =
    stage === "overview"
      ? "Boarding now"
      : stage === "arrived"
        ? "You've arrived"
        : stop >= stops
          ? `Arriving at ${target.name}`
          : stop === 0
            ? `Next stop in ${Math.max(1, Math.round(mins * STOP_AT[1]))} min`
            : `Stop ${stop} of ${stops}`;

  const pops = [
    { icon: <I.Live size={17} />, text: "Live · running on time" },
    { icon: <I.Ticket size={17} />, text: "Ticket ready · zone AB" },
    { icon: <I.Shield size={17} />, text: "Step-free, door to door" },
  ];

  return (
    <>
      {/* glass pop-ups */}
      <div className="pointer-events-none absolute top-20 left-4 z-10 flex flex-col gap-2.5 lg:left-[430px]">
        {(stage === "arrived"
          ? [{ icon: <I.Check size={17} />, text: `Arrived · ${target.name}` }]
          : pops
        ).map((p, i) => (
          <div
            key={`${stage === "arrived"}-${i}`}
            className="ride-pop flex w-max items-center gap-2.5 rounded-full bg-[rgba(255,255,255,0.72)] py-1.5 pr-4 pl-1.5 text-[13px] font-medium text-[#1b1d24] shadow-[0_10px_30px_rgba(0,0,0,0.18)] ring-1 ring-white/60 backdrop-blur-xl backdrop-saturate-150"
            style={{
              animationDelay: `${OVERVIEW_MS * 0.6 + i * 260}ms`,
              marginLeft: i === 1 ? 36 : 0,
            }}
          >
            <span className="grid size-8 place-items-center rounded-full bg-white text-[#1b1d24] shadow-[0_2px_8px_rgba(0,0,0,0.12)]">
              {p.icon}
            </span>
            {p.text}
          </div>
        ))}
      </div>

      {/* journey card: wide and short, photo on the left at 1/3.5 of the width */}
      <div className="animate-rise absolute bottom-6 left-1/2 z-10 flex w-[min(600px,calc(100%-32px))] -translate-x-1/2 overflow-hidden rounded-3xl bg-[rgba(22,24,30,0.88)] text-white shadow-[0_18px_50px_rgba(0,0,0,0.4)] ring-1 ring-white/10 backdrop-blur-xl backdrop-saturate-150 lg:left-[calc(50%+210px)]">
        <div className="relative w-[calc(100%/3.5)] shrink-0 overflow-hidden">
          <img
            src={`${process.env.NEXT_PUBLIC_BASE_PATH}/ride/tram-head.png`}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[62%_55%]"
          />
          <span className="absolute inset-0 bg-gradient-to-r from-transparent from-70% to-[rgba(22,24,30,0.55)]" />
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-[rgba(255,255,255,0.8)] py-1 pr-2.5 pl-1 text-[11px] font-semibold text-[#1b1d24] backdrop-blur-md">
            <span
              className="grid size-5 place-items-center rounded-full"
              style={{ background: TRAM }}
            >
              <I.Tram size={12} />
            </span>
            Your ride
          </span>
        </div>

        <div className="min-w-0 flex-1 p-4">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[11px] font-medium tracking-wide text-white/55 uppercase">
                Tram · {stops} stops
                <span className="inline-flex items-center gap-1 text-[oklch(0.82_0.14_155)] normal-case">
                  <span className="size-1.5 animate-pulse rounded-full bg-current" />{" "}
                  On time
                </span>
              </div>
              <div className="mt-0.5 truncate text-[15px] font-semibold">
                {origin.name} <span className="text-white/45">→</span>{" "}
                {target.name}
              </div>
            </div>
            <div className="text-right">
              <span
                ref={left}
                className="block font-serif text-[26px] leading-none"
              >
                {mins} min
              </span>
              <span className="text-[11px] text-white/50">
                {(line.total / 1000).toFixed(1)} km
              </span>
            </div>
          </div>

          {/* progress with stop ticks and a little tram riding along */}
          <div className="relative mt-4 mb-1 h-1.5 rounded-full bg-white/12">
            <div
              ref={bar}
              className="absolute inset-y-0 left-0 rounded-full"
              style={{
                width: stage === "arrived" ? "100%" : "0%",
                background: TRAM,
              }}
            />
            {STOP_AT.map((f, i) => (
              <span
                key={i}
                className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[rgb(22,24,30)]"
                style={{
                  left: `${f * 100}%`,
                  background:
                    i <= stop || stage === "arrived"
                      ? TRAM
                      : "rgba(255,255,255,0.35)",
                }}
              />
            ))}
            <span
              ref={tramDot}
              className="absolute top-1/2 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[#1b1d24] shadow-[0_2px_10px_rgba(0,0,0,0.4)]"
              style={{
                left: stage === "arrived" ? "100%" : "0%",
                background: TRAM,
              }}
            >
              <I.Tram size={13} />
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <span
              key={status}
              className="animate-fade text-[13px] text-white/80"
            >
              {status}
            </span>
            <div className="flex items-center gap-1.5">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${target.lat},${target.lng}&travelmode=transit`}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white/90 transition-colors hover:bg-white/20"
              >
                Open in Maps
              </a>
              <button
                onClick={onClose}
                aria-label="End journey"
                className="grid size-8 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
              >
                <I.Close size={14} />
              </button>
            </div>
          </div>
          <p className="mt-2 text-[10.5px] text-white/40">
            Demo route and times, not a live timetable.
          </p>
        </div>
      </div>
    </>
  );
}

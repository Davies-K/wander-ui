"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useStore } from "@/lib/store";
import { cities } from "@/data/places";
import { useWeather, precipOf, kindOf, codeOf, label as wLabel, WeatherIcon, type Kind, type Phase } from "@/lib/weather";
import Precip from "./Precip";
import Atmosphere from "./Atmosphere";
import Journey, { type RideTarget } from "./Journey";
import { applySkin, prepare, skin, STYLE_URL } from "./skin";
import Supercluster from "supercluster";
import type { Pin } from "@/lib/store";

/** Below this zoom, nearby pins merge into a cluster bubble. */
const CLUSTER_MAX_ZOOM = 8;
type PinProps = { id: string; img: string };

type Sel = { id: string; lat: number; lng: number } | null;

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
const thumb = (src: string) => (src.includes("unsplash") ? `${src}?w=140&h=140&q=70&auto=format&fit=crop` : src);

/** Fetch the free basemap once; we keep the prepared copy so we can recolour it for day/night. */
async function fallbackStyle(): Promise<{ style: any; raw: any | null }> {
  try {
    const raw = prepare(await (await fetch(STYLE_URL)).json());
    return { style: skin(raw, "day"), raw };
  } catch {
    return { style: STYLE_URL, raw: null };
  }
}

const PHASE_LABEL: Record<Phase, string> = { dawn: "Dawn", day: "Day", dusk: "Dusk", night: "Night" };
const LIGHT_ITEMS: { id: "auto" | Phase; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "dawn", label: "Dawn" },
  { id: "day", label: "Day" },
  { id: "dusk", label: "Dusk" },
  { id: "night", label: "Night" },
];
const SKY_ITEMS: { id: "live" | Kind; label: string }[] = [
  { id: "live", label: "Live" },
  { id: "clear", label: "Clear" },
  { id: "cloudy", label: "Cloudy" },
  { id: "fog", label: "Fog" },
  { id: "rain", label: "Rain" },
  { id: "snow", label: "Snow" },
  { id: "storm", label: "Storm" },
];

function MenuRow<T extends string>({ label, value, onChange, items }: { label: string; value: T; onChange: (v: T) => void; items: { id: T; label: string }[] }) {
  return (
    <div className="mb-2 last:mb-0">
      <div className="mb-1.5 px-1 text-[11px] font-medium tracking-wide text-white/55 uppercase">{label}</div>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
        {items.map((it) => (
          <button
            key={it.id}
            role="radio"
            aria-checked={value === it.id}
            onClick={() => onChange(it.id)}
            className={`h-8 rounded-full px-3 text-[12.5px] font-medium transition-colors duration-150 ${
              value === it.id ? "bg-white text-black" : "bg-white/8 text-white/85 hover:bg-white/15"
            }`}
          >
            {it.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* great-circle arc for flight routes */
function arc(a: [number, number], b: [number, number], n = 96) {
  const r = Math.PI / 180;
  const [l1, p1] = [a[0] * r, a[1] * r];
  const [l2, p2] = [b[0] * r, b[1] * r];
  const d = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2));
  if (!d) return [a, b];
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
    const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
    const z = A * Math.sin(p1) + B * Math.sin(p2);
    pts.push([Math.atan2(y, x) / r, Math.atan2(z, Math.sqrt(x * x + y * y)) / r]);
  }
  return pts;
}

export default function MapCanvas({ selected, ride, onRideEnd }: { selected: Sel; ride?: RideTarget | null; onRideEnd?: () => void }) {
  const { pins, hoverId, route, focus, city } = useStore();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const lib = useRef<any>(null);
  const markers = useRef(new Map<string, { m: any; el: HTMLDivElement }>());
  const routeMarkers = useRef<any[]>([]);
  const hadRoute = useRef(false);
  const introTimer = useRef<number | undefined>(undefined);
  const [ready, setReady] = useState(false);
  /** a layer right above the GL canvas but below the markers, for weather/light effects */
  const [fxHost, setFxHost] = useState<HTMLElement | null>(null);
  const introDone = useRef(false);
  const cityView = useRef({ center: [13.405, 52.515] as [number, number], zoom: 11.6, pitch: 32, bearing: -8 });
  const cityObj = cities.find((x) => x.name === city) ?? cities[0];
  const weather = useWeather(cityObj.lat, cityObj.lng);
  // the demo can override the live time of day / weather from the weather pill
  const [lightMode, setLightMode] = useState<"auto" | Phase>("auto");
  const [skyMode, setSkyMode] = useState<"live" | Kind>("live");
  const [menu, setMenu] = useState(false);
  const phase: Phase = lightMode === "auto" ? (weather?.phase ?? "day") : lightMode;
  const code = skyMode === "live" ? (weather?.code ?? null) : codeOf[skyMode];
  const kind = code == null ? null : kindOf(code);
  const precip = code == null ? null : precipOf(code);
  const rawStyle = useRef<any>(null);
  const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

  /* ---------- init once ---------- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let L: any, m: any;
      const start = { center: [14, 34] as [number, number], zoom: 1.25, pitch: 0, bearing: 0 };
      if (TOKEN) {
        L = (await import("mapbox-gl")).default;
        L.accessToken = TOKEN;
        if (cancelled || !box.current) return;
        m = new L.Map({
          container: box.current,
          style: "mapbox://styles/mapbox/standard",
          config: {
            basemap: {
              lightPreset: "day",
              theme: "default",
              show3dObjects: true,
              show3dBuildings: true,
              show3dFacades: true,
              show3dLandmarks: true,
              show3dTrees: true,
              showPointOfInterestLabels: false, // shops/cafes etc. off
              showLandmarkIcons: true, // but keep the major landmarks
              showTransitLabels: false,
            },
          },
          projection: "globe",
          antialias: true,
          attributionControl: false,
          logoPosition: "bottom-left",
          ...start,
        } as any);
        m.addControl(new L.AttributionControl({ compact: true }), "bottom-left");
      } else {
        L = (await import("maplibre-gl")).default;
        const { style, raw } = await fallbackStyle();
        rawStyle.current = raw;
        if (cancelled || !box.current) return;
        m = new L.Map({ container: box.current, style, attributionControl: false, ...start, maxPitch: 70 });
        m.addControl(new L.AttributionControl({ compact: true }), "bottom-left");
        m.on("style.load", () => {
          try {
            m.setProjection({ type: "globe" });
          } catch {}
        });
      }
      lib.current = L;
      map.current = m;
      const ro = new ResizeObserver(() => m.resize());
      ro.observe(box.current!);
      m.once("remove", () => ro.disconnect());

      // labels fade out when zoomed far out
      const onZoom = () => box.current?.classList.toggle("zoomed-out", m.getZoom() < 9.5);
      m.on("zoom", onZoom);
      onZoom();

      m.on("load", () => {
        // markers are appended to the canvas container, so a node inserted right after the
        // canvas paints over the map but under every pin
        const canvas = m.getCanvas() as HTMLCanvasElement;
        const host = document.createElement("div");
        host.style.cssText = "position:absolute;inset:0;pointer-events:none;";
        canvas.parentElement?.insertBefore(host, canvas.nextSibling);
        setFxHost(host);
        setReady(true);
        // the fly-in: globe -> Berlin
        introTimer.current = window.setTimeout(() => {
          if (introDone.current) return; // a route or selection already took over the camera
          const v = cityView.current;
          m.flyTo({ center: v.center, zoom: v.zoom, pitch: v.pitch, bearing: v.bearing, duration: 4600, curve: 1.55, essential: true });
          m.once("moveend", () => (introDone.current = true));
        }, 350);
      });
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      markers.current.clear();
    };
  }, []);

  /* ---------- pins, clustered below CLUSTER_MAX_ZOOM ---------- */
  const pinsRef = useRef(pins);
  pinsRef.current = pins;
  const index = useRef<Supercluster<PinProps> | null>(null);
  const lastZ = useRef(-1);

  const makePin = (p: Pin) => {
    const el = document.createElement("div");
    el.className = "pin";
    el.style.opacity = "0";
    el.innerHTML = `<div class="pin-in"><div class="pin-box"><img alt="" decoding="async" /></div><div class="pin-label"><span></span><small></small></div></div>`;
    (el.querySelector("img") as HTMLImageElement).src = thumb(p.img);
    (el.querySelector(".pin-label span") as HTMLElement).textContent = p.title;
    const small = el.querySelector(".pin-label small") as HTMLElement;
    if (p.sub) small.textContent = p.sub;
    else small.remove();
    el.onclick = (e) => {
      e.stopPropagation();
      pinsRef.current.find((x) => x.id === p.id)?.onPick?.();
    };
    return el;
  };

  const makeCluster = (id: number, count: number, img: string, lng: number, lat: number) => {
    const el = document.createElement("div");
    el.className = "pin cluster";
    el.style.opacity = "0";
    el.innerHTML = `<div class="pin-in"><div class="pin-box"><img alt="" decoding="async" /></div><span class="cluster-count"></span></div>`;
    (el.querySelector("img") as HTMLImageElement).src = thumb(img);
    (el.querySelector(".cluster-count") as HTMLElement).textContent = String(count);
    el.setAttribute("aria-label", `${count} places`);
    el.onclick = (e) => {
      e.stopPropagation();
      const m = map.current;
      if (!m || !index.current) return;
      const z = Math.min(index.current.getClusterExpansionZoom(id), CLUSTER_MAX_ZOOM + 1);
      m.flyTo({ center: [lng, lat], zoom: Math.max(z + 0.5, m.getZoom() + 1.5), duration: 1400, essential: true });
    };
    return el;
  };

  /** Draw what should be visible at the current zoom: clusters or individual pins. */
  const renderPins = () => {
    const m = map.current, L = lib.current, idx = index.current;
    if (!m || !L || !idx) return;
    const z = m.getZoom();
    let items: any[];
    if (z < CLUSTER_MAX_ZOOM + 1) {
      // globe views: query the whole world; bounds are unreliable on a globe
      items = idx.getClusters([-180, -85, 180, 85], Math.floor(z));
    } else {
      items = pinsRef.current.map((p) => ({ properties: { id: p.id }, geometry: { coordinates: [p.lng, p.lat] } }));
    }
    const want = new Map<string, any>();
    for (const f of items) {
      const key = f.properties.cluster ? `c:${f.properties.cluster_id}:${f.properties.point_count}` : f.properties.id;
      want.set(key, f);
    }
    markers.current.forEach((v, key) => {
      if (!want.has(key)) {
        v.el.style.opacity = "0";
        const mk = v.m;
        window.setTimeout(() => mk.remove(), 180);
        markers.current.delete(key);
      }
    });
    want.forEach((f, key) => {
      if (markers.current.has(key)) return;
      const [lng, lat] = f.geometry.coordinates;
      let el: HTMLDivElement;
      if (f.properties.cluster) {
        const leaf = idx.getLeaves(f.properties.cluster_id, 1)[0];
        el = makeCluster(f.properties.cluster_id, f.properties.point_count, leaf?.properties.img ?? "", lng, lat);
      } else {
        const p = pinsRef.current.find((x) => x.id === f.properties.id);
        if (!p) return;
        el = makePin(p);
      }
      const mk = new L.Marker({ element: el, anchor: "bottom" }).setLngLat([lng, lat]).addTo(m);
      requestAnimationFrame(() => (el.style.opacity = "1"));
      markers.current.set(key, { m: mk, el });
    });
    applyStates();
    cull();
  };

  /**
   * Hide markers that aren't really in view. On a pitched camera, points behind it get projected
   * mirrored (huge or flipped screen coords), so they'd streak across the map during a fly-in.
   * A point is in front of the camera iff unproject(project(p)) lands back on p.
   */
  const cull = () => {
    const m = map.current;
    if (!m) return;
    const c = m.getCanvas();
    const W = c.clientWidth, H = c.clientHeight;
    const pitched = m.getPitch() > 20;
    markers.current.forEach((v) => {
      const ll = v.m.getLngLat();
      const p = m.project(ll);
      let ok = Number.isFinite(p.x) && Number.isFinite(p.y) && p.x > -120 && p.x < W + 120 && p.y > -60 && p.y < H + 160;
      if (ok && pitched) {
        const back = m.unproject(p);
        ok = Math.abs(back.lng - ll.lng) < 0.02 && Math.abs(back.lat - ll.lat) < 0.02;
      }
      const vis = ok ? "" : "hidden";
      if (v.el.style.visibility !== vis) v.el.style.visibility = vis;
    });
  };

  // rebuild the index whenever the page's pins change
  useEffect(() => {
    const idx = new Supercluster<PinProps>({ radius: 70, maxZoom: CLUSTER_MAX_ZOOM, minPoints: 2 });
    idx.load(pins.map((p) => ({ type: "Feature", properties: { id: p.id, img: p.img }, geometry: { type: "Point", coordinates: [p.lng, p.lat] } })));
    index.current = idx;
    // pins whose content changed must be redrawn: drop them all and redraw
    markers.current.forEach((v) => v.m.remove());
    markers.current.clear();
    renderPins();
  }, [pins, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // re-cluster when the integer zoom changes
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const onZoom = () => {
      const z = Math.floor(m.getZoom());
      if (z !== lastZ.current) {
        lastZ.current = z;
        renderPins();
      }
    };
    m.on("zoom", onZoom);
    m.on("move", cull);
    m.on("moveend", renderPins);
    return () => {
      m.off("zoom", onZoom);
      m.off("move", cull);
      m.off("moveend", renderPins);
    };
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- hover & active states ---------- */
  const states = useRef({ hoverId, selId: selected?.id ?? null });
  states.current = { hoverId, selId: selected?.id ?? null };
  const applyStates = () => {
    const { hoverId: h, selId } = states.current;
    markers.current.forEach((v, id) => {
      v.el.classList.toggle("is-hover", id === h);
      v.el.classList.toggle("is-active", id === selId);
      v.el.classList.toggle("is-dim", !!selId && id !== selId && !id.startsWith("c:"));
    });
  };
  useEffect(applyStates, [hoverId, selected?.id, pins]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- city changes ---------- */
  useEffect(() => {
    const c = cities.find((x) => x.name === city);
    if (!c) return;
    cityView.current = { ...cityView.current, center: [c.lng, c.lat] };
    const m = map.current;
    if (m && introDone.current && !selected) {
      const v = cityView.current;
      m.flyTo({ center: v.center, zoom: v.zoom, pitch: v.pitch, bearing: v.bearing, duration: 2600, curve: 1.4, essential: true });
    }
  }, [city]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- explicit focus from pages ---------- */
  useEffect(() => {
    const m = map.current;
    if (!m || !focus) return;
    m.flyTo({ center: [focus.lng, focus.lat], zoom: focus.zoom, pitch: focus.pitch ?? 0, bearing: focus.bearing ?? 0, duration: 2200, essential: true });
  }, [focus]);

  /* ---------- selection: swoop into 3D ---------- */
  const lastSel = useRef<string | null>(null);
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    if (selected) {
      lastSel.current = selected.id;
      introDone.current = true;
      window.clearTimeout(introTimer.current);
      m.flyTo({
        center: [selected.lng, selected.lat],
        zoom: 16.2,
        pitch: 62,
        bearing: -18,
        duration: 2400,
        curve: 1.3,
        padding: isDesktop() ? { left: 420, right: 0, top: 0, bottom: 40 } : { left: 0, right: 0, top: 0, bottom: 0 },
        essential: true,
      });
    } else if (lastSel.current) {
      lastSel.current = null;
      const v = cityView.current;
      m.flyTo({ center: v.center, zoom: v.zoom, pitch: v.pitch, bearing: v.bearing, padding: { left: 0, right: 0, top: 0, bottom: 0 }, duration: 1900, essential: true });
    }
  }, [selected?.id, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- time of day: Mapbox light preset, or recolour the free basemap ---------- */
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    try {
      if (TOKEN) m.setConfigProperty("basemap", "lightPreset", phase);
      else if (rawStyle.current) applySkin(m, rawStyle.current, phase);
    } catch {}
  }, [phase, ready]);

  /* ---------- weather on the map (Mapbox draws rain/snow natively) ---------- */
  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !TOKEN) return;
    try {
      const k = kind;
      if (precip === "snow") {
        m.setRain?.(null);
        m.setSnow?.({ density: 0.6, intensity: 0.85, "flake-size": 0.7, vignette: 0.3 });
      } else if (precip === "rain") {
        m.setSnow?.(null);
        m.setRain?.({ density: k === "drizzle" ? 0.3 : 0.6, intensity: 0.8, vignette: 0.3 });
      } else {
        m.setRain?.(null);
        m.setSnow?.(null);
      }
    } catch {}
  }, [kind, precip, ready]);

  /* ---------- flight route ---------- */
  useEffect(() => {
    const m = map.current, L = lib.current;
    if (!m || !L || !ready) return;
    if (route) {
      introDone.current = true;
      window.clearTimeout(introTimer.current);
    }
    routeMarkers.current.forEach((r) => r.remove());
    routeMarkers.current = [];
    const data: any = { type: "FeatureCollection", features: [] };
    if (route) {
      data.features.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: arc([route.from.lng, route.from.lat], [route.to.lng, route.to.lat]) } });
      for (const a of [route.from, route.to]) {
        const el = document.createElement("div");
        el.className = "airport";
        el.innerHTML = `<img alt="" /><b></b><span></span>`;
        (el.querySelector("img") as HTMLImageElement).src = a.flag;
        (el.querySelector("b") as HTMLElement).textContent = a.code;
        (el.querySelector("span") as HTMLElement).textContent = a.label;
        routeMarkers.current.push(new L.Marker({ element: el }).setLngLat([a.lng, a.lat]).addTo(m));
      }
    }
    const draw = () => {
    const src = m.getSource("route");
    if (src) src.setData(data);
    else {
      m.addSource("route", { type: "geojson", data });
      m.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        ...(TOKEN ? { slot: "top" } : {}),
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#141414", "line-width": 2.6, "line-dasharray": [1.4, 1.8] },
      });
    }
    };
    try {
      draw();
    } catch {
      // style still busy (e.g. Mapbox Standard imports): retry once it settles
      m.once("idle", () => {
        try {
          draw();
        } catch {}
      });
    }
    if (!route && hadRoute.current) {
      const v = cityView.current;
      m.flyTo({ center: v.center, zoom: v.zoom, pitch: v.pitch, bearing: v.bearing, duration: 2200, essential: true });
    }
    hadRoute.current = !!route;
    if (route) {
      const lngs = [route.from.lng, route.to.lng], lats = [route.from.lat, route.to.lat];
      m.fitBounds(
        [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ],
        { padding: { top: 110, bottom: 110, left: 110, right: 110 }, pitch: 0, bearing: 0, duration: 2200, maxZoom: 6.5 },
      );
    }
  }, [route, ready]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-3xl bg-card">
      {/* starfield behind the globe */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 10%, #4b4c86 0%, #24254a 35%, #0c0c1c 75%)",
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 opacity-80"
        style={{
          backgroundImage:
            "radial-gradient(1px 1px at 12% 18%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 28% 8%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 44% 22%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 63% 12%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 78% 28%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 90% 9%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 7% 62%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 94% 70%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 20% 88%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 84% 92%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 52% 5%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 36% 94%,#fff 50%,transparent 51%)",
        }}
      />
      <div ref={box} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      <div className={`pointer-events-none absolute inset-0 grid place-items-center text-xs text-white/60 transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}>
        Loading the map
      </div>
      {/* clouds, fog, lightning, night glow (both engines) */}
      {ready && fxHost && createPortal(<Atmosphere kind={kind} phase={phase} />, fxHost)}
      {ready && fxHost && ride && (
        <Journey key={ride.id} map={map.current} lib={lib.current} host={fxHost} target={ride} mapbox={!!TOKEN} onClose={() => onRideEnd?.()} />
      )}
      {/* precipitation overlay for the free map engine (Mapbox draws its own) */}
      {!TOKEN && ready && precip && <Precip kind={precip} />}

      {weather && code != null && kind && (
        <div className="absolute top-4 right-4 z-10 flex flex-col items-end gap-2">
          <button
            onClick={() => setMenu((x) => !x)}
            aria-expanded={menu}
            aria-label="Weather and time of day"
            className="animate-fade flex items-center gap-2 rounded-full bg-[rgba(30,30,30,0.62)] py-1.5 pr-3.5 pl-2.5 text-[13px] font-medium text-white shadow-[0_6px_20px_rgba(0,0,0,0.25)] backdrop-blur-md backdrop-saturate-150 transition-colors hover:bg-[rgba(30,30,30,0.8)]"
          >
            <WeatherIcon code={code} isDay={phase !== "night"} size={17} />
            <span>{weather.temp}°</span>
            <span className="font-normal text-white/70">
              {cityObj.name} · {wLabel[kind]}
              {phase !== "day" && ` · ${PHASE_LABEL[phase]}`}
            </span>
            {(lightMode !== "auto" || skyMode !== "live") && <span aria-label="Preview" className="size-1.5 rounded-full bg-pin" />}
          </button>
          {menu && (
            <div className="animate-pop w-[300px] rounded-2xl bg-[rgba(24,24,24,0.82)] p-3 text-white shadow-[0_12px_32px_rgba(0,0,0,0.35)] ring-1 ring-white/10 backdrop-blur-md backdrop-saturate-150">
              <MenuRow label="Time of day" value={lightMode} onChange={setLightMode} items={LIGHT_ITEMS} />
              <MenuRow label="Weather" value={skyMode} onChange={setSkyMode} items={SKY_ITEMS} />
              <p className="mt-2.5 px-1 text-[11px] leading-snug text-white/50">
                Auto and Live follow {cityObj.name} right now. Pick another to preview it on the map.
              </p>
            </div>
          )}
        </div>
      )}
      <div className={`pointer-events-none absolute right-16 bottom-2 z-10 text-[10px] transition-colors duration-700 ${phase === "night" ? "text-white/45" : "text-black/45"}`}>
        Weather by Open-Meteo
      </div>

      <div className="absolute right-4 bottom-5 z-10 grid gap-2.5">
        {[
          ["Zoom in", "+", () => map.current?.zoomIn()],
          ["Zoom out", "−", () => map.current?.zoomOut()],
        ].map(([label, sym, fn]) => (
          <button
            key={label as string}
            aria-label={label as string}
            onClick={fn as () => void}
            className="grid size-10 place-items-center rounded-full bg-[rgba(40,40,40,0.62)] text-xl text-white backdrop-blur-sm backdrop-saturate-150 transition-colors hover:bg-[rgba(40,40,40,0.85)]"
          >
            {sym as string}
          </button>
        ))}
      </div>
    </div>
  );
}

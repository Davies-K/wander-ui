/* ------------------------------------------------------------------ */
/* Fallback skin (no Mapbox token): OpenFreeMap "liberty" recoloured  */
/* to look like Mapbox Standard, with a palette per time of day.       */
/* Mapbox itself does this with its `lightPreset` config instead.      */
/* ------------------------------------------------------------------ */
import type { Phase } from "@/lib/weather";

export const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

/** Basemap points of interest we keep: only a few major landmarks. */
const LANDMARKS = ["attraction", "museum", "castle", "monument", "art_gallery", "theatre", "stadium", "zoo", "place_of_worship"];

type Pal = {
  bg: string; water: string; park: string; residential: string; building: string; zone: string; sand: string; ice: string;
  ext: [string, string, string, string]; motorway: string; trunk: string; halo: string; text?: string;
  /** everything not named above (minor roads, casings, borders…) goes through this */
  other: (r: number, g: number, b: number) => [number, number, number];
  sky: { sky: string; horizon: string; fog: string };
  light: { color: string; intensity: number };
  raster: number;
};

const PAL: Record<Phase, Pal> = {
  day: {
    bg: "#f3ecdf", water: "#a3d2f2", park: "#cfe6b4", residential: "#f0e7d8", building: "#e5ddd2", zone: "#ebe2f1", sand: "#f6e9c6", ice: "#f7f7f7",
    ext: ["#eadfcf", "#dcd3c6", "#cfcbe3", "#b9c6e2"], motorway: "#f6d68a", trunk: "#fbe6b2", halo: "#fbf7ef",
    other: (r, g, b) => [r, g, b],
    sky: { sky: "#20204a", horizon: "#dfe3ff", fog: "#efe9de" },
    light: { color: "#ffffff", intensity: 0.5 },
    raster: 0.55,
  },
  dawn: {
    bg: "#efdcd2", water: "#9cc0e6", park: "#c2d6ac", residential: "#ecd8cc", building: "#e0cbc4", zone: "#e4d3e4", sand: "#f1dcbc", ice: "#f3eef0",
    ext: ["#e6d0c6", "#d8c0b8", "#c8bad6", "#b0b8dc"], motorway: "#f4c483", trunk: "#f8dbb0", halo: "#f8ece6",
    other: (r, g, b) => [r * 0.97, g * 0.9, b * 0.9 + 6],
    sky: { sky: "#3a3a72", horizon: "#ffc9a8", fog: "#f2dccf" },
    light: { color: "#fff0e4", intensity: 0.46 },
    raster: 0.5,
  },
  dusk: {
    bg: "#e8d8d0", water: "#86a6d2", park: "#b4c6a0", residential: "#e3d1c8", building: "#d8c8c4", zone: "#d4c0d6", sand: "#e6c9a8", ice: "#e8e0e6",
    ext: ["#dcd2d2", "#d0c8cc", "#c2bed6", "#adb3d8"], motorway: "#f0a868", trunk: "#f2c494", halo: "#efdcd6",
    other: (r, g, b) => [r * 0.9, g * 0.8, b * 0.84 + 8],
    sky: { sky: "#2a2350", horizon: "#f59a72", fog: "#dcbfb4" },
    light: { color: "#ffe0cc", intensity: 0.42 },
    raster: 0.4,
  },
  night: {
    bg: "#1c2232", water: "#0e1829", park: "#1b2a29", residential: "#1f2535", building: "#262d40", zone: "#241f36", sand: "#2c2a28", ice: "#2b3040",
    ext: ["#2a2f3c", "#2f3443", "#343a4c", "#3b4256"], motorway: "#9a7330", trunk: "#5e5136", halo: "#0f131d", text: "#c3cbdd",
    other: (r, g, b) => [r * 0.2 + 22, g * 0.2 + 27, b * 0.22 + 42],
    sky: { sky: "#03040c", horizon: "#27324f", fog: "#1c2232" },
    light: { color: "#d4dbf2", intensity: 0.22 },
    raster: 0.25,
  },
};

/* ---------- colour helpers (the browser's canvas parses any CSS colour) ---------- */
let ctx: CanvasRenderingContext2D | null = null;
function parse(s: string): [number, number, number, number] | null {
  if (typeof document === "undefined") return null;
  ctx ||= document.createElement("canvas").getContext("2d");
  if (!ctx) return null;
  const SENT = "#010203";
  ctx.fillStyle = SENT;
  ctx.fillStyle = s;
  const v = String(ctx.fillStyle);
  if (v === SENT && s.toLowerCase() !== SENT) return null;
  if (v.startsWith("#")) return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1];
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = "1"] = m[1].split(",").map((x) => x.trim());
  return [+r, +g, +b, +a];
}
const clamp = (x: number) => Math.max(0, Math.min(255, Math.round(x)));
const LOOKS_LIKE_COLOR = /^(#|rgb|hsl)|^[a-z]+$/i;
/** Map every colour literal inside a value or expression through fn. */
function mapColors(v: any, fn: (r: number, g: number, b: number) => [number, number, number]): any {
  if (typeof v === "string") {
    if (!LOOKS_LIKE_COLOR.test(v)) return v;
    const c = parse(v);
    if (!c) return v;
    const [r, g, b] = fn(c[0], c[1], c[2]);
    return `rgba(${clamp(r)},${clamp(g)},${clamp(b)},${c[3]})`;
  }
  if (Array.isArray(v)) {
    // keep operator names and property names ("get", "class"…) untouched
    return v.map((x, i) => (i === 0 && typeof x === "string" ? x : mapColors(x, fn)));
  }
  return v;
}

/** Structural tweaks that don't depend on the time of day. */
export function prepare(raw: any) {
  // basemap POIs: keep only a few major landmarks (top-ranked layer, landmark classes);
  // drop shops, cafes, transit and the lower-ranked layers so our own pins stay the focus
  raw.layers = (raw.layers as any[]).filter((l) => l["source-layer"] !== "poi" || l.id === "poi_r1");
  const poi = (raw.layers as any[]).find((l) => l.id === "poi_r1");
  if (poi) {
    poi.minzoom = 14;
    poi.filter = ["all", poi.filter, ["match", ["get", "class"], LANDMARKS, true, false]];
    poi.layout = { ...poi.layout, "symbol-sort-key": ["get", "rank"], "text-padding": 24, "icon-padding": 24 };
  }
  for (const l of raw.layers as any[]) if (l.type === "fill-extrusion") l.minzoom = 13;
  raw.projection = { type: "globe" };
  return raw;
}

/** A copy of the prepared style, coloured for a time of day. */
export function skin(raw: any, phase: Phase) {
  const P = PAL[phase];
  const s = structuredClone(raw);
  for (const l of s.layers as any[]) {
    const id: string = l.id;
    const p = (l.paint ||= {});
    // anything we don't name explicitly still follows the time of day
    for (const k of Object.keys(p)) if (k.endsWith("color")) p[k] = mapColors(p[k], P.other);
    if (l.type === "background") p["background-color"] = P.bg;
    else if (l.type === "fill") {
      // pattern fills (pedestrian areas, wetland) glare white on a dark map: fade them at night
      if (p["fill-pattern"]) {
        const base = (raw.layers as any[]).find((x) => x.id === id)?.paint?.["fill-opacity"] ?? 1;
        p["fill-opacity"] = phase === "night" ? 0.12 : base;
      }
      if (/water/.test(id)) p["fill-color"] = P.water;
      else if (/park|grass|wood|forest|cemetery|pitch|garden|scrub/.test(id)) p["fill-color"] = P.park;
      else if (/residential/.test(id)) p["fill-color"] = P.residential;
      else if (/building/.test(id)) p["fill-color"] = P.building;
      else if (/aeroway|industrial|commercial|retail|railway/.test(id)) p["fill-color"] = P.zone;
      else if (/sand|beach/.test(id)) p["fill-color"] = P.sand;
      else if (/ice|glacier/.test(id)) p["fill-color"] = P.ice;
    } else if (l.type === "fill-extrusion") {
      p["fill-extrusion-color"] = [
        "interpolate", ["linear"], ["coalesce", ["get", "render_height"], 0],
        0, P.ext[0], 15, P.ext[1], 30, P.ext[2], 80, P.ext[3],
      ];
      p["fill-extrusion-opacity"] = 0.95;
      p["fill-extrusion-vertical-gradient"] = true;
    } else if (l.type === "line") {
      if (/water/.test(id)) p["line-color"] = P.water;
      else if (/motorway/.test(id) && !/casing/.test(id)) p["line-color"] = P.motorway;
      else if (/(trunk|primary)/.test(id) && !/casing/.test(id)) p["line-color"] = P.trunk;
    } else if (l.type === "raster") {
      p["raster-opacity"] = ["interpolate", ["linear"], ["zoom"], 0, P.raster, 6, P.raster * 0.27];
    } else if (l.type === "symbol") {
      if (p["text-halo-color"]) p["text-halo-color"] = P.halo;
      if (P.text && p["text-color"]) p["text-color"] = P.text;
      if (P.text) p["icon-opacity"] = 0.8;
    }
  }
  s.sky = {
    "sky-color": P.sky.sky,
    "horizon-color": P.sky.horizon,
    "fog-color": P.sky.fog,
    "sky-horizon-blend": 0.6,
    "horizon-fog-blend": 0.6,
    "fog-ground-blend": 0.75,
    "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 5, 1, 8, 0],
  };
  s.light = { anchor: "viewport", position: [1.15, 210, 30], ...P.light };
  return s;
}

/** Recolour a live map in place (keeps sources, our own layers and markers). */
export function applySkin(m: any, raw: any, phase: Phase) {
  const s = skin(raw, phase);
  for (const l of s.layers as any[]) {
    if (!m.getLayer(l.id)) continue;
    for (const [k, v] of Object.entries(l.paint ?? {})) {
      try {
        m.setPaintProperty(l.id, k, v);
      } catch {}
    }
  }
  try {
    m.setSky(s.sky);
  } catch {}
  try {
    m.setLight(s.light);
  } catch {}
}

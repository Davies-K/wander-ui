# Wander: CLAUDE.md

Investor demo of a "explore Europe" app: hotspots, free things to do, nightlife, food, events, deals and flights, on a 3D map. Default city is **Berlin**. **Front-end only. No backend, no auth, no database.** All content is dummy data in `data/`. Do not add API routes, servers, or sign-in.

The visual reference is **roundplaces.com** (Explore, Events, Deals, Flights, Ask). We copy its layout, spacing, type and interactions closely, but **never its name, logo or wordmark**. Our brand is "Wander" (renamed from "Rove"; saved places migrate from the old `rove:saved` key) with its own compass logo (`components/icons.tsx` → `Logo`).

## Commands

```bash
npm install
cp .env.example .env.local   # add NEXT_PUBLIC_MAPBOX_TOKEN (pk.…) for the real 3D map
npm run dev                  # http://localhost:3000
npm run build                # must pass with zero TS errors before you finish a task
```

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript strict
- Tailwind CSS v4 (`@import "tailwindcss"` + `@theme` tokens in `app/globals.css`, PostCSS plugin). No tailwind.config file.
- Fonts bundled via `@fontsource-variable/inter` and `@fontsource-variable/newsreader` (no Google Fonts at runtime)
- Map: `mapbox-gl` v3 (Mapbox Standard style) when `NEXT_PUBLIC_MAPBOX_TOKEN` is set, otherwise `maplibre-gl` v5 with OpenFreeMap tiles restyled to look similar
- `supercluster` for pin clustering
- Weather: Open-Meteo (free, keyless) fetched in the browser
- Photos: Unsplash URLs (`images.unsplash.com/photo-…`), flags from `flagcdn.com`

## Layout & structure

```
app/
  layout.tsx          StoreProvider + <Shell> (Suspense, because Shell uses useSearchParams)
  globals.css         design tokens (@theme), keyframes, map pin/cluster/airport CSS
  page.tsx            Ask (chat with canned streamed answers)
  explore/page.tsx    Explore
  events/page.tsx     Events
  deals/page.tsx      Deals (full width; map slides away)
  flights/page.tsx    Flights (draws a route arc on the map)
components/
  Shell.tsx           persistent shell: left panel, ONE map instance, detail sheet, dock, toast; TopBar
  map/MapCanvas.tsx   map engine (Mapbox or MapLibre), pins + clustering, intro fly-in, selection swoop, route, weather
  map/Precip.tsx      canvas rain/snow overlay (MapLibre only; Mapbox uses setRain/setSnow)
  map/Atmosphere.tsx  clouds, fog, lightning, night/dusk light (under the pins)
  map/skin.ts         free-basemap palettes per time of day, POI trimming
  map/tram3d.ts       canvas 3D tram renderer used by Journey
  map/Journey.tsx     "Directions" ride: demo tram line hub → place, animated 3-car tram, follow-cam, glass pop-ups, journey card
  sheets/             PlaceSheet, EventSheet (float over the map), DealModal (centered dialog), parts.tsx
  ui/index.tsx        Img (fade-in + shimmer), Segmented (sliding pill), LineTabs, Chip, Btn, Verified, SectionHead, Stepper, tone()
  icons.tsx           all SVG icons (stroke 1.7, currentColor)
data/                 places.ts, events.ts, deals.ts, flights.ts (all demo data)
lib/
  theme.ts            light/dark: themeScript (no-flash), useTheme() toggle
  store.tsx           React context: city, pins, hoverId, route, focus, toast, mapOpen, saved; useMapPins, useToday, openParam/closeParams
  dates.ts            date helpers; weekendRange()
  weather.tsx         useWeather/fetchWeather, WMO code → kind/label/icon, precipOf()
```

### How the pieces talk

- **The map never unmounts.** It lives in `Shell`; pages only *tell* it what to show:
  - `useMapPins(pins)` sets the pins for the current page (each pin has `onPick`).
  - `setRoute({from,to})` / `setRoute(null)` for Flights.
  - `setHoverId(id)` from list rows highlights the matching pin.
  - `setCity(name)` flies the map to that city (cities list in `data/places.ts`).
- **Selection is URL-driven**: `?place=<id>`, `?event=<id>`, `?deal=<id>`. Use `openParam(kind, id)` / `closeParams()` (they use `window.history.pushState`, which Next's `useSearchParams` follows, so no router round-trip). `Shell` reads the params, renders the sheet, and passes `selected` to `MapCanvas`, which swoops into a pitched 3D view. Esc and the back button close the sheet.
- **Dates are relative**: events have `day` (offset from today) and optional `days` (multi-day). Use `useToday()` (client-only, returns `null` on the server) so nothing mismatches on hydration. Show shimmer placeholders while it's `null`.

## Map behaviour (MapCanvas)

- Starts as a globe (zoom 1.25), and after `load` **flies into Berlin** (zoom 11.6, pitch 32). The intro is skipped if a route or selection already took the camera (`introDone`, `introTimer`).
- **Clustering**: below `CLUSTER_MAX_ZOOM = 8` pins merge via supercluster (radius 70). Above it, every pin is shown. A cluster click zooms into it. Marker keys: pin id, or `c:<cluster_id>:<count>`.
- Pins are HTML markers styled like the reference: 56px rounded photo tile, label pill under it, yellow ring when active (`.pin`, `.is-active`, `.is-hover`, `.is-dim`, `.zoomed-out` hides labels below zoom 9.5).
- Selection: `flyTo` zoom 16.2, pitch 62, bearing −18, left padding 420 on desktop so the pin sits right of the sheet. Closing flies back to the city view.
- Mapbox Standard config: `lightPreset` day (dusk at night via weather `is_day`), `show3dObjects/Buildings/Facades/Landmarks/Trees` all true.
- Weather & time of day: pill top-right ("Weather by Open-Meteo" credit). Clicking it opens a menu to preview Time of day (Auto/Dawn/Day/Dusk/Night) and Weather (Live/Clear/Cloudy/Fog/Rain/Snow/Storm); Auto/Live follow the city now (`weather.phase` from Open-Meteo sunrise/sunset).
  - Mapbox: `lightPreset` = phase, native `setRain`/`setSnow`. Free map: `components/map/skin.ts` recolours the basemap per phase in place (`applySkin`, no style reload), `Precip` draws rain/snow.
  - `Atmosphere.tsx` (cloud shadows, fog, lightning, night vignette, dusk glow) is portalled right after the GL canvas, i.e. over the tiles but **under the pins**.
- Top-bar account button shows the product owner's memoji (`public/avatar/memoji.png`, from their portfolio) on a pale blue circle; `.avatar-head` in globals.css gives it an idle bob and a nod on hover.
- **Directions ride** (`Journey.tsx`): the Directions button (Shell) sets `ride`; MapCanvas mounts `<Journey>` (keyed by place id). Line = S-curve Bézier from a hub (Alexanderplatz, else Hbf if the place is <1.4 km away) with stops at `STOP_AT`; the tram runs start to end in one eased move (`RIDE_MS`, no dwelling) after a short overview. Card header image: `public/ride/tram-head.png` (product owner's photo, cropped). The tram is drawn in 3D by `map/tram3d.ts` on a 2D canvas right above the Atmosphere host (under pins): each car footprint follows the line (bends on curves), is projected with `map.project`, and extruded upward by `sin(pitch)` with shaded walls (skirt / yellow / window band), roof strip, pantograph box and head/tail lights. Not a map 3D layer on purpose: the demo line crosses blocks, so real 3D buildings would hide it. Follow-cam stops when the user drags/scrolls. Ends on close, place change or sheet close; cleanup removes all `ride-*` layers/sources. Labelled "Demo route and times".
- Basemap POIs are trimmed to a few major landmarks (`prepare()` in skin.ts; Mapbox: POI labels off, landmark icons on).
- `.pin` must stay `position:absolute; top:0; left:0` — the engine positions markers via transform only; `relative` stacks them in flow and they drift off their lat/lng.
- The GL container is forced to `position:absolute; inset:0` (inline + CSS with `!important`), because mapbox/maplibre CSS sets `position:relative` and would collapse the height.
- `ResizeObserver` calls `map.resize()` when the box changes.

## Design tokens (measured from the reference)

All greys are oklch with zero chroma. Use the Tailwind names, not hex. The table shows the **dark** values; `:root[data-theme="light"]` in globals.css redefines every token for light mode:

| token | value | use |
|---|---|---|
| `bg` | oklch(0.19) | page |
| `surface` | oklch(0.215) | inputs, cards, sheet |
| `card` | oklch(0.26) | image placeholders, buttons |
| `raised` | oklch(0.24) | map pins/labels |
| `line` | oklch(0.29) | borders (use `ring-1 ring-line`) |
| `line-strong` | oklch(0.4) | search field border |
| `ink` / `ink-2` | 0.96 / 0.91 | text |
| `soft` / `muted` | 0.77 / 0.64 | secondary text |
| `verified` | rgb(8 124 84) | Verified badge |
| `pin` | oklch(0.85 0.17 92) | active pin ring |

- Extra tokens: `hover` (hover grey), `dock`/`dock-pill`, `good`/`good-soft`/`good-bg`/`good-line` (green "Free"/"Cheapest" accents), `logo-face`/`logo-needle`.
- **Light / dark mode**: `<html data-theme>` is set before first paint by `themeScript` (lib/theme.ts, inlined in layout.tsx): saved choice (`wander:theme`) else the system preference. The sun/moon button in `TopBar` toggles and saves it (`useTheme()`). Prefer tokens; where a colour must be hand-picked per theme use the `light:` variant (e.g. `tone()` tag chips). White text over photos and the glass controls on the map stay as they are in both themes. The map's look follows the city's real time of day, not the UI theme.
- Type: body **Inter 14px**, letter-spacing −0.15px. Headings **Newsreader 500** (`font-serif`): h1 28px, section h2 22px, sheet title 26px. Card titles Inter 14–15px 500/600. Meta 12–13px.
- Radii: cards 16px (`rounded-2xl`), event posters 14px, sheet 24px, pills full. Buttons 44px tall (`Btn`), chips 32px, segmented 40px with a 32px sliding pill.
- Easing: `ease-out` = cubic-bezier(0.22,1,0.36,1), 150–300ms. Animations: `animate-rise`, `animate-fade`, `animate-sheet`, `animate-sheet-up`, `animate-pop`, `.shimmer`.
- Panel width `--panel`: 560px ≥1280, 460px ≥1024, full width below (the map becomes a full-screen overlay opened by the "Map" button).
- Sheet: `left: var(--panel)+16px`, top/bottom 16px, 400px wide, `bg-surface ring-1 ring-line rounded-3xl`, big shadow.
- Dock: centred under the panel, 72×52 items, a sliding active pill.

## Conventions

- Client components (`"use client"`) for every page; data is static imports.
- Tailwind only, no CSS modules. Global CSS only for map DOM (markers are created with `document.createElement`).
- Arbitrary colours: `bg-[oklch(0.3_0.06_155/0.4)]` (alpha inside the parens).
- Keep images going through `<Img>` (lazy load, fade in, shimmer). Unsplash sizing is added automatically.
- Mark demo data honestly in the UI (small "Demo data…" lines). No fake reviews or testimonials, and no real people's photos.
- Don't break: one map instance, URL-driven sheets, `useToday()` for dates, `npm run build` passing.

## Known gaps / not verified yet

- The 3D Mapbox view, live photos and weather were never seen rendering in the build sandbox (network-blocked there). Verify in a real browser with a token.
- Mapbox `setRain` / `setSnow` are optional-chained; check they work on the installed mapbox-gl version.
- Ask answers are keyword-matched templates (`answer()` in `app/page.tsx`), not an LLM.
- Place sheets have one photo each (no carousel yet). Deals have no map pins.
- No tests.

## Ideas queued (from the product owner)

- Keep tightening visual parity with the reference on every screen (screenshots side by side).
- More Berlin data (places, events) and per-area browsing.
- Smoothness is a priority: no layout shift, 60fps map moves, instant tab switches.

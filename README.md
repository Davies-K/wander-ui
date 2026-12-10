# Rove: explore Berlin & Europe (investor demo)

Front-end only. No backend, no sign-in. All content lives in `data/` and is demo data.

## Run

```bash
npm install
cp .env.example .env.local   # optional: paste a Mapbox token for the full 3D city
npm run dev
```

Open http://localhost:3000

## The map

- **With `NEXT_PUBLIC_MAPBOX_TOKEN`** → Mapbox Standard style: textured 3D buildings, 3D landmarks, trees,
  globe with atmosphere, live rain/snow. This is the same map skin as the reference.
- **Without a token** → MapLibre + OpenFreeMap tiles, recoloured to match, with extruded 3D buildings.

On load the globe flies into Berlin. Opening a place or event swoops into a pitched 3D view.

## Tabs

| Tab | What it does |
|---|---|
| Ask | Chat with canned, streamed answers built from the demo data; results pin on the map |
| Explore | Free / Hotspots / Nightlife / Food, filters (city, area, offers, verified), compact view |
| Deals | Full-width deals grid with filters and sort; claim a deal to get a (fake) code |
| Events | Today / This weekend / Next 7 days, category chips with counts, ticket sheet |
| Flights | From/To, cheapest-per-day strip, results list, route arc drawn on the map |

Weather is live from Open-Meteo (free, no key): map pill, per-event forecast, rain/snow on the map.

## Deploy

Push to GitHub, import on vercel.com, add `NEXT_PUBLIC_MAPBOX_TOKEN` in the project's environment variables.

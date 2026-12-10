# Wander

Explore Berlin and the rest of Europe on a 3D map: places to go, food, nightlife, events, deals and flights.

**Live demo: https://davies-k.github.io/wander-ui/**

![A place in Kreuzberg open on the 3D map](docs/screenshots/map-day.jpg)

This is a front-end demo. Places, events, deals and flights are sample data; the weather is live from [Open-Meteo](https://open-meteo.com).

## What's inside

- **Ask**: a chat with pre-written answers that pins its suggestions on the map
- **Explore**: hotspots, free things to do, nightlife and food
- **Events**: what's on today, this weekend and over the next week
- **Deals**: offers you can filter and claim
- **Flights**: fares by day, with the route drawn on the map

## Screenshots

| | |
|---|---|
| ![Explore tab with places pinned on the Berlin map](docs/screenshots/explore.jpg) **Explore** | ![Tram animation travelling to a place](docs/screenshots/tram-ride.jpg) **Directions by tram** |
| ![3D map in night colours](docs/screenshots/map-night.jpg) **The map at night** | ![Chat answer about clubs this weekend](docs/screenshots/ask.jpg) **Ask** |
| ![Events this weekend](docs/screenshots/events.jpg) **Events** | ![Grid of deals](docs/screenshots/deals.jpg) **Deals** |
| ![Flights from Berlin to Lisbon](docs/screenshots/flights.jpg) **Flights** | |

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

The map works without any setup. For the detailed 3D city, copy `.env.example` to `.env.local` and add a Mapbox public token.

## Deploy

```bash
npm run deploy
```

This builds the static site and publishes it to the `gh-pages` branch, which GitHub Pages serves.

## Built with

Next.js, React, TypeScript, Tailwind CSS, MapLibre and Mapbox GL

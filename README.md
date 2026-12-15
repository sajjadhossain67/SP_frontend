# SP_frontend — Spotter Weather-Aware Truck Routing UI

React + TypeScript + Tailwind CSS + Leaflet frontend for comparing 3 weather-scored truck routes with an interactive 0–48 hour corridor weather heatmap.

## Features

- Origin & destination autocomplete, departure date/time picker, load weight presets, and `10 / 25 / 50 mi` checkpoint sampling intervals.
- 3 ranked route comparison cards with recommendation reasoning, proportional risk-miles bars, ETAs, and clickable checkpoint lists.
- Interactive Leaflet map with risk-colored active route segments, clickable alternate routes, checkpoint popups, and a live truck position marker synced to the forecast slider.
- Custom HTML5 Canvas corridor heatmap layer supporting smooth 60fps scrubbing across `0–48h` in `Risk`, `Wind`, `Rain`, and `Snow` modes.

## Local Setup

```bash
npm install
npm run dev
```

By default, Vite proxies `/api/*` to `http://127.0.0.1:8000`. For production deployments, set `VITE_API_BASE_URL` in `.env` (see `.env.example`).

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Type-check and build for production
- `npm run lint` — Run linter

# Tomato Live — web

Next.js 16 + React 19 frontend for the Tomato.a3 dispatch backend.

## Routes

- `/` — landing (hairline, warm-glow, editorial display font)
- `/order/[id]` — live order tracking. `/order/demo` runs a synthetic SSE stream; a real id streams from the backend when `NEXT_PUBLIC_API_URL` is set, with automatic fallback to the demo stream on connection error.
- `/rider` — rider dashboard: online/offline toggle, bottom-sheet dispatch offer card with 22 s countdown, active-delivery top bar, shift stats.

## Stack

- Next.js 16.5 (Turbopack, Cache Components, agentFeedback)
- Tailwind v4 (`@theme inline`) + shadcn base-nova on `@base-ui/react`
- MapLibre GL v5 via `react-map-gl/maplibre` with the public CartoDB dark-matter style (no API key)
- `openapi-typescript` + `openapi-fetch` for the typed API client, generated from `../api/docs/openapi.yaml` by `pnpm gen`

## Dev

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm typecheck  # tsc --noEmit
pnpm build
```

`NEXT_PUBLIC_API_URL` controls the backend the browser talks to. When unset, order tracking falls back to the synthetic demo stream.

## Deploy

Configured for Vercel (`vercel.json`). Set `NEXT_PUBLIC_API_URL` in the project settings. `pnpm@12` and Node 26 pinned via the monorepo's `.mise.toml`.

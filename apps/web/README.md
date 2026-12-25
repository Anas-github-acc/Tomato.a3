# @tomato/web

Next.js 15 (App Router) frontend for Tomato Live.

## Dev

From the repo root:

```bash
task web:install   # one-time
task web:dev       # http://localhost:3000
```

The API base URL comes from `NEXT_PUBLIC_API_URL` (see `.env.example`).

## Typed API client

Types are generated from `apps/api/docs/openapi.yaml` and committed at
`lib/api/schema.d.ts`. Regenerate after spec changes:

```bash
task web:gen
```

CI fails if the generated file drifts from the spec.

Use the client:

```ts
import { api } from "@/lib/api/client";

const { data, error } = await api.GET("/orders/{id}", {
  params: { path: { id: "..." } },
});
```

## Deploy

Vercel is wired to the repo. Set the project root to `apps/web` and
add an "Ignored Build Step" that only builds when `apps/web/**` or
`apps/api/docs/openapi.yaml` changes.

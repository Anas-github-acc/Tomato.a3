import createClient from "openapi-fetch";
import type { paths } from "./schema";

// Base URL comes from the environment; falls back to local dev.
// NEXT_PUBLIC_ so the browser bundle also sees it.
const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

// Typed client. Every call to client.GET / POST / etc. is checked against
// the OpenAPI spec at apps/api/docs/openapi.yaml.
// Regenerate the types with `task web:gen` (or `pnpm gen`).
export const api = createClient<paths>({ baseUrl });

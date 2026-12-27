import { getToken } from "@/lib/auth/client";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  code: string;
  status: number;
  details?: Record<string, unknown>;
  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface FetchInit extends Omit<RequestInit, "body"> {
  json?: unknown; // JSON-encoded automatically
  body?: BodyInit | null;
  idempotencyKey?: string;
}

export async function authFetch<T = unknown>(path: string, init: FetchInit = {}): Promise<T> {
  const { json, idempotencyKey, ...rest } = init;
  const token = getToken();
  const headers = new Headers(rest.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (json !== undefined) headers.set("Content-Type", "application/json");
  if (idempotencyKey) headers.set("Idempotency-Key", idempotencyKey);
  const res = await fetch(`${BASE}${path}`, {
    ...rest,
    headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const text = await res.text();
  const data = text ? safeParse(text) : undefined;
  if (!res.ok) {
    // Accept both { error: { code, message } } and a flat { code, message }.
    const body = data as { error?: unknown } | undefined;
    const err = (body?.error ?? body ?? {}) as {
      code?: unknown;
      message?: unknown;
      details?: Record<string, unknown>;
    };
    throw new ApiError(
      res.status,
      String(err.code ?? "REQUEST_FAILED"),
      String(err.message ?? res.statusText),
      err.details,
    );
  }
  return data as T;
}

function safeParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return {};
  }
}

export function sseUrl(path: string): string {
  return `${BASE}${path}`;
}

export const API_BASE = BASE;

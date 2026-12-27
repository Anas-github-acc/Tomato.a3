// Tiny client helper that talks to /api/auth/* on the backend and keeps the
// session in localStorage. The browser bundle reads NEXT_PUBLIC_API_URL; the
// backend already allow-lists https://tomato.anasahamad.tech for CORS.

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

const TOKEN_KEY = "tomato:token";
const USER_KEY = "tomato:user";

export type Role = "customer" | "rider" | "restaurant";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  name: string;
  profile_id?: string;
}

export interface Session {
  token: string;
  user: AuthUser;
}

export class AuthError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthError("NETWORK", "Could not reach the server. Try again.");
  }
  const text = await res.text();
  const data = text ? (safeParse(text) as Record<string, unknown>) : {};
  if (!res.ok) {
    // Backend wraps errors as {error: {code, message, details}}; also tolerate a flat shape.
    const envelope = (data?.error ?? data) as Record<string, unknown>;
    const code = String(envelope?.code ?? "REQUEST_FAILED");
    const msg = String(envelope?.message ?? "Something went wrong.");
    throw new AuthError(code, msg);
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

export async function register(input: {
  name: string;
  email: string;
  password: string;
  role: Role;
}): Promise<Session> {
  const session = await post<Session>("/api/auth/register", input);
  setSession(session);
  return session;
}

export async function login(input: {
  email: string;
  password: string;
}): Promise<Session> {
  const session = await post<Session>("/api/auth/login", input);
  setSession(session);
  return session;
}

export function setSession(session: Session): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_KEY, session.token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(session.user));
  window.dispatchEvent(new Event("tomato:session"));
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function logout(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event("tomato:session"));
}

export function landingPathFor(role: Role): string {
  switch (role) {
    case "rider":
      return "/rider";
    case "restaurant":
      return "/order/demo";
    default:
      return "/order/demo";
  }
}

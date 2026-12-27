"use client";

import { useEffect, useState } from "react";
import { getUser, logout, type AuthUser } from "@/lib/auth/client";

const SESSION_EVENT = "tomato:session";

export function useSession(): { user: AuthUser | null; ready: boolean } {
  const [session, setSession] = useState<{ user: AuthUser | null; ready: boolean }>({
    user: null,
    ready: false,
  });

  useEffect(() => {
    const sync = () => setSession({ user: getUser(), ready: true });
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(SESSION_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(SESSION_EVENT, sync);
    };
  }, []);

  return session;
}

export function signOut(): void {
  logout();
  window.dispatchEvent(new Event(SESSION_EVENT));
  window.location.href = "/";
}

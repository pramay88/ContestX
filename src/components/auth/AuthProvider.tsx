"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

type AuthUser = {
  uid: string;
  email: string | null;
  name: string | null;
  picture: string | null;
  emailVerified: boolean;
  isAdmin: boolean;
};

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
export const AUTH_STATE_CHANGED_EVENT = "contestx:auth-state-changed";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/session-info", {
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("Unable to load account state");
      const payload: { authenticated: boolean; user: AuthUser | null } = await response.json();
      setUser(payload.authenticated ? payload.user : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onAuthChange = () => void refresh();
    window.addEventListener(AUTH_STATE_CHANGED_EVENT, onAuthChange);
    return () => window.removeEventListener(AUTH_STATE_CHANGED_EVENT, onAuthChange);
  }, [refresh]);

  const value = useMemo(() => ({ user, loading, refresh }), [user, loading, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useContestXAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useContestXAuth must be used inside AuthProvider");
  return value;
}

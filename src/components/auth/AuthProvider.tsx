"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type AuthUser = {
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

  const requestController = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    // Prevent an older request from overwriting newer session state.
    requestController.current?.abort();

    const controller = new AbortController();
    requestController.current = controller;

    try {
      const response = await fetch("/api/auth/session-info", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error("Unable to load account state");
      }

      const payload: {
        authenticated: boolean;
        user: AuthUser | null;
      } = await response.json();

      if (controller.signal.aborted) return;

      setUser(
        payload.authenticated && payload.user
          ? payload.user
          : null,
      );
    } catch (error) {
      if (controller.signal.aborted) return;

      setUser(null);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);

        if (requestController.current === controller) {
          requestController.current = null;
        }
      }
    }
  }, []);

  useEffect(() => {
    void refresh();

    const onAuthChange = () => {
      void refresh();
    };

    window.addEventListener(AUTH_STATE_CHANGED_EVENT, onAuthChange);

    return () => {
      window.removeEventListener(AUTH_STATE_CHANGED_EVENT, onAuthChange);
      requestController.current?.abort();
      requestController.current = null;
    };
  }, [refresh]);

  const value = useMemo(
    () => ({
      user,
      loading,
      refresh,
    }),
    [user, loading, refresh],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useContestXAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error("useContestXAuth must be used inside AuthProvider");
  }

  return value;
}
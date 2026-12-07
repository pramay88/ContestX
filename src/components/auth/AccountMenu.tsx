
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogIn, LogOut, ShieldCheck, UserRound } from "lucide-react";
import {
  AUTH_STATE_CHANGED_EVENT,
  useContestXAuth,
} from "@/components/auth/AuthProvider";

function readCsrfCookie() {
  const value = document.cookie
    .split("; ")
    .find((part) => part.startsWith("cx_csrf="));

  return value
    ? decodeURIComponent(value.slice("cx_csrf=".length))
    : null;
}

export function AccountMenu() {
  const { user, loading } = useContestXAuth();
  const router = useRouter();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const menuRef = useRef<HTMLDetailsElement>(null);

  // Close the dropdown when clicking outside it.
  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        menuRef.current.open = false;
      }
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menuRef.current) {
        menuRef.current.open = false;
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const closeMenu = () => {
    if (menuRef.current) {
      menuRef.current.open = false;
    }
  };

  async function logout() {
    setBusy(true);
    setError("");

    try {
      const csrfInit = await fetch("/api/auth/csrf", {
        cache: "no-store",
        credentials: "same-origin",
      });

      if (!csrfInit.ok) {
        throw new Error("Could not initialize secure logout.");
      }

      const token = readCsrfCookie();

      if (!token) {
        throw new Error("Could not verify the logout request.");
      }

      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "X-CSRF-Token": token,
        },
      });

      if (!response.ok) {
        throw new Error("Logout failed. Please try again.");
      }

      window.dispatchEvent(new Event(AUTH_STATE_CHANGED_EVENT));

      router.push("/");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Logout failed."
      );
    } finally {
      setBusy(false);
    }
  }

  // All hooks are called before conditional returns.
  if (loading) {
    return (
      <span
        aria-label="Loading account"
        className="inline-block h-9 w-9 animate-pulse rounded-full bg-(--bg-card)"
      />
    );
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-2 rounded-full border border-(--border) px-4 py-2 text-sm font-semibold transition hover:border-(--accent) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
      >
        <LogIn size={16} aria-hidden="true" />
        <span>Sign in</span>
      </Link>
    );
  }

  const label = user.name?.trim() || user.email || "Your account";
  const initials = (user.name || user.email || "U")
    .slice(0, 1)
    .toUpperCase();

  return (
    <details ref={menuRef} className="cx-account-menu relative">
      <summary
        aria-label="Open account menu"
        className="box-border flex h-11 w-11 shrink-0 cursor-pointer list-none items-center justify-center
        rounded-full border border-(--border) p-1.5 transition hover:border-(--accent) focus-visible:outline-2
        focus-visible:outline-offset-2 focus-visible:outline-(--accent) sm:h-auto sm:w-auto sm:justify-start
        sm:gap-2 sm:pr-3"
      >
        {user.picture ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.picture}
            alt=""
            referrerPolicy="no-referrer"
            className="block size-8 shrink-0 aspect-square rounded-full object-cover"
          />
        ) : (
          <span className="grid size-8 shrink-0 aspect-square place-items-center rounded-full bg-(--bg-card) text-sm font-bold">
            {initials}
          </span>
        )}

        <span className="hidden max-w-32 truncate text-sm font-semibold sm:inline">
          {label}
        </span>

        <span className="sr-only">Account options</span>
      </summary>

      <div
        className="absolute right-0 top-[calc(100%+10px)] z-[70] w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-(--border) p-2 shadow-2xl"
        style={{ background: "var(--bg-card)" }}
      >
        <div className="border-b border-(--border) px-3 py-3">
          <p className="truncate text-sm font-semibold">{label}</p>

          <p className="truncate text-xs text-(--text-muted)">
            {user.email}
          </p>

          {!user.emailVerified && (
            <p className="mt-2 text-xs font-medium text-amber-600">
              Email not verified
            </p>
          )}
        </div>

        <Link
          href="/profile"
          onClick={closeMenu}
          className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-(--bg-page)"
        >
          <UserRound size={16} />
          Profile
        </Link>

        {user.isAdmin && (
          <Link
            href="/admin"
            onClick={closeMenu}
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-(--bg-page)"
          >
            <ShieldCheck size={16} />
            Admin dashboard
          </Link>
        )}

        <button
          type="button"
          onClick={() => {
            closeMenu();
            logout();
          }}
          disabled={busy}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-500/10 disabled:opacity-50"
        >
          <LogOut size={16} />
          {busy ? "Signing out…" : "Sign out"}
        </button>

        {error && (
          <p role="alert" className="px-3 py-2 text-xs text-red-600">
            {error}
          </p>
        )}
      </div>
    </details>
  );
}

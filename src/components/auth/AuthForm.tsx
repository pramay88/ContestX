"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  inMemoryPersistence,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { ArrowRight, Chrome, LoaderCircle, LockKeyhole } from "lucide-react";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { AUTH_STATE_CHANGED_EVENT } from "@/components/auth/AuthProvider";

type Mode = "login" | "register";

function getSafeNextPath(): string {
  const candidate = new URLSearchParams(window.location.search).get("next");
  if (!candidate || !candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) {
    return "/contests";
  }
  return candidate;
}

function getCsrfCookie(): string | null {
  const prefix = "cx_csrf=";
  const item = document.cookie.split("; ").find((part) => part.startsWith(prefix));
  return item ? decodeURIComponent(item.slice(prefix.length)) : null;
}

async function establishServerSession(idToken: string): Promise<void> {
  const csrfResponse = await fetch("/api/auth/csrf", {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!csrfResponse.ok) throw new Error("Unable to initialize secure sign-in.");

  const csrfToken = getCsrfCookie();
  if (!csrfToken) throw new Error("Unable to verify this sign-in request.");

  const response = await fetch("/api/auth/session", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
    },
    body: JSON.stringify({ idToken }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof payload.error === "string" ? payload.error : "Sign-in failed.");
  }
}

function friendlyError(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email or password is incorrect.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/email-already-in-use":
      return "An account already exists for this email. Try signing in instead.";
    case "auth/operation-not-allowed":
      return "This sign-in method is currently unavailable.";
    case "auth/expired-action-code":
    case "auth/invalid-action-code":
      return "This verification or reset link is invalid or has expired. Request a new one.";
    case "auth/weak-password":
      return "Choose a stronger password (at least 8 characters).";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait and try again.";
    case "auth/popup-closed-by-user":
      return "The Google sign-in window was closed before completion.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in window. Allow popups and try again.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    default:
      return "Unable to complete sign-in. Please try again.";
  }
}

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function completeSignIn(idToken: string) {
    const auth = getFirebaseAuth();
    await establishServerSession(idToken);
    await signOut(auth);
    window.dispatchEvent(new Event(AUTH_STATE_CHANGED_EVENT));
    router.replace(getSafeNextPath());
    router.refresh();
  }

  async function handleEmailSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const auth = getFirebaseAuth();
      await setPersistence(auth, inMemoryPersistence);

      if (mode === "register") {
        const credential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );
        await sendEmailVerification(credential.user);
        await signOut(auth);
        setMessage("Account created. Check your inbox and verify your email before signing in.");
      } else {
        const credential = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );

        if (!credential.user.emailVerified) {
          await sendEmailVerification(credential.user);
          await signOut(auth);
          setMessage("Please verify your email. We've sent you another verification link.");
          return;
        }

        await completeSignIn(await credential.user.getIdToken());
      }
    } catch (caught) {
      setError(friendlyError(caught));
      const auth = getFirebaseAuth();
      if (auth.currentUser) await signOut(auth).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignIn() {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const auth = getFirebaseAuth();
      await setPersistence(auth, inMemoryPersistence);
      const credential = await signInWithPopup(auth, new GoogleAuthProvider());
      await completeSignIn(await credential.user.getIdToken());
    } catch (caught) {
      setError(friendlyError(caught));
      const auth = getFirebaseAuth();
      if (auth.currentUser) await signOut(auth).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordReset() {
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");
    try {
      await sendPasswordResetEmail(getFirebaseAuth(), email.trim());
      setMessage("If an account exists for that address, a password-reset email will arrive shortly.");
    } catch {
      // Keep the response generic to avoid exposing account existence.
      setMessage("If an account exists for that address, a password-reset email will arrive shortly.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cx-auth-form">
      <div className="cx-auth-tabs" role="tablist" aria-label="Authentication">
        <button type="button" role="tab" aria-selected={mode === "login"}
          className={mode === "login" ? "is-active" : ""}
          onClick={() => { setMode("login"); setError(""); setMessage(""); }}>
          Sign in
        </button>
        <button type="button" role="tab" aria-selected={mode === "register"}
          className={mode === "register" ? "is-active" : ""}
          onClick={() => { setMode("register"); setError(""); setMessage(""); }}>
          Create account
        </button>
      </div>

      <button type="button" className="cx-auth-google" onClick={handleGoogleSignIn} disabled={busy}>
        {busy ? <LoaderCircle size={17} className="cx-auth-spinner" /> : <Chrome size={17} />}
        Continue with Google
      </button>

      <div className="cx-auth-divider"><span>or continue with email</span></div>

      <form className="cx-form" onSubmit={handleEmailSubmit}>
        <label className="cx-form-field">
          <span className="cx-form-label">Email address</span>
          <input className="cx-form-input" type="email" autoComplete="email"
            required maxLength={254} value={email}
            onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
        </label>

        <label className="cx-form-field">
          <span className="cx-form-label">Password</span>
          <input className="cx-form-input" type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required minLength={8} maxLength={128} value={password}
            onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
        </label>

        {mode === "login" && (
          <button type="button" className="cx-auth-reset" onClick={handlePasswordReset} disabled={busy}>
            Forgot password?
          </button>
        )}

        {error && <p className="cx-form-alert cx-form-error" role="alert">{error}</p>}
        {message && <p className="cx-form-alert cx-form-success" role="status">{message}</p>}

        <button type="submit" className="cx-form-submit" disabled={busy}>
          {busy ? <LoaderCircle size={16} className="cx-auth-spinner" /> : <LockKeyhole size={16} />}
          {mode === "login" ? "Sign in to ContestX" : "Create your account"}
          {!busy && <ArrowRight size={15} />}
        </button>
      </form>

      <p className="cx-auth-terms">
        By continuing, you agree to use ContestX responsibly. Your account is optional;
        <Link href="/contests"> browse contests without signing in</Link>.
      </p>
    </div>
  );
}

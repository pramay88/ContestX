"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  inMemoryPersistence,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Chrome,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  MailCheck,
  RefreshCw,
} from "lucide-react";

import { getFirebaseAuth } from "@/lib/firebase/client";
import { AUTH_STATE_CHANGED_EVENT } from "@/components/auth/AuthProvider";

type Mode = "login" | "register";
type VerificationNoticeType = "success" | "error" | "info";

function getSafeNextPath(): string {
  const candidate = new URLSearchParams(window.location.search).get("next");

  if (
    !candidate ||
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\")
  ) {
    return "/contests";
  }

  return candidate;
}

function getCsrfCookie(): string | null {
  const prefix = "cx_csrf=";
  const item = document.cookie
    .split("; ")
    .find((part) => part.startsWith(prefix));

  return item ? decodeURIComponent(item.slice(prefix.length)) : null;
}

async function establishServerSession(idToken: string): Promise<void> {
  const csrfResponse = await fetch("/api/auth/csrf", {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
  });

  if (!csrfResponse.ok) {
    throw new Error("Unable to initialize secure sign-in.");
  }

  const csrfToken = getCsrfCookie();

  if (!csrfToken) {
    throw new Error("Unable to verify this sign-in request.");
  }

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
    throw new Error(
      typeof payload.error === "string"
        ? payload.error
        : "Unable to create your session.",
    );
  }
}

function getFirebaseErrorCode(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }

  return "";
}

function friendlyError(error: unknown): string {
  const code = getFirebaseErrorCode(error);

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password. Please try again.";

    case "auth/invalid-email":
      return "Enter a valid email address.";

    case "auth/email-already-in-use":
      return "An account already exists with this email. Try signing in instead.";

    case "auth/operation-not-allowed":
      return "This sign-in method is currently unavailable.";

    case "auth/weak-password":
      return "Choose a stronger password with at least 8 characters.";

    case "auth/too-many-requests":
      return "Too many attempts. Please wait a while before trying again.";

    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";

    case "auth/popup-closed-by-user":
      return "The Google sign-in window was closed before completion.";

    case "auth/popup-blocked":
      return "Your browser blocked the sign-in window. Allow popups and try again.";

    case "auth/network-request-failed":
      return "Connection problem. Check your internet and try again.";

    case "auth/expired-action-code":
    case "auth/invalid-action-code":
      return "This link is invalid or has expired. Request a new one.";

    case "auth/missing-email":
      return "Enter your email address first.";

    default:
      return "Something went wrong. Please try again.";
  }
}

function verificationError(error: unknown): string {
  const code = getFirebaseErrorCode(error);

  switch (code) {
    case "auth/too-many-requests":
      return "Too many verification requests. Please wait before trying again.";

    case "auth/network-request-failed":
      return "Unable to connect. Check your internet connection and try again.";

    case "auth/user-token-expired":
    case "auth/invalid-user-token":
      return "Your verification session has expired. Please sign in again.";

    case "auth/invalid-email":
      return "The account email address is invalid.";

    default:
      return "We couldn't send the verification email. Please try again later.";
  }
}

export function AuthForm() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [verificationPending, setVerificationPending] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [verificationNotice, setVerificationNotice] = useState("");
  const [verificationNoticeType, setVerificationNoticeType] =
    useState<VerificationNoticeType>("info");
  const [resendCooldown, setResendCooldown] = useState(0);

  function setVerificationMessage(
    text: string,
    type: VerificationNoticeType = "info",
  ) {
    setVerificationNotice(text);
    setVerificationNoticeType(type);
  }

  // Verification resend cooldown.
  useEffect(() => {
    if (resendCooldown <= 0) return;

    const timer = window.setTimeout(() => {
      setResendCooldown((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  async function completeSignIn(idToken: string) {
    const auth = getFirebaseAuth();

    // Establish the authoritative server-side session first.
    await establishServerSession(idToken);

    // Client Firebase authentication is not the source of truth.
    // A local sign-out failure must not invalidate an established session.
    await signOut(auth).catch(() => undefined);

    window.dispatchEvent(new Event(AUTH_STATE_CHANGED_EVENT));

    router.replace(getSafeNextPath());
    router.refresh();
  }

  function enterVerificationPending(userEmail: string) {
    setPendingEmail(userEmail);
    setVerificationPending(true);
    setVerificationMessage("");
    setError("");
    setMessage("");
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setError("");
    setMessage("");

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const auth = getFirebaseAuth();

      await setPersistence(auth, inMemoryPersistence);

      if (mode === "register") {
        const normalizedName = name.trim();

        if (normalizedName.length < 2) {
          setError("Please enter your full name.");
          return;
        }

        if (password !== confirmPassword) {
          setError("Your passwords do not match.");
          return;
        }

        if (password.length < 8) {
          setError("Your password must contain at least 8 characters.");
          return;
        }

        const credential = await createUserWithEmailAndPassword(
          auth,
          normalizedEmail,
          password,
        );

        enterVerificationPending(normalizedEmail);

        try {
          await updateProfile(credential.user, {
            displayName: normalizedName,
          });
        } catch {
          setVerificationMessage(
            "Your account was created, but we couldn't save your profile name. You can update it later.",
            "error",
          );
        }

        try {
          await sendEmailVerification(credential.user);

          setResendCooldown(60);
          setVerificationMessage(
            "Your verification email has been sent. Check your inbox.",
            "success",
          );
        } catch (verificationFailure) {
          setVerificationMessage(
            verificationError(verificationFailure),
            "error",
          );
        }

        return;
      }

      const credential = await signInWithEmailAndPassword(
        auth,
        normalizedEmail,
        password,
      );

      if (!credential.user.emailVerified) {
        // Do not create a server session for an unverified account.
        enterVerificationPending(normalizedEmail);
        setVerificationMessage(
          "Your email address hasn't been verified yet. Verify it to continue.",
          "info",
        );
        return;
      }

      await completeSignIn(await credential.user.getIdToken());
    } catch (caught) {
      setError(friendlyError(caught));

      const auth = getFirebaseAuth();

      // Preserve an unverified Firebase user while the verification
      // screen is active. Sign out other failed authentication attempts.
      if (
        auth.currentUser &&
        (auth.currentUser.emailVerified || !verificationPending)
      ) {
        await signOut(auth).catch(() => undefined);
      }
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

      const credential = await signInWithPopup(
        auth,
        new GoogleAuthProvider(),
      );

      if (!credential.user.emailVerified) {
        setError("Your Google account email must be verified to continue.");
        await signOut(auth).catch(() => undefined);
        return;
      }

      await completeSignIn(await credential.user.getIdToken());
    } catch (caught) {
      setError(friendlyError(caught));

      const auth = getFirebaseAuth();

      if (auth.currentUser) {
        await signOut(auth).catch(() => undefined);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleResendVerification() {
    setBusy(true);
    setVerificationMessage("");

    try {
      const auth = getFirebaseAuth();
      const user = auth.currentUser;

      if (!user || user.emailVerified) {
        setVerificationMessage(
          "Your verification session has expired. Please sign in again.",
          "error",
        );
        return;
      }

      await sendEmailVerification(user);

      setResendCooldown(60);
      setVerificationMessage(
        "A new verification email has been sent. Check your inbox.",
        "success",
      );
    } catch (caught) {
      setVerificationMessage(verificationError(caught), "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckVerification() {
    setBusy(true);
    setVerificationMessage("");

    try {
      const auth = getFirebaseAuth();
      const user = auth.currentUser;

      if (!user) {
        setVerificationMessage(
          "Your verification session has expired. Please sign in again.",
          "error",
        );
        return;
      }

      await reload(user);

      if (!user.emailVerified) {
        setVerificationMessage(
          "Your email is not verified yet. Open the link in your inbox, then try again.",
          "info",
        );
        return;
      }

      await completeSignIn(await user.getIdToken(true));
    } catch (caught) {
      setVerificationMessage(friendlyError(caught), "error");

      const auth = getFirebaseAuth();
      const code = getFirebaseErrorCode(caught);

      if (
        auth.currentUser &&
        (code === "auth/user-token-expired" ||
          code === "auth/invalid-user-token")
      ) {
        await signOut(auth).catch(() => undefined);
      }
    } finally {
      setBusy(false);
    }
  }

  async function leaveVerification() {
    setBusy(true);

    try {
      const auth = getFirebaseAuth();

      if (auth.currentUser) {
        await signOut(auth);
      }

      setVerificationPending(false);
      setPendingEmail("");
      setVerificationMessage("");
      setResendCooldown(0);
      setPassword("");
      setConfirmPassword("");
      setPasswordVisible(false);
      setConfirmPasswordVisible(false);
      setMode("login");
    } catch {
      setVerificationMessage(
        "Unable to end the verification session. Please try again.",
        "error",
      );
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
      await sendPasswordResetEmail(
        getFirebaseAuth(),
        email.trim().toLowerCase(),
      );
    } catch {
      // Do not reveal whether an account exists.
    } finally {
      setMessage(
        "If an account exists for that address, a password-reset email will arrive shortly.",
      );
      setBusy(false);
    }
  }

  function changeMode(nextMode: Mode) {
    setMode(nextMode);
    setError("");
    setMessage("");
    setPassword("");
    setConfirmPassword("");
    setPasswordVisible(false);
    setConfirmPasswordVisible(false);
  }

  // Dedicated verification-pending screen.
  if (verificationPending) {
    return (
      <div className="cx-verification">
        <div className="cx-verification-icon">
          <MailCheck size={30} />
        </div>

        <span className="cx-verification-kicker">ONE LAST STEP</span>

        <h2>Verify your email address</h2>

        <p className="cx-verification-description">
          We&apos;ve sent a verification link to:
        </p>

        <div className="cx-verification-email">{pendingEmail}</div>

        <p className="cx-verification-description">
          Open the email from ContestX and click the verification link.
          Once verified, return here to activate your account.
        </p>

        {verificationNotice && (
          <p
            className={`cx-form-alert cx-form-${verificationNoticeType}`}
            role={verificationNoticeType === "error" ? "alert" : "status"}
            aria-live="polite"
          >
            {verificationNotice}
          </p>
        )}

        <button
          type="button"
          className="cx-form-submit"
          onClick={handleCheckVerification}
          disabled={busy}
        >
          {busy ? (
            <LoaderCircle size={16} className="cx-auth-spinner" />
          ) : (
            <CheckCircle2 size={17} />
          )}
          I&apos;ve verified my email
          {!busy && <ArrowRight size={15} />}
        </button>

        <button
          type="button"
          className="cx-verification-resend"
          onClick={handleResendVerification}
          disabled={busy || resendCooldown > 0}
        >
          {busy ? (
            <LoaderCircle size={15} className="cx-auth-spinner" />
          ) : (
            <RefreshCw size={15} />
          )}
          {resendCooldown > 0
            ? `Resend available in ${resendCooldown}s`
            : "Resend verification email"}
        </button>

        <button
          type="button"
          className="cx-verification-back"
          onClick={leaveVerification}
          disabled={busy}
        >
          <ArrowLeft size={14} />
          Back to sign in
        </button>

        <p className="cx-verification-help">
          Can&apos;t find the email? Check your spam or junk folder.
        </p>
      </div>
    );
  }

  return (
    <div className="cx-auth-form">
      <div className="cx-auth-tabs" role="tablist" aria-label="Authentication">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          className={mode === "login" ? "is-active" : ""}
          onClick={() => changeMode("login")}
        >
          Sign in
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          className={mode === "register" ? "is-active" : ""}
          onClick={() => changeMode("register")}
        >
          Create account
        </button>
      </div>

      <button
        type="button"
        className="cx-auth-google"
        onClick={handleGoogleSignIn}
        disabled={busy}
      >
        {busy ? (
          <LoaderCircle size={17} className="cx-auth-spinner" />
        ) : (
          <Chrome size={17} />
        )}
        Continue with Google
      </button>

      <div className="cx-auth-divider">
        <span>or continue with email</span>
      </div>

      <form className="cx-form" onSubmit={handleEmailSubmit}>
        {mode === "register" && (
          <label className="cx-form-field">
            <span className="cx-form-label">Full name</span>
            <input
              className="cx-form-input"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
            />
          </label>
        )}

        <label className="cx-form-field">
          <span className="cx-form-label">Email address</span>
          <input
            className="cx-form-input"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </label>

        <div className="cx-form-field">
          <label className="cx-form-label" htmlFor="cx-password">
            Password
          </label>

          <div className="cx-password-input-wrap">
            <input
              id="cx-password"
              className="cx-form-input"
              type={passwordVisible ? "text" : "password"}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              required
              minLength={mode === "register" ? 8 : undefined}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={
                mode === "register"
                  ? "At least 8 characters"
                  : "Enter your password"
              }
            />

            <button
              type="button"
              className="cx-password-toggle"
              onClick={() => setPasswordVisible((visible) => !visible)}
              aria-label={passwordVisible ? "Hide password" : "Show password"}
              aria-pressed={passwordVisible}
              title={passwordVisible ? "Hide password" : "Show password"}
            >
              {passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {mode === "register" && (
          <div className="cx-form-field">
            <label
              className="cx-form-label"
              htmlFor="cx-confirm-password"
            >
              Confirm password
            </label>

            <div className="cx-password-input-wrap">
              <input
                id="cx-confirm-password"
                className="cx-form-input"
                type={confirmPasswordVisible ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter your password"
              />

              <button
                type="button"
                className="cx-password-toggle"
                onClick={() =>
                  setConfirmPasswordVisible((visible) => !visible)
                }
                aria-label={
                  confirmPasswordVisible
                    ? "Hide confirmation password"
                    : "Show confirmation password"
                }
                aria-pressed={confirmPasswordVisible}
                title={
                  confirmPasswordVisible
                    ? "Hide password"
                    : "Show password"
                }
              >
                {confirmPasswordVisible ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>
        )}

        {mode === "login" && (
          <button
            type="button"
            className="cx-auth-reset"
            onClick={handlePasswordReset}
            disabled={busy}
          >
            Forgot password?
          </button>
        )}

        {error && (
          <p className="cx-form-alert cx-form-error" role="alert">
            {error}
          </p>
        )}

        {message && (
          <p className="cx-form-alert cx-form-success" role="status">
            {message}
          </p>
        )}

        <button type="submit" className="cx-form-submit" disabled={busy}>
          {busy ? (
            <LoaderCircle size={16} className="cx-auth-spinner" />
          ) : (
            <LockKeyhole size={16} />
          )}

          {mode === "login" ? "Sign in to ContestX" : "Create your account"}

          {!busy && <ArrowRight size={15} />}
        </button>
      </form>

      <p className="cx-auth-terms">
        By continuing, you agree to use ContestX responsibly. Your account is
        optional;
        <Link href="/contests"> browse contests without signing in</Link>.
      </p>
    </div>
  );
}

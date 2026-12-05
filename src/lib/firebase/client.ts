import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";

let auth: Auth | undefined;

function getFirebaseConfig() {
  // Keep each env reference static so Next.js can inline public variables in the browser bundle.
  const values = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  };

  const missing = [
    ["NEXT_PUBLIC_FIREBASE_API_KEY", values.apiKey],
    ["NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", values.authDomain],
    ["NEXT_PUBLIC_FIREBASE_PROJECT_ID", values.projectId],
    ["NEXT_PUBLIC_FIREBASE_APP_ID", values.appId],
  ].filter(([, value]) => !value).map(([name]) => name);

  if (missing.length) {
    throw new Error(`Missing Firebase client configuration: ${missing.join(", ")}`);
  }

  return values;
}

export function getFirebaseAuth(): Auth {
  if (typeof window === "undefined") {
    throw new Error("Firebase client authentication can only be initialized in the browser.");
  }

  if (!auth) {
    const app = getApps().length ? getApp() : initializeApp(getFirebaseConfig());
    auth = getAuth(app);
  }

  return auth;
}

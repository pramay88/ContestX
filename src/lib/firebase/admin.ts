import "server-only";

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function requiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing server Firebase configuration: ${name}`);
  }

  return value;
}

function getAdminApp() {
  const defaultApp = getApps().find(
    (app) => app.name === "[DEFAULT]",
  );

  if (defaultApp) {
    return defaultApp;
  }

  const projectId = requiredEnv("FIREBASE_ADMIN_PROJECT_ID");
  const clientEmail = requiredEnv("FIREBASE_ADMIN_CLIENT_EMAIL");
  const privateKey = requiredEnv("FIREBASE_ADMIN_PRIVATE_KEY")
    .replace(/\\n/g, "\n");

  return initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
    projectId,
  });
}

export function getFirebaseAdminAuth() {
  return getAuth(getAdminApp());
}

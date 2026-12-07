import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Missing Firebase Admin credentials in environment.");
}

const app = initializeApp({
    credential: cert({
        projectId,
        clientEmail,
        privateKey,
    }),
});

const uid = process.argv[2];

if (!uid) {
    throw new Error("Usage: npm run auth:grant-admin -- <FIREBASE_UID>");
}

const auth = getAuth(app);

const user = await auth.getUser(uid);

await auth.setCustomUserClaims(uid, {
    ...user.customClaims,
    admin: true,
});

await auth.revokeRefreshTokens(uid);

console.log(`Admin access granted to ${user.email ?? uid}`);
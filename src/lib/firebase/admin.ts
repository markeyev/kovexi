import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

let adminApp: App | null = null;

function parseServiceAccount(): Record<string, string> | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
  if (!raw) return null;
  try {
    if (raw.startsWith("{")) {
      return JSON.parse(raw) as Record<string, string>;
    }
    const decoded = Buffer.from(raw, "base64").toString("utf8");
    return JSON.parse(decoded) as Record<string, string>;
  } catch {
    return null;
  }
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(
    parseServiceAccount() ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      process.env.FIREBASE_CONFIG ||
      process.env.K_SERVICE // Cloud Run / Firebase App Hosting runtime ADC
  );
}

export function getFirebaseAdmin(): {
  app: App;
  auth: Auth;
  db: Firestore;
} | null {
  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  if (!adminApp) {
    if (getApps().length > 0) {
      adminApp = getApps()[0];
    } else {
      const sa = parseServiceAccount();
      const projectId =
        sa?.project_id ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
      adminApp = sa
        ? initializeApp({ credential: cert(sa), projectId })
        : initializeApp(projectId ? { projectId } : undefined);
    }
  }

  return {
    app: adminApp,
    auth: getAuth(adminApp),
    db: getFirestore(adminApp),
  };
}

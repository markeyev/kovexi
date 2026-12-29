#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { isAddress, getAddress } from "viem";
import { purgeLegacyLeaderboardDocs } from "./cleanup-legacy-leaderboard.mjs";

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return undefined;
}

function readDynamicCurriculumCounts() {
  const res = spawnSync(
    "npx",
    [
      "tsx",
      "-e",
      [
        "import { THEORY_MODULES } from './src/data/theory/modules';",
        "import { BUILD_LEVELS } from './src/data/build/levels';",
        "import { PROTOCOL_DECONSTRUCTIONS } from './src/data/deconstruct/protocols';",
        "import { BADGE_CATALOG } from './src/lib/gamification/catalog';",
        "console.log(JSON.stringify({",
        "  theoryModules: THEORY_MODULES.length,",
        "  buildLevels: BUILD_LEVELS.length + 1,",
        "  deconstructProtocols: PROTOCOL_DECONSTRUCTIONS.length,",
        "  badges: BADGE_CATALOG.length",
        "}));",
      ].join(" "),
    ],
    { encoding: "utf8" }
  );
  if (res.status !== 0) {
    throw new Error(
      `Failed to compute curriculum counts dynamically: ${res.stderr || res.stdout}`
    );
  }
  const line = res.stdout.trim().split("\n").pop();
  return JSON.parse(line);
}

const dryRun = process.argv.includes("--dry-run");
const version =
  getArg("--version") ??
  process.env.RELEASE_VERSION ??
  process.env.NEXT_PUBLIC_APP_VERSION ??
  "dev";
const gitSha =
  getArg("--sha") ??
  process.env.GITHUB_SHA ??
  process.env.NEXT_PUBLIC_GIT_SHA ??
  "local";
const projectId =
  getArg("--project") ??
  process.env.GCP_PROJECT_ID ??
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ??
  "kovexi";
const rawWallet = (
  getArg("--wallet") ??
  process.env.NEXT_PUBLIC_DONATION_WALLET_ADDRESS ??
  ""
).trim();
const donationWalletAddress =
  rawWallet && isAddress(rawWallet) ? getAddress(rawWallet) : null;

const curriculum = readDynamicCurriculumCounts();

const payload = {
  version,
  gitSha,
  projectId,
  solcVersion: "0.8.28",
  donationWalletAddress,
  curriculum,
  syncedAt: new Date().toISOString(),
};

if (dryRun) {
  console.log("[sync-platform-state] Dry run payload:", JSON.stringify(payload));
  process.exit(0);
}

function initAdmin() {
  if (getApps().length > 0) return getApps()[0];
  const rawKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
  if (rawKey) {
    const parsed = rawKey.startsWith("{")
      ? JSON.parse(rawKey)
      : JSON.parse(Buffer.from(rawKey, "base64").toString("utf8"));
    return initializeApp({
      credential: cert(parsed),
      projectId: parsed.project_id ?? projectId,
    });
  }
  return initializeApp({ projectId });
}

const app = initAdmin();
const db = getFirestore(app);

await db.collection("_platform").doc("release").set(payload, { merge: true });
console.log(
  "[sync-platform-state] Synced _platform/release in Firestore:",
  JSON.stringify(payload)
);

const cleanupRes = await purgeLegacyLeaderboardDocs(db, { dryRun: false });
console.log(
  `[sync-platform-state] Legacy leaderboard cleanup: scanned ${cleanupRes.scanned}, deleted ${cleanupRes.deleted}.`
);

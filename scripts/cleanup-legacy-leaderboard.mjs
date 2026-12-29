#!/usr/bin/env node
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

export async function purgeLegacyLeaderboardDocs(db, { dryRun = false } = {}) {
  const snap = await db.collection("leaderboard").get();
  const legacyRefs = snap.docs
    .filter((doc) => {
      const data = doc.data() ?? {};
      return (
        doc.id.startsWith("wallet:") ||
        typeof data.walletShort === "string" ||
        typeof data.uid === "string" ||
        !data.publicId
      );
    })
    .map((doc) => doc.ref);

  if (legacyRefs.length === 0) {
    return { scanned: snap.size, deleted: 0, dryRun };
  }

  if (!dryRun) {
    const chunkSize = 400;
    for (let i = 0; i < legacyRefs.length; i += chunkSize) {
      const batch = db.batch();
      for (const ref of legacyRefs.slice(i, i + chunkSize)) {
        batch.delete(ref);
      }
      await batch.commit();
    }
  }

  return { scanned: snap.size, deleted: legacyRefs.length, dryRun };
}

const isDirectRun =
  process.argv[1] && process.argv[1].endsWith("cleanup-legacy-leaderboard.mjs");

if (isDirectRun) {
  const dryRun = process.argv.includes("--dry-run");
  const projectIdx = process.argv.indexOf("--project");
  const projectId =
    (projectIdx !== -1 && process.argv[projectIdx + 1]) ||
    process.env.GCP_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "kovexi";

  const rawKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
  const app =
    getApps().length > 0
      ? getApps()[0]
      : rawKey
      ? initializeApp({
          credential: cert(
            rawKey.startsWith("{")
              ? JSON.parse(rawKey)
              : JSON.parse(Buffer.from(rawKey, "base64").toString("utf8"))
          ),
          projectId,
        })
      : initializeApp({ projectId });

  const db = getFirestore(app);
  const res = await purgeLegacyLeaderboardDocs(db, { dryRun });
  console.log(
    `[cleanup-legacy-leaderboard] Scanned ${res.scanned}, ${dryRun ? "would delete" : "deleted"} ${res.deleted} legacy wallet-linked doc(s).`
  );
}

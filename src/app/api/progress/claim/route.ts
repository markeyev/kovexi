import { NextResponse } from "next/server";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import {
  createDefaultProfile,
  generatePublicId,
  looksLikeWalletAddress,
  toLeaderboardEntry,
  type UserProgressProfile,
} from "@/lib/gamification/engine";
import {
  processProgressClaim,
  type ProgressClaimPayload,
} from "@/lib/progress/server-claim";

const MAX_CLAIM_BODY_BYTES = 64 * 1024;
const MAX_BUILD_FILES = 10;
const MAX_BUILD_SOURCE_CHARS = 40_000;
const CLAIM_RATE_WINDOW_MS = 60_000;
const MAX_CLAIMS_PER_MIN = 30;
const MAX_BUILD_CLAIMS_PER_MIN = 10;

const globalForClaimLimits = globalThis as unknown as {
  __kovexiClaimRateLimit?: Map<string, number[]>;
};
if (!globalForClaimLimits.__kovexiClaimRateLimit) {
  globalForClaimLimits.__kovexiClaimRateLimit = new Map();
}

function isClaimRateLimited(
  bucketKey: string,
  limit: number,
  nowMs: number
): boolean {
  const store = globalForClaimLimits.__kovexiClaimRateLimit!;
  const recent = (store.get(bucketKey) ?? []).filter(
    (ts) => nowMs - ts < CLAIM_RATE_WINDOW_MS
  );
  if (recent.length >= limit) {
    store.set(bucketKey, recent);
    return true;
  }
  recent.push(nowMs);
  store.set(bucketKey, recent);
  return false;
}

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match?.[1]) {
      return NextResponse.json(
        { error: "Authorization Bearer Firebase ID token required." },
        { status: 401 }
      );
    }

    const admin = getFirebaseAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "Firebase Admin SDK is not configured on this instance." },
        { status: 503 }
      );
    }

    let decoded: { uid: string; walletAddress?: string };
    try {
      decoded = (await admin.auth.verifyIdToken(match[1])) as {
        uid: string;
        walletAddress?: string;
      };
    } catch {
      return NextResponse.json(
        { error: "Invalid or expired Firebase auth token." },
        { status: 401 }
      );
    }

    const rawBody = await req.text();
    if (rawBody.length > MAX_CLAIM_BODY_BYTES) {
      return NextResponse.json(
        { error: "Claim payload exceeds 64 KB limit." },
        { status: 413 }
      );
    }

    let payload: ProgressClaimPayload;
    try {
      payload = JSON.parse(rawBody) as ProgressClaimPayload;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON claim payload." },
        { status: 400 }
      );
    }
    if (!payload || typeof payload.action !== "string") {
      return NextResponse.json(
        { error: "Missing claim action payload." },
        { status: 400 }
      );
    }

    const uid = decoded.uid;
    const nowMs = Date.now();
    if (isClaimRateLimited(`all:${uid}`, MAX_CLAIMS_PER_MIN, nowMs)) {
      return NextResponse.json(
        { error: "Too many claim requests. Please wait a minute and retry." },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }

    if (payload.action === "build_level") {
      if (isClaimRateLimited(`build:${uid}`, MAX_BUILD_CLAIMS_PER_MIN, nowMs)) {
        return NextResponse.json(
          { error: "Too many build grading requests. Wait a minute and retry." },
          { status: 429, headers: { "Retry-After": "60" } }
        );
      }
      const files = payload.files ?? {};
      const entries = Object.entries(files);
      if (entries.length === 0 || entries.length > MAX_BUILD_FILES) {
        return NextResponse.json(
          { error: `Submitted workspace must contain 1-${MAX_BUILD_FILES} files.` },
          { status: 400 }
        );
      }
      const totalChars = entries.reduce(
        (sum, [, src]) => sum + (typeof src === "string" ? src.length : 0),
        0
      );
      if (totalChars > MAX_BUILD_SOURCE_CHARS) {
        return NextResponse.json(
          { error: `Total source size exceeds ${MAX_BUILD_SOURCE_CHARS} characters.` },
          { status: 400 }
        );
      }
    }
    const walletAddress =
      typeof decoded.walletAddress === "string"
        ? decoded.walletAddress
        : uid.startsWith("wallet:")
        ? uid.slice("wallet:".length)
        : null;

    const userRef = admin.db.collection("users").doc(uid);
    const snap = await userRef.get();
    const base = createDefaultProfile(uid, walletAddress);
    const currentProfile: UserProgressProfile = snap.exists
      ? {
          ...base,
          ...(snap.data() as Partial<UserProgressProfile>),
          uid,
        }
      : base;

    if (!currentProfile.publicId || currentProfile.publicId.startsWith("wallet:")) {
      currentProfile.publicId = generatePublicId();
    }
    if (typeof currentProfile.leaderboardOptIn !== "boolean") {
      currentProfile.leaderboardOptIn = false;
    }
    if (
      !currentProfile.displayName ||
      looksLikeWalletAddress(currentProfile.displayName)
    ) {
      currentProfile.displayName = base.displayName;
    }

    const result = await processProgressClaim(currentProfile, payload);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    const publicId = result.profile.publicId || currentProfile.publicId;
    const batch = admin.db.batch();
    batch.set(userRef, { ...result.profile, publicId });
    // Always purge any legacy wallet-keyed leaderboard document
    batch.delete(admin.db.collection("leaderboard").doc(uid));

    const publicLbRef = admin.db.collection("leaderboard").doc(publicId);
    if (result.profile.leaderboardOptIn === true) {
      batch.set(publicLbRef, toLeaderboardEntry({ ...result.profile, publicId }));
    } else {
      batch.delete(publicLbRef);
    }
    await batch.commit();

    return NextResponse.json({
      profile: result.profile,
      newlyUnlockedBadges: result.newlyUnlockedBadges,
      addedXp: result.addedXp,
      ...(result.extra ? { extra: result.extra } : {}),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process claim." },
      { status: 500 }
    );
  }
}

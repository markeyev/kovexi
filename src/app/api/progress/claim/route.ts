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

    const payload = (await req.json()) as ProgressClaimPayload;
    if (!payload || typeof payload.action !== "string") {
      return NextResponse.json(
        { error: "Missing claim action payload." },
        { status: 400 }
      );
    }

    const uid = decoded.uid;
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

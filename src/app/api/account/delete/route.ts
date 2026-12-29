import { NextResponse } from "next/server";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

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

    let decoded: { uid: string };
    try {
      decoded = (await admin.auth.verifyIdToken(match[1])) as { uid: string };
    } catch {
      return NextResponse.json(
        { error: "Invalid or expired Firebase auth token." },
        { status: 401 }
      );
    }

    const uid = decoded.uid;
    const userRef = admin.db.collection("users").doc(uid);
    const userSnap = await userRef.get();
    const publicId = userSnap.exists
      ? (userSnap.data()?.publicId as string | undefined)
      : undefined;

    // Delete all submissions in batches
    const subsSnap = await userRef.collection("submissions").get();
    const refsToDelete = [
      ...subsSnap.docs.map((d) => d.ref),
      userRef,
      admin.db.collection("leaderboard").doc(uid), // legacy wallet-keyed doc if any
    ];
    if (publicId && !publicId.startsWith("wallet:")) {
      refsToDelete.push(admin.db.collection("leaderboard").doc(publicId));
    }

    const chunkSize = 400;
    for (let i = 0; i < refsToDelete.length; i += chunkSize) {
      const batch = admin.db.batch();
      for (const ref of refsToDelete.slice(i, i + chunkSize)) {
        batch.delete(ref);
      }
      await batch.commit();
    }

    try {
      await admin.auth.deleteUser(uid);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code !== "auth/user-not-found") {
        throw err;
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to delete cloud account.",
      },
      { status: 500 }
    );
  }
}

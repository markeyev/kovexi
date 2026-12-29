import { NextResponse } from "next/server";
import { getAddress, isAddress, verifyMessage } from "viem";
import {
  parseSiweField,
  validateSiweMessageFields,
} from "@/lib/auth/siwe";
import { getFirebaseAdmin } from "@/lib/firebase/admin";
import {
  createDefaultProfile,
  generatePublicId,
} from "@/lib/gamification/engine";
import { memoryNonceStore } from "../nonce/route";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      address?: string;
      message?: string;
      signature?: `0x${string}`;
    };

    const rawAddress = body.address?.trim() ?? "";
    const message = body.message ?? "";
    const signature = body.signature;

    if (!isAddress(rawAddress) || !message || !signature) {
      return NextResponse.json(
        { error: "address, message, and signature are required." },
        { status: 400 }
      );
    }

    const checksummed = getAddress(rawAddress);
    const lower = checksummed.toLowerCase();
    const msgNonce = parseSiweField(message, "Nonce");
    if (!msgNonce) {
      return NextResponse.json(
        { error: "Missing nonce in SIWE message." },
        { status: 400 }
      );
    }

    // Retrieve & validate nonce
    const admin = getFirebaseAdmin();
    let storedNonce: { nonce: string; expiresAtMs: number } | undefined;

    if (admin) {
      const snap = await admin.db.collection("_auth_nonces").doc(lower).get();
      if (snap.exists) {
        storedNonce = snap.data() as { nonce: string; expiresAtMs: number };
      }
    } else {
      storedNonce = memoryNonceStore.get(lower);
    }

    if (!storedNonce || storedNonce.nonce !== msgNonce) {
      return NextResponse.json(
        { error: "Invalid or already used nonce." },
        { status: 401 }
      );
    }

    if (Date.now() > storedNonce.expiresAtMs) {
      return NextResponse.json(
        { error: "Authentication nonce expired. Please retry." },
        { status: 401 }
      );
    }

    const expectedHost =
      req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
      req.headers.get("host") ||
      new URL(req.url).host;

    const fieldCheck = validateSiweMessageFields({
      message,
      expectedAddress: checksummed,
      expectedHost,
      expectedNonce: storedNonce.nonce,
    });
    if (!fieldCheck.ok) {
      return NextResponse.json(
        { error: fieldCheck.error },
        { status: fieldCheck.status }
      );
    }

    // Cryptographic ECDSA signature verification
    const valid = await verifyMessage({
      address: checksummed,
      message,
      signature,
    });

    if (!valid) {
      return NextResponse.json(
        { error: "Invalid Ethereum signature." },
        { status: 401 }
      );
    }

    // Consume nonce to prevent replay
    if (admin) {
      await admin.db.collection("_auth_nonces").doc(lower).delete();
    } else {
      memoryNonceStore.delete(lower);
    }

    const uid = `wallet:${lower}`;

    if (admin) {
      // Ensure baseline user document exists so client lastSession updates work under strict rules
      const userRef = admin.db.collection("users").doc(uid);
      const userSnap = await userRef.get();
      if (!userSnap.exists) {
        const baseline = createDefaultProfile(uid, checksummed);
        await userRef.set(baseline);
      } else {
        const existingData = userSnap.data() as {
          publicId?: string;
          leaderboardOptIn?: boolean;
        };
        if (!existingData.publicId || existingData.publicId.startsWith("wallet:")) {
          await userRef.set(
            {
              publicId: generatePublicId(),
              leaderboardOptIn: existingData.leaderboardOptIn ?? false,
            },
            { merge: true }
          );
        }
      }

      const customToken = await admin.auth.createCustomToken(uid, {
        walletAddress: checksummed,
      });
      return NextResponse.json({
        uid,
        walletAddress: checksummed,
        customToken,
        mode: "firebase",
      });
    }

    return NextResponse.json({
      uid,
      walletAddress: checksummed,
      customToken: null,
      mode: "local-verified",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification failed" },
      { status: 500 }
    );
  }
}

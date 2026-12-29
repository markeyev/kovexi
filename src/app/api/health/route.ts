import { NextResponse } from "next/server";
import { getAddress, isAddress } from "viem";
import { getFirebaseAdmin, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const rawDonation = process.env.NEXT_PUBLIC_DONATION_WALLET_ADDRESS?.trim() ?? "";
  const donationValid = Boolean(rawDonation && isAddress(rawDonation));
  const donationWalletAddress = donationValid ? getAddress(rawDonation) : null;

  const firebaseWebConfigured = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );

  const admin = getFirebaseAdmin();
  let platformState: Record<string, unknown> | null = null;
  if (admin) {
    try {
      const snap = await admin.db.collection("_platform").doc("release").get();
      if (snap.exists) {
        platformState = snap.data() ?? null;
      }
    } catch {
      platformState = null;
    }
  }

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    version: process.env.NEXT_PUBLIC_APP_VERSION ?? "dev",
    gitSha: process.env.NEXT_PUBLIC_GIT_SHA ?? "local",
    deployedAt: process.env.NEXT_PUBLIC_DEPLOYED_AT || null,
    solcVersion: "0.8.28",
    firebaseWebConfigured,
    firebaseAdminConfigured: isFirebaseAdminConfigured(),
    donationWalletConfigured: donationValid,
    donationWalletAddress,
    platformState,
  });
}

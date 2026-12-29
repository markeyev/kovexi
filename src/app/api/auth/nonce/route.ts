import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { isAddress } from "viem";
import { getFirebaseAdmin } from "@/lib/firebase/admin";

interface NonceRecord {
  nonce: string;
  address: string;
  issuedAt: string;
  expiresAtMs: number;
  expiresAt: Date;
}

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;

// In-memory fallback & rate limiter when Firebase Admin / edge cache is local
const globalForNonces = globalThis as unknown as {
  __forgeNonces?: Map<string, NonceRecord>;
  __forgeNonceRateLimit?: Map<string, number[]>;
};
if (!globalForNonces.__forgeNonces) {
  globalForNonces.__forgeNonces = new Map();
}
if (!globalForNonces.__forgeNonceRateLimit) {
  globalForNonces.__forgeNonceRateLimit = new Map();
}
export const memoryNonceStore = globalForNonces.__forgeNonces;

export function resetNonceRateLimit(): void {
  globalForNonces.__forgeNonceRateLimit?.clear();
}

function isRateLimited(bucketKey: string, nowMs: number): boolean {
  const store = globalForNonces.__forgeNonceRateLimit!;
  const recent = (store.get(bucketKey) ?? []).filter(
    (ts) => nowMs - ts < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_MAX_REQUESTS) {
    store.set(bucketKey, recent);
    return true;
  }
  recent.push(nowMs);
  store.set(bucketKey, recent);
  return false;
}

export async function POST(req: Request) {
  try {
    const nowMs = Date.now();
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (isRateLimited(`ip:${clientIp}`, nowMs)) {
      return NextResponse.json(
        { error: "Too many nonce requests. Please wait a minute and retry." },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }

    const body = (await req.json()) as { address?: string };
    const rawAddress = body.address?.trim() ?? "";
    if (!isAddress(rawAddress)) {
      return NextResponse.json(
        { error: "Valid Ethereum address is required." },
        { status: 400 }
      );
    }

    const address = rawAddress.toLowerCase();
    if (isRateLimited(`addr:${address}`, nowMs)) {
      return NextResponse.json(
        { error: "Too many nonce requests for this wallet. Retry shortly." },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }

    const nonce = crypto.randomBytes(16).toString("hex");
    const issuedAt = new Date(nowMs).toISOString();
    const expiresAtMs = nowMs + 5 * 60 * 1000;
    const record: NonceRecord = {
      nonce,
      address,
      issuedAt,
      expiresAtMs,
      expiresAt: new Date(expiresAtMs),
    };

    const admin = getFirebaseAdmin();
    if (admin) {
      await admin.db.collection("_auth_nonces").doc(address).set(record);
    } else {
      memoryNonceStore.set(address, record);
    }

    return NextResponse.json({
      nonce,
      issuedAt,
      expiresAt: new Date(expiresAtMs).toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to issue nonce" },
      { status: 500 }
    );
  }
}

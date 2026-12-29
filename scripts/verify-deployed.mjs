#!/usr/bin/env node
import { spawnSync } from "node:child_process";

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return undefined;
}

const rawUrl = getArg("--url") ?? process.env.DEPLOYED_URL;
const expectedVersion = getArg("--expected-version");
const requireConfigured = process.argv.includes("--require-configured");
const skipPlatformState = process.argv.includes("--skip-platform-state");

if (!rawUrl) {
  console.error(
    "Usage: node scripts/verify-deployed.mjs --url https://your-deployed-url [--expected-version v0.1.0] [--require-configured] [--skip-platform-state]"
  );
  process.exit(1);
}

const baseUrl = rawUrl.replace(/\/+$/, "");
console.log(`\n[verify-deployed] Checking live deployment at ${baseUrl}\n`);

const routesToCheck = [
  "/",
  "/sandbox",
  "/learn/theory",
  "/learn/theory/evm-internals",
  "/learn/build",
  "/learn/build/counter",
  "/learn/build/deployment-playbook",
  "/learn/deconstruct",
  "/learn/deconstruct/uniswap-v2",
  "/leaderboard",
  "/profile",
  "/terms",
  "/privacy",
  "/solc/soljson-v0.8.28.js",
];

for (const route of routesToCheck) {
  const res = await fetch(`${baseUrl}${route}`);
  if (!res.ok) {
    console.error(`[FAIL] ${route} returned HTTP ${res.status}`);
    process.exit(1);
  }
  if (route === "/") {
    const xcto = res.headers.get("x-content-type-options");
    const xfo = res.headers.get("x-frame-options");
    const csp = res.headers.get("content-security-policy");
    const rp = res.headers.get("referrer-policy");
    if (xcto !== "nosniff" || xfo !== "DENY" || !csp || !rp) {
      console.error(
        `[FAIL] Missing required HTTP security headers on /: xcto=${xcto}, xfo=${xfo}, csp=${Boolean(csp)}, rp=${rp}`
      );
      process.exit(1);
    }
    console.log("[OK]   HTTP Security Headers (CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy) verified");
  }
  console.log(`[OK]   ${route} -> HTTP ${res.status}`);
}

const lbRes = await fetch(`${baseUrl}/api/leaderboard`);
if (!lbRes.ok) {
  console.error(`[FAIL] /api/leaderboard returned HTTP ${lbRes.status}`);
  process.exit(1);
}
const lbText = await lbRes.text();
if (/0x[0-9a-fA-F]{6,}/i.test(lbText)) {
  console.error("[FAIL] /api/leaderboard leaked a wallet-like hex string!");
  process.exit(1);
}
console.log("[OK]   /api/leaderboard -> HTTP 200 (zero wallet addresses exposed)");

// SEO & AI discovery checks
const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
if (!sitemapRes.ok) {
  console.error(`[FAIL] /sitemap.xml returned HTTP ${sitemapRes.status}`);
  process.exit(1);
}
const sitemapText = await sitemapRes.text();
if (
  !sitemapText.includes("https://kovexi.xyz/learn/theory/evm-internals") ||
  sitemapText.includes("kovexi.web.app") ||
  sitemapText.includes("markeev.pl")
) {
  console.error("[FAIL] /sitemap.xml canonical domain check failed");
  process.exit(1);
}
console.log("[OK]   /sitemap.xml -> HTTP 200 (canonical https://kovexi.xyz)");

const robotsRes = await fetch(`${baseUrl}/robots.txt`);
if (!robotsRes.ok) {
  console.error(`[FAIL] /robots.txt returned HTTP ${robotsRes.status}`);
  process.exit(1);
}
const robotsText = await robotsRes.text();
if (!robotsText.includes("https://kovexi.xyz/sitemap.xml")) {
  console.error("[FAIL] /robots.txt missing canonical sitemap URL");
  process.exit(1);
}
console.log("[OK]   /robots.txt -> HTTP 200");

const llmsRes = await fetch(`${baseUrl}/llms.txt`);
if (!llmsRes.ok) {
  console.error(`[FAIL] /llms.txt returned HTTP ${llmsRes.status}`);
  process.exit(1);
}
console.log("[OK]   /llms.txt -> HTTP 200");

const ogRes = await fetch(`${baseUrl}/opengraph-image`);
if (!ogRes.ok || !(ogRes.headers.get("content-type") ?? "").includes("image/png")) {
  console.error(`[FAIL] /opengraph-image invalid response: ${ogRes.status}`);
  process.exit(1);
}
console.log("[OK]   /opengraph-image -> HTTP 200 (image/png)");

const healthRes = await fetch(`${baseUrl}/api/health`);
if (!healthRes.ok) {
  console.error(`[FAIL] /api/health returned HTTP ${healthRes.status}`);
  process.exit(1);
}
const health = await healthRes.json();
console.log("[OK]   /api/health ->", JSON.stringify(health));

if (requireConfigured) {
  if (!health.donationWalletConfigured) {
    console.error("[FAIL] donationWalletConfigured is false on deployed instance.");
    process.exit(1);
  }
  if (!health.firebaseWebConfigured || !health.firebaseAdminConfigured) {
    console.error("[FAIL] Firebase Web or Admin SDK is not configured on deployed instance.");
    process.exit(1);
  }
} else {
  if (!health.donationWalletConfigured) {
    console.warn(
      "[WARN] NEXT_PUBLIC_DONATION_WALLET_ADDRESS is not configured yet on this deployment (see USER_CHECKLIST.md)."
    );
  }
  if (!health.firebaseWebConfigured || !health.firebaseAdminConfigured) {
    console.warn(
      "[WARN] Firebase Web or Admin credentials are incomplete on this deployment (running in local-verified fallback mode)."
    );
  }
}

if (expectedVersion) {
  if (health.version !== expectedVersion) {
    console.error(
      `[FAIL] Expected deployed version "${expectedVersion}", got "${health.version}"`
    );
    process.exit(1);
  }
  if (!skipPlatformState) {
    if (health.platformState?.version !== expectedVersion) {
      console.error(
        `[FAIL] Expected synced Firestore platformState.version "${expectedVersion}", got "${health.platformState?.version}"`
      );
      process.exit(1);
    }
    console.log(`[OK]   Verified live version & Firestore platformState sync: ${expectedVersion}`);
  } else {
    console.log(`[OK]   Verified canary revision version: ${expectedVersion} (--skip-platform-state)`);
  }
}

console.log("\n[verify-deployed] Running Playwright E2E suite against live URL...\n");
const e2e = spawnSync("npx", ["playwright", "test"], {
  stdio: "inherit",
  env: {
    ...process.env,
    BASE_URL: baseUrl,
  },
});

if (e2e.status !== 0) {
  console.error("[FAIL] Playwright E2E verification failed on deployed URL.");
  process.exit(e2e.status ?? 1);
}

console.log("\n[PASS] Deployed instance passed all HTTP, API, State Sync, and E2E checks!\n");

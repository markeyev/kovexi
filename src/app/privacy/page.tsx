import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { AnalyticsConsentControl } from "@/components/layout/GoogleAnalytics";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "How Kovexi minimizes data collection, keeps wallet addresses off the public leaderboard, and supports self-service account deletion.",
  path: "/privacy",
});

const SECTIONS = [
  { id: "data-collected", title: "1. Data Minimization: What We Store (and Don't)" },
  { id: "leaderboard-privacy", title: "2. Zero-Wallet Leaderboard Architecture" },
  { id: "blockchain-permanence", title: "3. Public Blockchain Permanence" },
  { id: "subprocessors", title: "4. Infrastructure Sub-Processors" },
  { id: "local-storage", title: "5. Browser Storage & Optional Analytics" },
  { id: "your-rights", title: "6. Your Rights, Export & One-Click Deletion" },
  { id: "contact", title: "7. Retention, Age Notice & Contact" },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12 space-y-8">
      <header className="border-b border-[#DCD8CC] pb-6 space-y-3">
        <div className="inline-flex max-w-full items-center gap-2 rounded-sm border border-[#17827C]/30 bg-[#E6F5F4] px-2.5 py-1 font-mono text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-wide sm:tracking-wider text-[#11635E] whitespace-nowrap">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[#17827C]" />
          Privacy Policy · v1.1 · Effective 2026-12-28
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1A1A1D]">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#48484F] leading-relaxed max-w-2xl">
          Kovexi is operated by an independent open-source maintainer with a
          strict data-minimization and OpSec philosophy. We do not sell data, run
          ad trackers, or expose wallet addresses publicly.
        </p>
      </header>

      <div className="rounded-lg border border-[#17827C]/30 bg-[#E6F5F4]/60 p-4 flex items-start gap-3 text-xs text-[#11635E] leading-relaxed">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#17827C]" />
        <div>
          <strong>Core Privacy Guarantee:</strong> Guest learning stays 100% in
          your browser. If you voluntarily sign in with SIWE for cloud sync,
          your wallet address stays strictly private inside your own account
          record and is <strong>never</strong> published on the leaderboard or
          returned by any public API.
        </div>
      </div>

      {/* Table of Contents */}
      <nav
        aria-label="Privacy policy table of contents"
        className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 space-y-2"
      >
        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#76767E]">
          Contents
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="text-[#3F56BA] hover:text-[#1A1A1D] hover:underline"
              >
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <article className="space-y-8 text-sm text-[#48484F] leading-relaxed">
        <section id="data-collected" className="space-y-3 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            1. Data Minimization: What We Store (and Don&apos;t)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 space-y-2">
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#3F56BA]">
                Guest Mode (Default)
              </div>
              <p>
                No account or server data is created. Progress, quiz scores, and
                Solidity drafts live solely in your browser&apos;s{" "}
                <code className="font-mono text-[#1A1A1D]">localStorage</code>.
              </p>
            </div>
            <div className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 space-y-2">
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#17827C]">
                Optional SIWE Cloud Sync
              </div>
              <p>
                When you sign in via wallet, we store your wallet address (used
                only as your private auth identifier), ephemeral login nonce
                (deleted after verification), pseudonymous handle, opaque{" "}
                <code className="font-mono text-[#1A1A1D]">publicId</code>, XP,
                badges, streaks, and saved Solidity workspaces.
              </p>
            </div>
          </div>
          <p className="text-xs">
            <strong>We never collect:</strong> email addresses, legal names,
            phone numbers, physical addresses, seed phrases, private keys, or
            advertising identifiers. Optional aggregate page-view telemetry via
            Google Analytics 4 is strictly opt-in (see Section 5) and is never
            linked to wallet addresses. We do not sell or rent personal data.
          </p>
        </section>

        <section id="leaderboard-privacy" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            2. Zero-Wallet Leaderboard Architecture
          </h2>
          <p>
            Publicly displaying wallet addresses alongside learning progress and
            handles creates phishing and automated-agent targeting risks. To
            eliminate that exposure:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Opt-In Only (Default OFF):</strong> Newly signed-in users
              are hidden from the leaderboard unless they explicitly enable
              visibility in{" "}
              <Link href="/profile" className="text-[#3F56BA] underline">
                /profile
              </Link>{" "}
              or{" "}
              <Link href="/leaderboard" className="text-[#3F56BA] underline">
                /leaderboard
              </Link>
              .
            </li>
            <li>
              <strong>Opaque Public IDs:</strong> Leaderboard entries are keyed
              by a random <code className="font-mono text-[#1A1A1D]">pub_...</code>{" "}
              identifier unrelated to your Ethereum address. Direct client reads
              on Firestore&apos;s leaderboard collection are blocked.
            </li>
            <li>
              <strong>Pseudonymous Handles:</strong> Accounts receive a random
              handle (e.g. <code className="font-mono text-[#1A1A1D]">Keccak-4819</code>),
              and entering wallet addresses as a public handle is rejected by
              validation.
            </li>
            <li>
              <strong>Instant Removal:</strong> Turning leaderboard visibility
              OFF immediately deletes your public entry.
            </li>
          </ul>
        </section>

        <section id="blockchain-permanence" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            3. Public Blockchain Permanence
          </h2>
          <p>
            Voluntary actions that broadcast transactions to a public blockchain
            — such as deploying contracts to Sepolia/Base Sepolia or sending an
            ETH donation — are permanently recorded on public ledgers outside
            Kovexi&apos;s control. They cannot be edited or deleted by us.
            Always use dedicated burner wallets for learning and testnet
            experiments.
          </p>
        </section>

        <section id="subprocessors" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            4. Infrastructure Sub-Processors
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Google Cloud &amp; Firebase</strong> (Hosting, Cloud Run,
              Firebase Auth, Cloud Firestore): serves the application and stores
              encrypted private account records for opted-in cloud-sync users.
              Standard ephemeral server request logs (IP, user agent, status code)
              may be processed transiently for uptime and abuse mitigation.
            </li>
            <li>
              <strong>Public Blockchain RPC Providers</strong>: contacted only
              when you explicitly request verification of a testnet deployment or
              on-chain donation transaction hash.
            </li>
            <li>
              <strong>Google Analytics 4</strong> (Measurement ID{" "}
              <code className="font-mono text-[#1A1A1D]">G-Z7GWH676S8</code>,
              Stream{" "}
              <code className="font-mono text-[#1A1A1D]">Kovexi.xyz</code>):
              loaded only on{" "}
              <code className="font-mono text-[#1A1A1D]">kovexi.xyz</code> using
              Google Consent Mode v2. Advertising signals (
              <code className="font-mono text-[#1A1A1D]">ad_storage</code>,{" "}
              <code className="font-mono text-[#1A1A1D]">ad_user_data</code>,{" "}
              <code className="font-mono text-[#1A1A1D]">
                ad_personalization
              </code>
              ) are permanently denied, Google Signals is disabled, IP
              anonymization is enabled, and{" "}
              <code className="font-mono text-[#1A1A1D]">
                analytics_storage
              </code>{" "}
              remains denied unless you explicitly opt in.
            </li>
          </ul>
        </section>

        <section id="local-storage" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            5. Browser Storage &amp; Optional Analytics
          </h2>
          <p>
            Kovexi uses zero third-party advertising or cross-site tracking
            cookies. Browser storage is functional, plus an optional consent
            preference for aggregate page-view analytics:
          </p>
          <ul className="list-disc pl-5 space-y-1 font-mono text-xs text-[#1A1A1D]">
            <li>kovexi:profile:* — local progress snapshot</li>
            <li>kovexi:sub:* — Solidity code drafts per lesson</li>
            <li>kovexi:auth-session — active wallet session metadata</li>
            <li>kovexi:lb-cache:* — short 5-minute public leaderboard cache</li>
            <li>kovexi:track — selected starting curriculum path</li>
            <li>kovexi:onboarding:v1 — onboarding briefing completion flag</li>
            <li>
              kovexi:analytics-consent — optional GA4 analytics consent
              preference
            </li>
            <li>Service Worker cache — offline Solidity 0.8.28 compiler WASM</li>
          </ul>
          <AnalyticsConsentControl />
        </section>

        <section id="your-rights" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            6. Your Rights, Export &amp; One-Click Deletion
          </h2>
          <p>
            In alignment with EU/GDPR and international privacy principles, you
            can exercise your data rights directly without emailing anyone:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Access &amp; Portability:</strong> Export your complete
              progress and Solidity workspaces as JSON anytime from{" "}
              <Link href="/profile" className="text-[#3F56BA] underline">
                /profile
              </Link>
              .
            </li>
            <li>
              <strong>Rectification &amp; Objection:</strong> Edit your
              pseudonymous handle or toggle off public leaderboard visibility
              anytime.
            </li>
            <li>
              <strong>Erasure (Right to be Forgotten):</strong> Use{" "}
              <strong>Delete My Data</strong> in{" "}
              <Link href="/profile" className="text-[#3F56BA] underline">
                /profile
              </Link>{" "}
              to permanently delete your Firestore profile, saved submissions,
              leaderboard entry, Firebase Auth record, and local browser drafts.
            </li>
          </ul>
        </section>

        <section id="contact" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            7. Retention, Age Notice &amp; Contact
          </h2>
          <p>
            Cloud-sync records are retained only until you delete your account.
            Ephemeral SIWE nonces expire within minutes and are deleted upon
            consumption. Kovexi is intended for users aged 16+ (or the
            minimum digital consent age in your jurisdiction).
          </p>
          <p>
            For privacy questions or bug reports, open an issue via GitHub (no
            wallet address or private information needed in public issues):{" "}
            <a
              href="https://github.com/markeyev/kovexi/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#3F56BA] underline"
            >
              github.com/markeyev/kovexi/issues
            </a>
            . For sensitive security reports, use{" "}
            <a
              href="https://github.com/markeyev/kovexi/security/advisories"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#3F56BA] underline"
            >
              GitHub Security Advisories
            </a>
            .
          </p>
          <p className="pt-2">
            See also our{" "}
            <Link href="/terms" className="text-[#3F56BA] underline font-medium">
              Terms &amp; Conditions
            </Link>
            .
          </p>
        </section>
      </article>
    </div>
  );
}

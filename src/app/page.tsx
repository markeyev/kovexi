"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Code2,
  Cpu,
  Flame,
  Microscope,
  PlayCircle,
  Rocket,
  Trophy,
} from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { THEORY_MODULES } from "@/data/theory/modules";
import { computeRank } from "@/lib/gamification/engine";

const TRACKS = [
  {
    id: "beginner",
    num: "01",
    title: "Zero-to-Solidity",
    audience: "New to Ethereum",
    recommendation: "Start with EVM Storage & Mental Models before writing code.",
    href: "/learn/theory/evm-internals",
    cta: "Start Module 1: EVM Internals",
  },
  {
    id: "builder",
    num: "02",
    title: "Web2 Dev → Solidity",
    audience: "Know TS / Python / Rust",
    recommendation:
      "Jump straight into step-by-step EVM-graded Solidity challenges.",
    href: "/learn/build/counter",
    cta: "Start Build Level 1: Counter",
  },
  {
    id: "auditor",
    num: "03",
    title: "DeFi & Security Auditor",
    audience: "Know Solidity basics",
    recommendation:
      "X-ray Uniswap V2 invariants & simulate flash-loan / reentrancy defense.",
    href: "/learn/deconstruct/uniswap-v2",
    cta: "Inspect Uniswap V2 Pair",
  },
] as const;

export default function DashboardPage() {
  const { profile, authSession, connectWalletSignIn } = usePlatform();
  const { tier, nextTier, progressPct } = computeRank(profile.xp);
  const [selectedTrack, setSelectedTrack] = useState<
    "beginner" | "builder" | "auditor"
  >("beginner");

  useEffect(() => {
    Promise.resolve().then(() => {
      const saved = window.localStorage.getItem("kovexi:track");
      if (saved === "beginner" || saved === "builder" || saved === "auditor") {
        setSelectedTrack(saved);
      }
    });
  }, []);

  const chooseTrack = (id: "beginner" | "builder" | "auditor") => {
    setSelectedTrack(id);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("kovexi:track", id);
    }
  };

  const activeTrack = TRACKS.find((t) => t.id === selectedTrack) ?? TRACKS[0];
  const theoryCompletedCount = Object.values(profile.quizScores).filter(
    (s) => s >= 60
  ).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10 space-y-8">
      {/* Editorial Monograph Hero with Drafting Grid */}
      <section className="relative overflow-hidden rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] bg-drafting-grid p-6 sm:p-10">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex max-w-full items-center gap-2 rounded-sm border border-[#DCD8CC] bg-[#FAF9F5] px-2.5 py-1 font-mono text-[10px] sm:text-[11px] font-medium uppercase tracking-wide sm:tracking-wider text-[#48484F] whitespace-nowrap">
              <span className="font-semibold text-[#3F56BA]">Ξ</span>
              Solidity ^0.8.28 · Cancun EVM · Zero Setup
            </div>

            <h1 className="font-editorial text-3xl sm:text-5xl font-medium leading-[1.08] text-[#1A1A1D]">
              Smart contract engineering, from first principles to mainnet.
            </h1>

            <p className="text-sm sm:text-base text-[#48484F] leading-relaxed max-w-xl">
              Three tightly integrated monographs backed by an in-browser Solidity
              compiler and local Cancun EVM. Leave anytime — your exact lesson,
              active file, and contract drafts resume right where you left off.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Link
                href={profile.lastSession?.route ?? "/learn/build"}
                className="inline-flex items-center gap-2 rounded-md bg-[#1A1A1D] px-4 py-2.5 text-sm font-semibold text-[#FAF9F5] transition hover:bg-[#33333A]"
              >
                <PlayCircle className="h-4 w-4 text-[#8EA4FF]" />
                {profile.lastSession
                  ? "Resume Learning"
                  : "Start Building Contracts"}
              </Link>
              <Link
                href="/sandbox"
                className="inline-flex items-center gap-2 rounded-md border border-[#C2BCB0] bg-[#FAF9F5] px-4 py-2.5 text-sm font-semibold text-[#1A1A1D] transition hover:border-[#1A1A1D] hover:bg-[#F2F0E8]"
              >
                <Cpu className="h-4 w-4 text-[#17827C]" />
                Open Sandbox IDE
              </Link>
              {!authSession && (
                <button
                  type="button"
                  onClick={connectWalletSignIn}
                  className="inline-flex items-center gap-2 rounded-md border border-[#627EEA]/40 bg-[#EEF1FD] px-4 py-2.5 text-sm font-medium text-[#3F56BA] transition hover:border-[#627EEA] hover:bg-[#E2E7FB]"
                >
                  Sync via Wallet Sign-In
                </button>
              )}
            </div>
          </div>

          {/* Developer Rank Ledger */}
          <div className="w-full lg:w-80 shrink-0 rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-5 space-y-4">
            <div className="flex items-start justify-between border-b border-[#DCD8CC] pb-3">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
                  Ledger · Rank
                </div>
                <div className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
                  Lvl {tier.level} · {tier.title}
                </div>
              </div>
              <div className="inline-flex items-center gap-1 rounded-sm border border-[#A86D10]/30 bg-[#FDF5E6] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#A86D10]">
                <Flame className="h-3 w-3" />
                {profile.streakDays}d
              </div>
            </div>

            <div>
              <div className="flex justify-between font-mono text-[11px] text-[#48484F] mb-1.5">
                <span className="font-semibold text-[#3F56BA]">
                  {profile.xp} XP
                </span>
                <span>
                  {nextTier
                    ? `${nextTier.minXp} XP · ${nextTier.title}`
                    : "Max Rank"}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCD8CC]">
                <div
                  className="h-full bg-[#627EEA] transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#DCD8CC] rounded-md border border-[#DCD8CC] bg-[#FFFFFF] text-center">
              <div className="p-2.5">
                <div className="font-mono text-sm font-semibold text-[#1A1A1D]">
                  {profile.badges.length}
                </div>
                <div className="font-mono text-[10px] uppercase text-[#76767E]">
                  Badges
                </div>
              </div>
              <div className="p-2.5">
                <div className="font-mono text-sm font-semibold text-[#1A1A1D]">
                  {profile.completedBuildLevels.length}/7
                </div>
                <div className="font-mono text-[10px] uppercase text-[#76767E]">
                  Builds
                </div>
              </div>
              <div className="p-2.5">
                <div className="font-mono text-sm font-semibold text-[#1A1A1D]">
                  {profile.completedDeconstructions.length}/6
                </div>
                <div className="font-mono text-[10px] uppercase text-[#76767E]">
                  Audits
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Guided Track Picker */}
      <section
        data-testid="track-picker"
        className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E6E2D6] pb-4">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
              Index · Curriculum Paths
            </div>
            <h2 className="font-editorial text-xl font-semibold text-[#1A1A1D]">
              Choose Your Starting Track
            </h2>
          </div>
          <Link
            href={activeTrack.href}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#627EEA]/40 bg-[#EEF1FD] px-3.5 py-2 text-xs font-semibold text-[#3F56BA] transition hover:border-[#627EEA] shrink-0"
          >
            {activeTrack.cta}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {TRACKS.map((tr) => {
            const active = selectedTrack === tr.id;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => chooseTrack(tr.id)}
                className={`rounded-md border p-4 text-left transition ${
                  active
                    ? "border-[#627EEA] bg-[#EEF1FD]/65"
                    : "border-[#DCD8CC] bg-[#FAF9F5] hover:border-[#C2BCB0]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold text-[#3F56BA]">
                    TRACK {tr.num}
                  </span>
                  <span className="text-[11px] text-[#76767E]">
                    {tr.audience}
                  </span>
                </div>
                <div className="mt-1.5 text-sm font-semibold text-[#1A1A1D]">
                  {tr.title}
                </div>
                <p className="mt-1 text-xs text-[#48484F] leading-relaxed">
                  {tr.recommendation}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Continue Where You Left Off */}
      {profile.lastSession && (
        <section
          data-testid="resume-card"
          className="rounded-lg border border-[#DCD8CC] border-l-4 border-l-[#627EEA] bg-[#EEF1FD]/50 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#3F56BA]">
              Bookmark · Continue Where You Left Off
            </div>
            <div className="font-editorial text-xl font-semibold text-[#1A1A1D]">
              {profile.lastSession.title}
            </div>
            <div className="text-xs text-[#48484F]">
              Stream:{" "}
              <span className="capitalize font-medium text-[#1A1A1D]">
                {profile.lastSession.stream}
              </span>
              {profile.lastSession.activeFile && (
                <>
                  {" · "}File:{" "}
                  <code className="rounded border border-[#DCD8CC] bg-[#FFFFFF] px-1 py-0.5 font-mono text-[11px] text-[#3F56BA]">
                    {profile.lastSession.activeFile}
                  </code>
                </>
              )}
              {profile.lastSession.stepIndex !== undefined && (
                <> · Step {profile.lastSession.stepIndex + 1}</>
              )}
            </div>
          </div>
          <Link
            href={profile.lastSession.route}
            className="inline-flex items-center gap-2 rounded-md bg-[#1A1A1D] px-4 py-2 text-xs font-semibold text-[#FAF9F5] hover:bg-[#33333A] shrink-0"
          >
            Jump Back In
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      )}

      {/* 3 Education Streams — Numbered Monograph Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Stream 1 */}
        <Link
          href="/learn/theory"
          className="group rounded-lg border border-[#DCD8CC] border-t-4 border-t-[#627EEA] bg-[#FFFFFF] p-6 transition hover:border-[#627EEA] flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#627EEA]/30 bg-[#EEF1FD] text-[#3F56BA]">
                <BookOpen className="h-4 w-4" />
              </div>
              <span className="rounded-sm border border-[#DCD8CC] bg-[#F2F0E8] px-2 py-0.5 font-mono text-[11px] text-[#48484F]">
                {theoryCompletedCount}/{THEORY_MODULES.length} Modules
              </span>
            </div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#3F56BA]">
              § 01 · Theory
            </div>
            <h2 className="font-editorial text-xl font-semibold text-[#1A1A1D] group-hover:text-[#3F56BA]">
              EVM Internals, Solidity &amp; Protocol Stack
            </h2>
            <p className="text-xs text-[#48484F] leading-relaxed">
              Storage slot packing, EIP-1559 gas, ECDSA signatures, rollup blobs,
              Deep Dive opcode traces, and mastery quizzes.
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 border-t border-[#E6E2D6] pt-3 text-xs font-semibold text-[#3F56BA]">
            Explore Theory{" "}
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
          </div>
        </Link>

        {/* Stream 2 */}
        <Link
          href="/learn/build"
          className="group rounded-lg border border-[#DCD8CC] border-t-4 border-t-[#17827C] bg-[#FFFFFF] p-6 transition hover:border-[#17827C] flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#17827C]/30 bg-[#E6F5F4] text-[#17827C]">
                <Code2 className="h-4 w-4" />
              </div>
              <span className="rounded-sm border border-[#DCD8CC] bg-[#F2F0E8] px-2 py-0.5 font-mono text-[11px] text-[#48484F]">
                {profile.completedBuildLevels.length}/7 Levels
              </span>
            </div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#17827C]">
              § 02 · Interactive Builder
            </div>
            <h2 className="font-editorial text-xl font-semibold text-[#1A1A1D] group-hover:text-[#17827C]">
              Primitive → DeFi &amp; Production Launch
            </h2>
            <p className="text-xs text-[#48484F] leading-relaxed">
              Build Counter, EtherVault, ERC-20, CrowdFund, MultiSig &amp; MiniAMM
              with live EVM graders and Mobile Micro-Code blocks.
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 border-t border-[#E6E2D6] pt-3 text-xs font-semibold text-[#17827C]">
            Start Building{" "}
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
          </div>
        </Link>

        {/* Stream 3 */}
        <Link
          href="/learn/deconstruct"
          className="group rounded-lg border border-[#DCD8CC] border-t-4 border-t-[#A86D10] bg-[#FFFFFF] p-6 transition hover:border-[#A86D10] flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#A86D10]/30 bg-[#FDF5E6] text-[#A86D10]">
                <Microscope className="h-4 w-4" />
              </div>
              <span className="rounded-sm border border-[#DCD8CC] bg-[#F2F0E8] px-2 py-0.5 font-mono text-[11px] text-[#48484F]">
                {profile.completedDeconstructions.length}/6 Protocols
              </span>
            </div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#A86D10]">
              § 03 · Protocol X-Ray
            </div>
            <h2 className="font-editorial text-xl font-semibold text-[#1A1A1D] group-hover:text-[#A86D10]">
              Deconstruct Top Market Protocols
            </h2>
            <p className="text-xs text-[#48484F] leading-relaxed">
              Line-by-line X-Ray annotations &amp; failure traces for WETH9,
              OpenZeppelin, Uniswap V2, Safe, Aave V3, and ERC-4626.
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 border-t border-[#E6E2D6] pt-3 text-xs font-semibold text-[#A86D10]">
            Inspect Contracts{" "}
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
          </div>
        </Link>
      </section>

      {/* Bottom Reference Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/learn/build/deployment-playbook"
          className="flex items-start gap-3 rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 transition hover:border-[#C2BCB0]"
        >
          <Rocket className="h-4 w-4 text-[#A86D10] mt-0.5 shrink-0" />
          <div>
            <div className="text-sm font-semibold text-[#1A1A1D]">
              Testnet &amp; Mainnet Playbook
            </div>
            <div className="text-xs text-[#48484F] mt-0.5">
              Deploy to Sepolia, verify on Etherscan, audit readiness checklist.
            </div>
          </div>
        </Link>

        <Link
          href="/leaderboard"
          className="flex items-start gap-3 rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 transition hover:border-[#C2BCB0]"
        >
          <Trophy className="h-4 w-4 text-[#3F56BA] mt-0.5 shrink-0" />
          <div>
            <div className="text-sm font-semibold text-[#1A1A1D]">
              Global Leaderboard
            </div>
            <div className="text-xs text-[#48484F] mt-0.5">
              Compare XP, developer ranks, and badges with top builders.
            </div>
          </div>
        </Link>

        <Link
          href="/profile"
          className="flex items-start gap-3 rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 transition hover:border-[#C2BCB0]"
        >
          <Award className="h-4 w-4 text-[#17827C] mt-0.5 shrink-0" />
          <div>
            <div className="text-sm font-semibold text-[#1A1A1D]">
              Trophy Room &amp; Submissions
            </div>
            <div className="text-xs text-[#48484F] mt-0.5">
              View unlocked badges, saved code drafts, and export backups.
            </div>
          </div>
        </Link>
      </section>
    </div>
  );
}

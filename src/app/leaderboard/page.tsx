"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Eye,
  EyeOff,
  Lock,
  Medal,
  RefreshCw,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import {
  toLeaderboardEntry,
  type LeaderboardEntry,
} from "@/lib/gamification/engine";
import {
  fetchLeaderboard,
  type LeaderboardResponse,
} from "@/lib/storage/progress-store";

export default function LeaderboardPage() {
  const {
    profile,
    authSession,
    setLeaderboardOptIn,
    getAuthIdToken,
    connectWalletSignIn,
  } = usePlatform();

  const [windowMode, setWindowMode] = useState<"all" | "weekly">("all");
  const [sort, setSort] = useState<"xp" | "modules" | "badges">("xp");
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  const loadBoard = useCallback(
    async (bypassCache = false, showSpinner = true) => {
      if (showSpinner) setLoading(true);
      try {
        const idToken =
          authSession?.mode === "firebase" ? await getAuthIdToken() : null;
        const res = await fetchLeaderboard({
          sort,
          window: windowMode,
          idToken,
          bypassCache,
        });
        setData(res);
      } finally {
        setLoading(false);
      }
    },
    [sort, windowMode, authSession, getAuthIdToken]
  );

  useEffect(() => {
    let active = true;
    const run = async () => {
      const idToken =
        authSession?.mode === "firebase" ? await getAuthIdToken() : null;
      const res = await fetchLeaderboard({
        sort,
        window: windowMode,
        idToken,
        bypassCache: false,
      });
      if (active) {
        setData(res);
        setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [sort, windowMode, authSession, getAuthIdToken]);

  const handleToggleOptIn = async (optIn: boolean) => {
    setToggling(true);
    try {
      await setLeaderboardOptIn(optIn);
      await loadBoard(true);
    } finally {
      setToggling(false);
    }
  };

  const localSummary = toLeaderboardEntry(profile);
  const isOptedIn = Boolean(profile.leaderboardOptIn);
  const isSignedIn = authSession?.mode === "firebase";
  const myRank = data?.myRank ?? null;
  const entries = data?.entries ?? [];
  const benchmarks = data?.benchmarks ?? [];
  const totalParticipants = data?.totalParticipants ?? 0;

  const metricForRow = (entry: LeaderboardEntry) =>
    windowMode === "weekly" ? entry.weeklyXp : entry.xp;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DCD8CC] pb-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[#A86D10]/30 bg-[#FDF5E6] text-[#A86D10]">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#76767E]">
              Ledger · Privacy-First Standings
            </div>
            <h1 className="font-editorial text-3xl font-semibold text-[#1A1A1D]">
              Global Leaderboard
            </h1>
            <p className="text-xs text-[#48484F] mt-0.5">
              {windowMode === "weekly"
                ? `Weekly Sprint (${data?.weeklyWindow ?? "UTC"}) · ${totalParticipants} opted-in builder(s)`
                : `${totalParticipants} opted-in builder(s) ranked anonymously by skill`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#DCD8CC] bg-[#F2F0E8] p-0.5">
            {(
              [
                { id: "all", label: "All-Time" },
                { id: "weekly", label: "Weekly Sprint" },
              ] as const
            ).map((w) => (
              <button
                key={w.id}
                type="button"
                data-testid={`lb-window-${w.id}`}
                onClick={() => setWindowMode(w.id)}
                className={`rounded-sm px-2.5 py-1 text-xs font-medium transition ${
                  windowMode === w.id
                    ? "bg-[#FFFFFF] text-[#1A1A1D] shadow-xs"
                    : "text-[#48484F] hover:text-[#1A1A1D]"
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void loadBoard(true)}
            disabled={loading}
            aria-label="Refresh leaderboard"
            className="inline-flex items-center gap-1 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#48484F] hover:border-[#C2BCB0] hover:text-[#1A1A1D] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Zero-Wallet Privacy Banner */}
      <div
        data-testid="leaderboard-privacy-banner"
        className="rounded-lg border border-[#17827C]/30 bg-[#E6F5F4]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#17827C]" />
          <div className="space-y-0.5 text-xs text-[#11635E]">
            <div className="font-semibold">
              Zero wallet addresses are ever published on this page.
            </div>
            <p className="text-[#11635E]/90 leading-relaxed">
              Rankings use opaque random IDs and pseudonymous handles — strictly{" "}
              <strong>opt-in (default OFF)</strong> to prevent wallet correlation
              and targeted phishing.{" "}
              <Link href="/privacy#leaderboard-privacy" className="underline font-medium">
                Read Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isSignedIn ? (
            isOptedIn ? (
              <button
                type="button"
                data-testid="leaderboard-opt-out-btn"
                disabled={toggling}
                onClick={() => void handleToggleOptIn(false)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#1A1A1D] hover:bg-[#F2F0E8] disabled:opacity-50"
              >
                <EyeOff className="h-3.5 w-3.5 text-[#48484F]" />
                Hide Me
              </button>
            ) : (
              <>
                <button
                  type="button"
                  data-testid="leaderboard-opt-in-btn"
                  disabled={toggling}
                  onClick={() => void handleToggleOptIn(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#17827C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#11635E] disabled:opacity-50"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Opt In as {localSummary.displayName}
                </button>
                <Link
                  href="/profile"
                  className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#48484F] hover:text-[#1A1A1D]"
                >
                  Edit Handle
                </Link>
              </>
            )
          ) : (
            <button
              type="button"
              onClick={connectWalletSignIn}
              className="rounded-md border border-[#17827C]/40 bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#11635E] hover:bg-[#FAF9F5]"
            >
              Sign In to Opt In
            </button>
          )}
        </div>
      </div>

      {/* Sort Filter Pills */}
      {windowMode === "all" && (
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "xp", label: "All-Time XP" },
              { id: "modules", label: "Modules Built" },
              { id: "badges", label: "Top Badges" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`lb-sort-${tab.id}`}
              onClick={() => setSort(tab.id)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                sort === tab.id
                  ? "border-[#627EEA] bg-[#EEF1FD] text-[#3F56BA]"
                  : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F] hover:border-[#C2BCB0] hover:text-[#1A1A1D]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Pinned Your Position Card */}
      <div className="rounded-lg border border-[#DCD8CC] border-l-4 border-l-[#627EEA] bg-[#EEF1FD]/50 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 min-w-10 px-2 items-center justify-center rounded-md bg-[#1A1A1D] font-mono text-xs font-bold text-[#FAF9F5]">
            {isOptedIn && myRank ? `#${myRank}` : <Lock className="h-4 w-4 text-[#9E9EA8]" />}
          </span>
          <div>
            <div className="font-editorial text-lg font-semibold text-[#1A1A1D]">
              {isOptedIn
                ? myRank
                  ? `Rank #${myRank} of ${totalParticipants} (${localSummary.displayName})`
                  : `${localSummary.displayName} (Opted In)`
                : `Private — Hidden (${localSummary.displayName})`}
            </div>
            <div className="text-xs text-[#48484F]">
              {localSummary.rankTitle} · {profile.badges.length} badges ·{" "}
              {isOptedIn
                ? "Visible under opaque pseudonymous ID"
                : "Not listed publicly"}
            </div>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <div className="font-mono text-lg font-bold text-[#3F56BA]">
            {metricForRow(localSummary).toLocaleString()}{" "}
            {windowMode === "weekly" ? "Weekly XP" : "XP"}
          </div>
          <div className="font-mono text-[11px] text-[#76767E]">
            {localSummary.modulesCompleted} modules completed
          </div>
        </div>
      </div>

      {/* Opted-In Builders Table */}
      <div className="overflow-x-auto rounded-lg border border-[#DCD8CC] bg-[#FFFFFF]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#76767E]">
            Loading anonymous standings...
          </div>
        ) : entries.length === 0 ? (
          <div className="p-6 text-center space-y-1.5">
            <div className="text-sm font-semibold text-[#1A1A1D]">
              No opted-in builders in this view yet.
            </div>
            <p className="text-xs text-[#48484F]">
              Opt in above with a pseudonymous handle to be ranked here — your wallet address stays 100% private.
            </p>
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#DCD8CC] bg-[#F2F0E8] font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Builder Handle</th>
                <th className="px-4 py-3">Tier</th>
                <th className="px-4 py-3 text-right">Modules</th>
                <th className="px-4 py-3 text-right">Badges</th>
                <th className="px-4 py-3 text-right">
                  {windowMode === "weekly" ? "Weekly XP" : "Total XP"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2D6]">
              {entries.map((entry, idx) => {
                const isMe =
                  Boolean(profile.publicId) && entry.publicId === profile.publicId;
                return (
                  <tr
                    key={entry.publicId}
                    className={
                      isMe ? "bg-[#EEF1FD]/65" : "hover:bg-[#FAF9F5]"
                    }
                  >
                    <td className="px-4 py-3 font-mono font-semibold text-[#48484F]">
                      {idx === 0 ? (
                        <span className="inline-flex items-center gap-1 text-[#A86D10]">
                          <Medal className="h-4 w-4" /> 1
                        </span>
                      ) : (
                        `#${idx + 1}`
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#1A1A1D]">
                        {entry.displayName}{" "}
                        {isMe && (
                          <span className="ml-1 rounded-sm border border-[#627EEA]/40 bg-[#EEF1FD] px-1.5 py-0.5 font-mono text-[10px] text-[#3F56BA]">
                            YOU
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[10px] text-[#76767E]">
                        Anonymous handle
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#48484F]">
                      Lvl {entry.level} · {entry.rankTitle}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#48484F]">
                      {entry.modulesCompleted}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1 font-mono font-medium text-[#A86D10]">
                        <Award className="h-3.5 w-3.5" />
                        {entry.badgeCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-[#3F56BA]">
                      {metricForRow(entry).toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Curriculum Tier Benchmarks (Shown clearly separated when opted-in count < 10) */}
      {benchmarks.length > 0 && (
        <section className="space-y-2.5" data-testid="leaderboard-benchmarks">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#76767E]">
              Curriculum Tier Benchmarks (Reference Milestones)
            </h2>
            <span className="font-mono text-[10px] text-[#76767E]">
              Not user accounts
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {benchmarks.map((b) => (
              <div
                key={b.publicId}
                className="rounded-lg border border-dashed border-[#C2BCB0] bg-[#FAF9F5] p-3.5 space-y-1.5"
              >
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
                  Lvl {b.level} · {b.rankTitle}
                </div>
                <div className="font-mono text-base font-bold text-[#1A1A1D]">
                  {metricForRow(b).toLocaleString()}{" "}
                  <span className="text-[11px] font-normal text-[#76767E]">
                    {windowMode === "weekly" ? "weekly XP" : "XP"}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-[#48484F]">
                  {b.modulesCompleted} modules · {b.badgeCount} badges
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

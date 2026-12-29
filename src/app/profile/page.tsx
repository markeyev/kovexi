"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  Flame,
  HeartHandshake,
  Lock,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { BadgeIcon } from "@/components/gamification/BadgeIcon";
import { usePlatform } from "@/context/PlatformContext";
import { BADGE_CATALOG } from "@/lib/gamification/catalog";
import { buildEasCredentialPayload } from "@/lib/gamification/credentials";
import {
  computeBadgeProgress,
  computeRank,
  type LessonSubmission,
} from "@/lib/gamification/engine";
import {
  listCloudSubmissions,
  listLocalSubmissions,
} from "@/lib/storage/progress-store";

export default function ProfilePage() {
  const {
    profile,
    authSession,
    updateDisplayName,
    setLeaderboardOptIn,
    deleteCloudAccount,
    exportProgressJson,
    importProgressJson,
    connectWalletSignIn,
    setDonateOpen,
  } = usePlatform();

  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const nameInput = nameDraft ?? profile.displayName;
  const [savedNotice, setSavedNotice] = useState(false);
  const [handleError, setHandleError] = useState<string | null>(null);
  const [optInSaving, setOptInSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteMsg, setDeleteMsg] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [cloudSubs, setCloudSubs] = useState<LessonSubmission[]>([]);

  const localSubs = React.useMemo(
    () => listLocalSubmissions(profile.uid),
    [profile.uid]
  );

  useEffect(() => {
    let active = true;
    if (profile.uid === "guest") return;
    listCloudSubmissions(profile.uid).then((fetched) => {
      if (active) setCloudSubs(fetched);
    });
    return () => {
      active = false;
    };
  }, [profile.uid]);

  const submissions = React.useMemo(() => {
    const map = new Map<string, LessonSubmission>();
    for (const s of localSubs) map.set(s.lessonId, s);
    if (profile.uid !== "guest") {
      for (const s of cloudSubs) {
        const prev = map.get(s.lessonId);
        if (!prev || (s.updatedAt ?? 0) > (prev.updatedAt ?? 0)) {
          map.set(s.lessonId, s);
        }
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)
    );
  }, [localSubs, cloudSubs, profile.uid]);

  const { tier, nextTier, progressPct } = computeRank(profile.xp);

  const handleExport = () => {
    const data = exportProgressJson();
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kovexi-progress-${profile.uid.slice(0, 12)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCredential = () => {
    const credential = buildEasCredentialPayload(profile);
    const blob = new Blob([JSON.stringify(credential, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kovexi-eas-credential-${profile.uid.slice(0, 12)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const skillBadges = BADGE_CATALOG.filter((b) => b.tier !== "patron");
  const patronBadge = BADGE_CATALOG.find((b) => b.tier === "patron");

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importProgressJson(text);
    setImportStatus(res.message);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      {/* Header Card */}
      <section className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-[#1A1A1D] text-[#FAF9F5]">
            <User className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
                {profile.displayName}
              </h1>
              <span className="rounded-sm border border-[#627EEA]/35 bg-[#EEF1FD] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#3F56BA]">
                Lvl {tier.level} · {tier.title}
              </span>
              <span className="inline-flex items-center gap-1 rounded-sm border border-[#A86D10]/30 bg-[#FDF5E6] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#A86D10]">
                <Flame className="h-3.5 w-3.5" /> {profile.streakDays}d Streak
              </span>
            </div>
            <p className="font-mono text-xs text-[#76767E]">
              {authSession
                ? `Authenticated Wallet: ${authSession.walletAddress} (${authSession.mode})`
                : "Guest Mode (saved locally — connect wallet anytime to sync to cloud)"}
            </p>
            <div className="space-y-1.5 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => {
                    setNameDraft(e.target.value);
                    if (handleError) setHandleError(null);
                  }}
                  maxLength={40}
                  aria-label="Public Pseudonym Handle"
                  className="rounded-md border border-[#C2BCB0] bg-[#FAF9F5] px-3 py-1.5 text-xs text-[#1A1A1D] focus:border-[#627EEA] focus:bg-[#FFFFFF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const res = await updateDisplayName(nameInput);
                    if (!res.ok) {
                      setHandleError(res.error ?? "Invalid handle.");
                      return;
                    }
                    setNameDraft(null);
                    setHandleError(null);
                    setSavedNotice(true);
                    setTimeout(() => setSavedNotice(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1A1A1D] px-3 py-1.5 text-xs font-semibold text-[#FAF9F5] hover:bg-[#33333A]"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savedNotice ? "Saved!" : "Save Handle"}
                </button>
                {!authSession && (
                  <button
                    type="button"
                    onClick={connectWalletSignIn}
                    className="rounded-md border border-[#627EEA]/40 bg-[#EEF1FD] px-3 py-1.5 text-xs font-medium text-[#3F56BA] hover:bg-[#E2E7FB]"
                  >
                    Link Wallet for Cloud Sync
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#76767E]">
                Public pseudonym only — never enter a wallet address or personal
                identity you want kept private.
              </p>
              {handleError && (
                <p className="text-[11px] font-medium text-[#B83232]">
                  {handleError}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Backup / Restore Controls */}
        <div className="flex flex-col items-start md:items-end gap-2">
          <div className="font-mono text-2xl font-bold text-[#3F56BA]">
            {profile.xp} XP
          </div>
          <div className="w-48 h-1.5 overflow-hidden rounded-full bg-[#DCD8CC]">
            <div
              className="h-full bg-[#627EEA]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="font-mono text-[11px] text-[#76767E]">
            {nextTier ? `${nextTier.minXp - profile.xp} XP to ${nextTier.title}` : "Max Rank Reached"}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={handleExportCredential}
              data-testid="export-eas-btn"
              className="inline-flex items-center gap-1 rounded-md border border-[#627EEA]/40 bg-[#EEF1FD] px-2.5 py-1.5 text-xs font-semibold text-[#3F56BA] hover:bg-[#E2E7FB]"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Export EAS Credential
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1 rounded-md border border-[#C2BCB0] bg-[#FAF9F5] px-2.5 py-1.5 text-xs text-[#1A1A1D] hover:bg-[#F2F0E8]"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON
            </button>
            <label className="inline-flex items-center gap-1 rounded-md border border-[#C2BCB0] bg-[#FAF9F5] px-2.5 py-1.5 text-xs text-[#1A1A1D] hover:bg-[#F2F0E8] cursor-pointer">
              <Upload className="h-3.5 w-3.5" /> Import JSON
              <input
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>
          </div>
          {importStatus && (
            <div className="text-[11px] font-medium text-[#17827C]">
              {importStatus}
            </div>
          )}
        </div>
      </section>

      {/* Trophy Room: Skill & Mastery Badges */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCD8CC] pb-3">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#A86D10]" />
            <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
              Trophy Room ({profile.badges.filter((id) => id !== "protocol-patron").length} /{" "}
              {skillBadges.length})
            </h2>
          </div>
          <span className="font-mono text-[11px] text-[#76767E]">
            Skill-verified badges · Bronze, Silver &amp; Gold tiers
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {skillBadges.map((badge) => {
            const unlocked = profile.badges.includes(badge.id);
            const prog = computeBadgeProgress(profile, badge);
            const tierColors =
              badge.tier === "gold"
                ? "border-[#A86D10]/35 bg-[#FDF5E6] text-[#A86D10]"
                : badge.tier === "silver"
                ? "border-[#627EEA]/35 bg-[#EEF1FD] text-[#3F56BA]"
                : "border-[#C2BCB0] bg-[#F2F0E8] text-[#48484F]";

            return (
              <div
                key={badge.id}
                className={`rounded-lg border p-4 flex flex-col justify-between gap-3 transition ${
                  unlocked
                    ? "border-[#A86D10]/50 border-l-4 border-l-[#A86D10] bg-[#FDF5E6]/45"
                    : "border-[#DCD8CC] bg-[#FFFFFF]"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <BadgeIcon
                        icon={badge.icon}
                        tier={badge.tier}
                        unlocked={unlocked}
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-[#1A1A1D]">
                            {badge.name}
                          </span>
                          {unlocked && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#17827C] shrink-0" />
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
                          <span className={`rounded-sm border px-1.5 py-0.2 font-semibold ${tierColors}`}>
                            {badge.tier}
                          </span>
                          <span>
                            {badge.category} · +{badge.xpBonus} XP
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[#48484F] leading-relaxed">
                    {badge.description}
                  </p>
                </div>

                <div className="space-y-2">
                  {prog && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-mono text-[#76767E]">
                        <span>Progress</span>
                        <span>
                          {prog.current} / {prog.target} ({prog.pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6E2D6]">
                        <div
                          className="h-full bg-[#627EEA] transition-all"
                          style={{ width: `${prog.pct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {!unlocked && (
                    <Link
                      href={badge.actionHref}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3F56BA] hover:text-[#1A1A1D]"
                    >
                      {badge.actionLabel} <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Dedicated Non-XP Community Patron Crest */}
        {patronBadge && (
          <div
            data-testid="community-patron-section"
            className="rounded-lg border border-[#DCD8CC] border-l-4 border-l-[#627EEA] bg-[#EEF1FD]/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <BadgeIcon
                icon={patronBadge.icon}
                tier="patron"
                unlocked={profile.badges.includes(patronBadge.id)}
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#1A1A1D]">
                    {patronBadge.name} Supporter Crest
                  </span>
                  <span className="rounded-sm border border-[#627EEA]/35 bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#3F56BA]">
                    Cosmetic · 0 XP
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#48484F]">
                  {patronBadge.description} Leaderboard rankings stay 100% skill-only.
                </p>
              </div>
            </div>
            {profile.badges.includes(patronBadge.id) ? (
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#17827C]/35 bg-[#E6F5F4] px-3 py-1 text-xs font-semibold text-[#11635E] shrink-0">
                <CheckCircle2 className="h-3.5 w-3.5" /> Unlocked
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setDonateOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#627EEA]/40 bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#3F56BA] hover:bg-[#EEF1FD] shrink-0"
              >
                <HeartHandshake className="h-3.5 w-3.5" />
                {patronBadge.actionLabel}
              </button>
            )}
          </div>
        )}
      </section>

      {/* Privacy & Public Leaderboard Controls */}
      <section
        data-testid="profile-privacy-card"
        className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E2D6] pb-3">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#17827C]" />
            <h2 className="font-editorial text-xl font-semibold text-[#1A1A1D]">
              Privacy &amp; Leaderboard Controls
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/privacy" className="text-[#3F56BA] hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-[#3F56BA] hover:underline">
              Terms
            </Link>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3.5">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-[#1A1A1D]">
              Appear on Public Leaderboard (Opt-In)
            </div>
            <p className="text-[11px] text-[#48484F] leading-relaxed">
              Default is <strong>OFF</strong>. When enabled, only your pseudonymous
              handle, XP, tier, and badge count are published under an opaque random ID —
              never your wallet address. Turning this off deletes your public entry immediately.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 shrink-0 cursor-pointer">
            <input
              type="checkbox"
              data-testid="leaderboard-opt-in-toggle"
              checked={Boolean(profile.leaderboardOptIn)}
              disabled={optInSaving}
              onChange={async (e) => {
                setOptInSaving(true);
                try {
                  await setLeaderboardOptIn(e.target.checked);
                } finally {
                  setOptInSaving(false);
                }
              }}
              className="h-4 w-4 accent-[#17827C]"
            />
            <span className="font-mono text-xs font-semibold text-[#1A1A1D]">
              {profile.leaderboardOptIn ? "Visible" : "Hidden"}
            </span>
          </label>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md border border-[#B83232]/25 bg-[#FDECEC]/60 p-3.5">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-[#7F1D1D]">
              Delete My Account &amp; Cloud Data
            </div>
            <p className="text-[11px] text-[#7F1D1D]/90 leading-relaxed">
              Permanently wipes your profile, saved code workspaces, public leaderboard
              entry, and auth record from Kovexi (plus local drafts on this device).
              On-chain transactions cannot be reversed.
            </p>
          </div>
          {!confirmDelete ? (
            <button
              type="button"
              data-testid="delete-account-btn"
              onClick={() => setConfirmDelete(true)}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-[#B83232]/40 bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#B83232] hover:bg-[#FDECEC]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete My Data
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  const res = await deleteCloudAccount();
                  setDeleting(false);
                  setConfirmDelete(false);
                  setDeleteMsg(
                    res.ok
                      ? "Your data has been permanently deleted."
                      : res.error ?? "Deletion failed."
                  );
                }}
                className="rounded-md bg-[#B83232] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#991B1B] disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Confirm Permanent Deletion"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#48484F]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
        {deleteMsg && (
          <p className="text-xs font-medium text-[#11635E]">{deleteMsg}</p>
        )}
      </section>

      {/* Saved Code Submissions */}
      <section className="space-y-3">
        <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
          Saved Code Workspaces ({submissions.length})
        </h2>
        {submissions.length === 0 ? (
          <div className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 text-xs text-[#76767E]">
            No saved code workspaces yet. Open the Sandbox or any Stream 2 Builder
            lesson and your edits will auto-save here.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {submissions.map((sub) => {
              const targetHref =
                sub.lessonId === "sandbox-scratchpad"
                  ? "/sandbox"
                  : `/learn/build/${sub.lessonId}`;
              return (
                <Link
                  key={sub.lessonId}
                  href={targetHref}
                  className="group rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 flex items-center justify-between gap-3 transition hover:border-[#627EEA]"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#1A1A1D] group-hover:text-[#3F56BA]">
                      {sub.lessonId}
                    </div>
                    <div className="text-xs text-[#48484F]">
                      Active file:{" "}
                      <code className="font-mono text-[#3F56BA]">{sub.activeFile}</code> ·{" "}
                      {Object.keys(sub.files).length} file(s)
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="font-mono text-[10px] text-[#76767E]">
                      {new Date(sub.updatedAt).toLocaleString()}
                    </div>
                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3F56BA]">
                      Resume Code <ArrowRight className="h-3 w-3" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { signInWithCustomToken, signOut as fbSignOut } from "firebase/auth";
import { createWalletClient, custom, getAddress } from "viem";
import { buildSiweMessage } from "@/lib/auth/siwe";
import { getFirebaseClient } from "@/lib/firebase/client";
import {
  BADGE_BY_ID,
  XP_REWARDS,
  type BadgeDefinition,
} from "@/lib/gamification/catalog";
import {
  awardXpOnce,
  createDefaultProfile,
  evaluateMilestoneBadges,
  looksLikeWalletAddress,
  mergeProfiles,
  unlockBadge,
  updateStreakWithResult,
  type DonationRecord,
  type LastSessionPointer,
  type LessonSubmission,
  type TestnetDeploymentRecord,
  type UserProgressProfile,
} from "@/lib/gamification/engine";
import {
  clearLocalUserData,
  fetchCloudProfile,
  fetchCloudSubmission,
  invalidateLeaderboardCache,
  listLocalSubmissions,
  loadAuthSession,
  loadLocalProfile,
  loadLocalSubmission,
  saveAuthSession,
  saveLocalProfile,
  saveLocalSubmission,
  syncCloudLastSession,
  syncCloudSubmission,
  type StoredAuthSession,
} from "@/lib/storage/progress-store";

const PLAYBOOK_CHECKLIST_IDS = [
  "burner-keystore",
  "fork-dry-run",
  "fuzz-invariants",
  "static-analysis",
  "multisig-timelock",
  "verify-monitoring",
];

interface BadgeToastItem {
  id: string;
  badge: BadgeDefinition;
}

interface PlatformContextValue {
  profile: UserProgressProfile;
  authSession: StoredAuthSession | null;
  isSigningIn: boolean;
  authError: string | null;
  donateOpen: boolean;
  setDonateOpen: (open: boolean) => void;
  walletModalOpen: boolean;
  setWalletModalOpen: (open: boolean) => void;
  toastQueue: BadgeToastItem[];
  dismissToast: (id: string) => void;
  connectWalletSignIn: () => Promise<void>;
  disconnectWallet: () => Promise<void>;
  recordSession: (pointer: Omit<LastSessionPointer, "updatedAt">) => void;
  loadSubmission: (lessonId: string) => Promise<LessonSubmission | null>;
  saveSubmission: (submission: LessonSubmission, immediateCloud?: boolean) => void;
  markTheoryLessonComplete: (moduleId: string, lessonId: string) => void;
  recordQuizScore: (
    moduleId: string,
    scorePct: number,
    answers?: Record<string, number>
  ) => void;
  markBuildLevelComplete: (
    levelId: string,
    files?: Record<string, string>,
    assisted?: boolean
  ) => void;
  recordBuildStepPassed: (levelId: string, stepIndex: number) => void;
  markDeconstructionComplete: (protocolId: string) => void;
  toggleMainnetChecklistItem: (itemId: string) => void;
  recordSandboxCompile: () => void;
  recordSandboxDeploy: (
    isTestnet?: boolean,
    txRecord?: TestnetDeploymentRecord & { chainId?: number }
  ) => void;
  recordDonation: (donation: DonationRecord & { chainId?: number }) => void;
  updateDisplayName: (name: string) => Promise<{ ok: boolean; error?: string }>;
  setLeaderboardOptIn: (optIn: boolean) => Promise<void>;
  deleteCloudAccount: () => Promise<{ ok: boolean; error?: string }>;
  getAuthIdToken: () => Promise<string | null>;
  exportProgressJson: () => string;
  importProgressJson: (jsonStr: string) => { ok: boolean; message: string };
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [authSession, setAuthSession] = useState<StoredAuthSession | null>(null);
  const [profile, setProfile] = useState<UserProgressProfile>(() =>
    createDefaultProfile("guest")
  );
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [donateOpen, setDonateOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [toastQueue, setToastQueue] = useState<BadgeToastItem[]>([]);

  const profileSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submissionSyncTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );
  const latestProfileRef = useRef(profile);
  useEffect(() => {
    latestProfileRef.current = profile;
  }, [profile]);

  const pushBadgeToast = useCallback((badgeId: string) => {
    const badge = BADGE_BY_ID[badgeId];
    if (!badge) return;
    setToastQueue((prev) => [
      ...prev,
      { id: `${badgeId}-${Date.now()}-${Math.random()}`, badge },
    ]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToastQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Hydrate initial state from localStorage + optional cloud asynchronously to keep SSR deterministic
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const savedSession = loadAuthSession();
      if (savedSession) {
        setAuthSession(savedSession);
        const local = loadLocalProfile(savedSession.uid);
        setProfile(local);
        fetchCloudProfile(savedSession.uid).then((cloud) => {
          if (!active || !cloud) return;
          const authoritative: UserProgressProfile = {
            ...cloud,
            lastSession:
              (local.lastSession?.updatedAt ?? 0) > (cloud.lastSession?.updatedAt ?? 0)
                ? local.lastSession
                : cloud.lastSession,
          };
          saveLocalProfile(authoritative);
          setProfile(authoritative);
        });
      } else {
        setProfile(loadLocalProfile("guest"));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const scheduleCloudSessionSync = useCallback(
    (uid: string, lastSession: LastSessionPointer | null, immediate = false) => {
      if (profileSyncTimer.current) {
        clearTimeout(profileSyncTimer.current);
        profileSyncTimer.current = null;
      }
      if (uid === "guest") return;
      if (immediate) {
        void syncCloudLastSession(uid, lastSession);
      } else {
        profileSyncTimer.current = setTimeout(() => {
          const curr = latestProfileRef.current;
          if (curr.uid !== "guest") {
            void syncCloudLastSession(curr.uid, curr.lastSession);
          }
        }, 4000);
      }
    },
    []
  );

  // Flush pending cloud resume pointer sync on tab hide
  useEffect(() => {
    const onVisChange = () => {
      if (document.visibilityState === "hidden") {
        const current = latestProfileRef.current;
        if (current.uid !== "guest") {
          void syncCloudLastSession(current.uid, current.lastSession);
        }
      }
    };
    document.addEventListener("visibilitychange", onVisChange);
    return () => document.removeEventListener("visibilitychange", onVisChange);
  }, []);

  const claimServerProgress = useCallback(
    async (payload: Record<string, unknown>): Promise<boolean> => {
      const fb = getFirebaseClient();
      const user = fb?.auth.currentUser;
      if (!user) return false;
      try {
        const idToken = await user.getIdToken();
        const res = await fetch("/api/progress/claim", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify(payload),
        });
        if (!res.ok) return false;
        const data = (await res.json()) as {
          profile?: UserProgressProfile;
          newlyUnlockedBadges?: string[];
        };
        if (data.profile) {
          saveLocalProfile(data.profile);
          setProfile(data.profile);
          invalidateLeaderboardCache();
        }
        if (data.newlyUnlockedBadges?.length) {
          for (const badgeId of data.newlyUnlockedBadges) {
            pushBadgeToast(badgeId);
          }
        }
        return true;
      } catch {
        return false;
      }
    },
    [pushBadgeToast]
  );

  const mutateProfile = useCallback(
    (
      updater: (prev: UserProgressProfile) => {
        next: UserProgressProfile;
        unlockedBadges?: string[];
      }
    ) => {
      setProfile((prev) => {
        const streakRes = updateStreakWithResult(prev);
        const res = updater(streakRes.profile);
        const milestone = evaluateMilestoneBadges(res.next);
        saveLocalProfile(milestone.profile);
        const allUnlocked = Array.from(
          new Set([
            ...streakRes.unlockedBadges,
            ...(res.unlockedBadges ?? []),
            ...milestone.unlockedBadges,
          ])
        );
        for (const id of allUnlocked) {
          pushBadgeToast(id);
        }
        return milestone.profile;
      });
    },
    [pushBadgeToast]
  );

  const connectWalletSignIn = useCallback(async () => {
    setAuthError(null);
    const eth = (window as unknown as { ethereum?: unknown }).ethereum;
    if (!eth) {
      setWalletModalOpen(true);
      return;
    }

    setIsSigningIn(true);
    try {
      const walletClient = createWalletClient({
        transport: custom(eth as Parameters<typeof custom>[0]),
      });
      const [rawAccount] = await walletClient.requestAddresses();
      const address = getAddress(rawAccount);
      const chainId = await walletClient.getChainId();

      // 1. Fetch short-lived nonce
      const nonceRes = await fetch("/api/auth/nonce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address }),
      });
      const nonceData = (await nonceRes.json()) as {
        nonce?: string;
        issuedAt?: string;
        expiresAt?: string;
        error?: string;
      };
      if (!nonceRes.ok || !nonceData.nonce || !nonceData.issuedAt) {
        throw new Error(nonceData.error ?? "Failed to request SIWE nonce");
      }

      // 2. Build & sign EIP-4361 message
      const message = buildSiweMessage({
        domain: window.location.host,
        address,
        statement:
          "Sign in to Kovexi Smart Contract Academy to sync your learning progress and code submissions.",
        uri: window.location.origin,
        chainId,
        nonce: nonceData.nonce,
        issuedAt: nonceData.issuedAt,
        expirationTime: nonceData.expiresAt,
      });

      const signature = await walletClient.signMessage({
        account: address,
        message,
      });

      // 3. Verify signature & mint Firebase Custom Token
      const verifyRes = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, message, signature }),
      });
      const verifyData = (await verifyRes.json()) as {
        uid?: string;
        walletAddress?: string;
        customToken?: string | null;
        mode?: "firebase" | "local-verified";
        error?: string;
      };
      if (!verifyRes.ok || !verifyData.uid || !verifyData.walletAddress) {
        throw new Error(verifyData.error ?? "Wallet verification failed");
      }

      const uid = verifyData.uid;
      const mode = verifyData.mode ?? "local-verified";

      if (mode === "firebase" && verifyData.customToken) {
        const fb = getFirebaseClient();
        if (fb) {
          await signInWithCustomToken(fb.auth, verifyData.customToken);
        }
      }

      const session: StoredAuthSession = {
        uid,
        walletAddress: verifyData.walletAddress,
        mode,
        signedInAt: Date.now(),
      };
      saveAuthSession(session);
      setAuthSession(session);

      // Load authoritative cloud profile when Firebase Auth is active; only migrate code submissions from guest
      const cloud = await fetchCloudProfile(uid);
      const localCache = loadLocalProfile(uid);
      let nextProfile: UserProgressProfile;
      if (cloud) {
        nextProfile = { ...cloud, uid, walletAddress: verifyData.walletAddress };
      } else if (mode === "firebase") {
        nextProfile = createDefaultProfile(uid, verifyData.walletAddress);
      } else {
        const guestProfile = loadLocalProfile("guest");
        nextProfile = mergeProfiles(localCache, guestProfile);
        nextProfile = { ...nextProfile, uid, walletAddress: verifyData.walletAddress };
      }

      saveLocalProfile(nextProfile);
      setProfile(nextProfile);
      if (mode === "firebase") {
        void syncCloudLastSession(uid, nextProfile.lastSession);
      }

      // Migrate guest submissions to signed-in uid
      const guestSubs = listLocalSubmissions("guest");
      for (const sub of guestSubs) {
        const existingSub = loadLocalSubmission(uid, sub.lessonId);
        if (!existingSub || sub.updatedAt > existingSub.updatedAt) {
          saveLocalSubmission(uid, sub);
          void syncCloudSubmission(uid, sub);
        }
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Wallet sign-in cancelled or failed"
      );
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const disconnectWallet = useCallback(async () => {
    const fb = getFirebaseClient();
    if (fb) {
      try {
        await fbSignOut(fb.auth);
      } catch {
        // ignore
      }
    }
    saveAuthSession(null);
    setAuthSession(null);
    setProfile(loadLocalProfile("guest"));
  }, []);

  const recordSession = useCallback(
    (pointer: Omit<LastSessionPointer, "updatedAt">) => {
      setProfile((prev) => {
        const nextSession: LastSessionPointer = {
          ...pointer,
          updatedAt: Date.now(),
        };
        const next: UserProgressProfile = {
          ...prev,
          lastSession: nextSession,
          updatedAt: Date.now(),
        };
        saveLocalProfile(next);
        scheduleCloudSessionSync(next.uid, nextSession, false);
        return next;
      });
    },
    [scheduleCloudSessionSync]
  );

  const loadSubmission = useCallback(
    async (lessonId: string): Promise<LessonSubmission | null> => {
      const uid = latestProfileRef.current.uid;
      const local = loadLocalSubmission(uid, lessonId);
      const cloud = await fetchCloudSubmission(uid, lessonId);
      if (cloud && (!local || cloud.updatedAt > local.updatedAt)) {
        saveLocalSubmission(uid, cloud);
        return cloud;
      }
      return local;
    },
    []
  );

  const saveSubmission = useCallback(
    (submission: LessonSubmission, immediateCloud = false) => {
      const uid = latestProfileRef.current.uid;
      saveLocalSubmission(uid, submission);
      if (uid === "guest") return;

      const existingTimer = submissionSyncTimers.current.get(submission.lessonId);
      if (existingTimer) clearTimeout(existingTimer);

      if (immediateCloud) {
        submissionSyncTimers.current.delete(submission.lessonId);
        void syncCloudSubmission(uid, submission);
      } else {
        const timer = setTimeout(() => {
          submissionSyncTimers.current.delete(submission.lessonId);
          void syncCloudSubmission(uid, submission);
        }, 4000);
        submissionSyncTimers.current.set(submission.lessonId, timer);
      }
    },
    []
  );

  const markTheoryLessonComplete = useCallback(
    (moduleId: string, lessonId: string) => {
      if (authSession?.mode === "firebase") {
        void claimServerProgress({ action: "theory_lesson", moduleId, lessonId });
        return;
      }
      mutateProfile((prev) => {
        const fullKey = `${moduleId}:${lessonId}`;
        const completedTheoryLessons = prev.completedTheoryLessons.includes(fullKey)
          ? prev.completedTheoryLessons
          : [...prev.completedTheoryLessons, fullKey];
        const awarded = awardXpOnce(
          { ...prev, completedTheoryLessons },
          `theory-lesson:${fullKey}`,
          XP_REWARDS.THEORY_LESSON
        );
        return { next: awarded.profile };
      });
    },
    [authSession, claimServerProgress, mutateProfile]
  );

  const recordQuizScore = useCallback(
    (moduleId: string, scorePct: number, answers?: Record<string, number>) => {
      if (authSession?.mode === "firebase" && answers) {
        void claimServerProgress({ action: "theory_quiz", moduleId, answers });
        return;
      }
      mutateProfile((prev) => {
        const unlocked: string[] = [];
        let next: UserProgressProfile = {
          ...prev,
          quizScores: {
            ...prev.quizScores,
            [moduleId]: Math.max(prev.quizScores[moduleId] ?? 0, scorePct),
          },
        };
        if (scorePct >= 60) {
          next = awardXpOnce(
            next,
            `quiz-pass:${moduleId}`,
            XP_REWARDS.QUIZ_PASS
          ).profile;
          const scholar = unlockBadge(next, "theory-scholar");
          next = scholar.profile;
          if (scholar.newlyUnlocked) unlocked.push("theory-scholar");
        }
        if (scorePct === 100) {
          next = awardXpOnce(
            next,
            `quiz-perfect:${moduleId}`,
            XP_REWARDS.QUIZ_PERFECT_BONUS
          ).profile;
          const zeroBug = unlockBadge(next, "zero-bug-quizzer");
          next = zeroBug.profile;
          if (zeroBug.newlyUnlocked) unlocked.push("zero-bug-quizzer");
        }
        return { next, unlockedBadges: unlocked };
      });
    },
    [authSession, claimServerProgress, mutateProfile]
  );

  const markBuildLevelComplete = useCallback(
    (levelId: string, files?: Record<string, string>, assisted?: boolean) => {
      if (authSession?.mode === "firebase" && files) {
        void claimServerProgress({
          action: "build_level",
          levelId,
          files,
          assisted: Boolean(assisted),
        });
        return;
      }
      mutateProfile((prev) => {
        const unlocked: string[] = [];
        const completedBuildLevels = prev.completedBuildLevels.includes(levelId)
          ? prev.completedBuildLevels
          : [...prev.completedBuildLevels, levelId];
        const xp = assisted
          ? Math.round(XP_REWARDS.BUILD_LEVEL_COMPLETE * 0.5)
          : XP_REWARDS.BUILD_LEVEL_COMPLETE;
        let next = awardXpOnce(
          { ...prev, completedBuildLevels },
          `build-complete:${levelId}`,
          xp
        ).profile;

        const levelBadgeMap: Record<string, string> = {
          "ether-vault": "vault-defender",
          crowdfund: "time-lord",
          "mini-amm": "defi-engineer",
        };
        const badgeId = levelBadgeMap[levelId];
        if (badgeId) {
          const b = unlockBadge(next, badgeId);
          next = b.profile;
          if (b.newlyUnlocked) unlocked.push(badgeId);
        }
        return { next, unlockedBadges: unlocked };
      });
    },
    [authSession, claimServerProgress, mutateProfile]
  );

  const recordBuildStepPassed = useCallback(
    (levelId: string, stepIndex: number) => {
      if (authSession?.mode === "firebase") {
        void claimServerProgress({ action: "build_step", levelId, stepIndex });
        return;
      }
      mutateProfile((prev) => ({
        next: awardXpOnce(
          prev,
          `build-step:${levelId}:${stepIndex}`,
          XP_REWARDS.BUILD_STEP
        ).profile,
      }));
    },
    [authSession, claimServerProgress, mutateProfile]
  );

  const markDeconstructionComplete = useCallback(
    (protocolId: string) => {
      if (authSession?.mode === "firebase") {
        void claimServerProgress({ action: "deconstruct_complete", protocolId });
        return;
      }
      mutateProfile((prev) => {
        const unlocked: string[] = [];
        const completedDeconstructions = prev.completedDeconstructions.includes(
          protocolId
        )
          ? prev.completedDeconstructions
          : [...prev.completedDeconstructions, protocolId];
        let next = awardXpOnce(
          { ...prev, completedDeconstructions },
          `deconstruct:${protocolId}`,
          XP_REWARDS.DECONSTRUCT_COMPLETE
        ).profile;

        if (protocolId === "uniswap-v2") {
          const b = unlockBadge(next, "uniswap-archaeologist");
          next = b.profile;
          if (b.newlyUnlocked) unlocked.push("uniswap-archaeologist");
        }
        return { next, unlockedBadges: unlocked };
      });
    },
    [authSession, claimServerProgress, mutateProfile]
  );

  const toggleMainnetChecklistItem = useCallback(
    (itemId: string) => {
      if (authSession?.mode === "firebase") {
        void claimServerProgress({ action: "toggle_checklist", itemId });
        return;
      }
      mutateProfile((prev) => {
        const exists = prev.mainnetChecklist.includes(itemId);
        const mainnetChecklist = exists
          ? prev.mainnetChecklist.filter((x) => x !== itemId)
          : [...prev.mainnetChecklist, itemId];
        const allChecked = PLAYBOOK_CHECKLIST_IDS.every((id) =>
          mainnetChecklist.includes(id)
        );
        let next: UserProgressProfile = {
          ...prev,
          mainnetChecklist,
          updatedAt: Date.now(),
        };
        if (allChecked) {
          const completedBuildLevels = prev.completedBuildLevels.includes(
            "deployment-playbook"
          )
            ? prev.completedBuildLevels
            : [...prev.completedBuildLevels, "deployment-playbook"];
          next = awardXpOnce(
            { ...next, completedBuildLevels },
            "build-complete:deployment-playbook",
            XP_REWARDS.BUILD_LEVEL_COMPLETE
          ).profile;
        }
        return { next };
      });
    },
    [authSession, claimServerProgress, mutateProfile]
  );

  const recordSandboxCompile = useCallback(() => {
    if (authSession?.mode === "firebase") {
      void claimServerProgress({ action: "sandbox_compile" });
      return;
    }
    mutateProfile((prev) => {
      const unlocked: string[] = [];
      let next = awardXpOnce(
        prev,
        "sandbox-first-compile",
        XP_REWARDS.SANDBOX_FIRST_COMPILE
      ).profile;
      const b = unlockBadge(next, "first-compile");
      next = b.profile;
      if (b.newlyUnlocked) unlocked.push("first-compile");
      return { next, unlockedBadges: unlocked };
    });
  }, [authSession, claimServerProgress, mutateProfile]);

  const recordSandboxDeploy = useCallback(
    (
      isTestnet = false,
      txRecord?: TestnetDeploymentRecord & { chainId?: number }
    ) => {
      if (authSession?.mode === "firebase") {
        const inferredChainId =
          txRecord?.chainId ??
          (txRecord?.chainName?.toLowerCase().includes("base") ? 84532 : 11155111);
        void claimServerProgress({
          action: "sandbox_deploy",
          isTestnet,
          txHash: txRecord?.txHash,
          chainId: isTestnet ? inferredChainId : undefined,
          contractName: txRecord?.contractName,
          address: txRecord?.address,
        });
        return;
      }
      mutateProfile((prev) => {
        const unlocked: string[] = [];
        let next = awardXpOnce(
          prev,
          "sandbox-first-deploy",
          XP_REWARDS.SANDBOX_FIRST_DEPLOY
        ).profile;
        const hello = unlockBadge(next, "hello-evm");
        next = hello.profile;
        if (hello.newlyUnlocked) unlocked.push("hello-evm");

        if (isTestnet) {
          if (txRecord) {
            next = {
              ...next,
              testnetDeployments: [txRecord, ...next.testnetDeployments].slice(0, 20),
            };
          }
          const completedBuildLevels = next.completedBuildLevels.includes(
            "deployment-playbook"
          )
            ? next.completedBuildLevels
            : [...next.completedBuildLevels, "deployment-playbook"];
          next = awardXpOnce(
            { ...next, completedBuildLevels },
            "first-testnet-deploy",
            XP_REWARDS.TESTNET_DEPLOY
          ).profile;
          next = awardXpOnce(
            next,
            "build-complete:deployment-playbook",
            XP_REWARDS.BUILD_LEVEL_COMPLETE
          ).profile;
          const pioneer = unlockBadge(next, "testnet-pioneer");
          next = pioneer.profile;
          if (pioneer.newlyUnlocked) unlocked.push("testnet-pioneer");
        }
        return { next, unlockedBadges: unlocked };
      });
    },
    [authSession, claimServerProgress, mutateProfile]
  );

  const recordDonation = useCallback(
    (donation: DonationRecord & { chainId?: number }) => {
      if (authSession?.mode === "firebase") {
        void claimServerProgress({
          action: "donation",
          txHash: donation.txHash,
          chainId: donation.chainId ?? 8453,
        });
        return;
      }
      mutateProfile((prev) => {
        const unlocked: string[] = [];
        let next: UserProgressProfile = {
          ...prev,
          donations: [donation, ...prev.donations].slice(0, 20),
        };
        const patron = unlockBadge(next, "protocol-patron");
        next = patron.profile;
        if (patron.newlyUnlocked) unlocked.push("protocol-patron");
        return { next, unlockedBadges: unlocked };
      });
    },
    [authSession, claimServerProgress, mutateProfile]
  );

  const getAuthIdToken = useCallback(async (): Promise<string | null> => {
    const fb = getFirebaseClient();
    const user = fb?.auth.currentUser;
    if (!user) return null;
    try {
      return await user.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const updateDisplayName = useCallback(
    async (name: string): Promise<{ ok: boolean; error?: string }> => {
      const clean = name.trim().slice(0, 40);
      if (!clean) {
        return { ok: false, error: "Handle cannot be empty." };
      }
      if (looksLikeWalletAddress(clean)) {
        return {
          ok: false,
          error:
            "For your OpSec, do not use a wallet address as your public handle.",
        };
      }
      if (authSession?.mode === "firebase") {
        const ok = await claimServerProgress({
          action: "update_display_name",
          displayName: clean,
        });
        return ok
          ? { ok: true }
          : { ok: false, error: "Could not save handle right now." };
      }
      mutateProfile((prev) => ({
        next: { ...prev, displayName: clean, updatedAt: Date.now() },
      }));
      return { ok: true };
    },
    [authSession, claimServerProgress, mutateProfile]
  );

  const setLeaderboardOptIn = useCallback(
    async (optIn: boolean): Promise<void> => {
      if (authSession?.mode === "firebase") {
        await claimServerProgress({
          action: "set_leaderboard_opt_in",
          optIn,
        });
        invalidateLeaderboardCache();
        return;
      }
      mutateProfile((prev) => ({
        next: { ...prev, leaderboardOptIn: optIn, updatedAt: Date.now() },
      }));
      invalidateLeaderboardCache();
    },
    [authSession, claimServerProgress, mutateProfile]
  );

  const deleteCloudAccount = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    const currentUid = latestProfileRef.current.uid;
    try {
      if (authSession?.mode === "firebase") {
        const idToken = await getAuthIdToken();
        if (!idToken) {
          return {
            ok: false,
            error: "Session expired. Please reconnect your wallet first.",
          };
        }
        const res = await fetch("/api/account/delete", {
          method: "POST",
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          return {
            ok: false,
            error: data.error ?? "Failed to delete cloud account.",
          };
        }
        const fb = getFirebaseClient();
        if (fb) {
          await fbSignOut(fb.auth).catch(() => {});
        }
      }
      clearLocalUserData(currentUid);
      saveAuthSession(null);
      setAuthSession(null);
      const guest = createDefaultProfile("guest");
      saveLocalProfile(guest);
      setProfile(guest);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Failed to delete cloud data.",
      };
    }
  }, [authSession, getAuthIdToken]);

  const exportProgressJson = useCallback(() => {
    const uid = latestProfileRef.current.uid;
    return JSON.stringify(
      {
        profile: latestProfileRef.current,
        submissions: listLocalSubmissions(uid),
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
  }, []);

  const importProgressJson = useCallback(
    (jsonStr: string): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(jsonStr) as {
          profile?: UserProgressProfile;
          submissions?: LessonSubmission[];
        };
        if (!parsed.profile || typeof parsed.profile.xp !== "number") {
          return { ok: false, message: "Invalid backup JSON file." };
        }
        const uid = latestProfileRef.current.uid;
        for (const sub of parsed.submissions ?? []) {
          saveLocalSubmission(uid, sub);
          if (uid !== "guest") {
            void syncCloudSubmission(uid, sub);
          }
        }
        if (uid !== "guest") {
          return {
            ok: true,
            message:
              "Code workspaces restored to cloud. XP and badges remain server-verified.",
          };
        }
        const merged = mergeProfiles(
          { ...latestProfileRef.current },
          { ...parsed.profile, uid }
        );
        saveLocalProfile(merged);
        setProfile(merged);
        return {
          ok: true,
          message: "Guest progress and code submissions restored locally!",
        };
      } catch {
        return { ok: false, message: "Invalid backup JSON file." };
      }
    },
    []
  );

  return (
    <PlatformContext.Provider
      value={{
        profile,
        authSession,
        isSigningIn,
        authError,
        donateOpen,
        setDonateOpen,
        walletModalOpen,
        setWalletModalOpen,
        toastQueue,
        dismissToast,
        connectWalletSignIn,
        disconnectWallet,
        recordSession,
        loadSubmission,
        saveSubmission,
        markTheoryLessonComplete,
        recordQuizScore,
        markBuildLevelComplete,
        recordBuildStepPassed,
        markDeconstructionComplete,
        toggleMainnetChecklistItem,
        recordSandboxCompile,
        recordSandboxDeploy,
        recordDonation,
        updateDisplayName,
        setLeaderboardOptIn,
        deleteCloudAccount,
        getAuthIdToken,
        exportProgressJson,
        importProgressJson,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error("usePlatform must be used inside PlatformProvider");
  }
  return ctx;
}

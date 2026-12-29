import { createPublicClient, formatEther, http, isAddress, type Chain } from "viem";
import {
  arbitrum,
  base,
  baseSepolia,
  mainnet,
  optimism,
  sepolia,
} from "viem/chains";
import { BUILD_LEVELS } from "@/data/build/levels";
import { PROTOCOL_DECONSTRUCTIONS } from "@/data/deconstruct/protocols";
import { THEORY_MODULES } from "@/data/theory/modules";
import { gradeBuildLevel } from "@/lib/build/grader";
import { XP_REWARDS } from "@/lib/gamification/catalog";
import {
  awardXpOnce,
  evaluateMilestoneBadges,
  looksLikeWalletAddress,
  unlockBadge,
  updateStreakWithResult,
  utcDayString,
  type UserProgressProfile,
} from "@/lib/gamification/engine";

export const REQUIRED_PLAYBOOK_CHECKLIST_IDS = [
  "burner-keystore",
  "fork-dry-run",
  "fuzz-invariants",
  "static-analysis",
  "multisig-timelock",
  "verify-monitoring",
] as const;

export const ALLOWED_TESTNET_CHAINS: Record<number, { chain: Chain; label: string }> = {
  [sepolia.id]: { chain: sepolia, label: "Sepolia" },
  [baseSepolia.id]: { chain: baseSepolia, label: "Base Sepolia" },
};

export const ALLOWED_DONATION_CHAINS: Record<number, { chain: Chain; label: string }> = {
  [mainnet.id]: { chain: mainnet, label: "Ethereum" },
  [base.id]: { chain: base, label: "Base" },
  [arbitrum.id]: { chain: arbitrum, label: "Arbitrum" },
  [optimism.id]: { chain: optimism, label: "Optimism" },
};

export interface VerifiedOnChainTx {
  ok: boolean;
  to?: string | null;
  valueWei?: bigint;
  contractAddress?: string | null;
  error?: string;
}

export type OnChainTxVerifier = (params: {
  chain: Chain;
  txHash: `0x${string}`;
}) => Promise<VerifiedOnChainTx>;

export interface ClaimDeps {
  todayStr?: string;
  donationWalletAddress?: string | null;
  verifyOnChainTx?: OnChainTxVerifier;
}

export type ProgressClaimPayload =
  | {
      action: "theory_lesson";
      moduleId: string;
      lessonId: string;
      quickCheckAnswerIndex?: number;
    }
  | {
      action: "theory_quiz";
      moduleId: string;
      answers: Record<string, number>;
    }
  | {
      action: "build_level";
      levelId: string;
      files: Record<string, string>;
      assisted?: boolean;
    }
  | {
      action: "build_step";
      levelId: string;
      stepIndex: number;
    }
  | {
      action: "build_playbook";
      checklistIds: string[];
    }
  | {
      action: "toggle_checklist";
      itemId: string;
    }
  | {
      action: "deconstruct_complete";
      protocolId: string;
    }
  | {
      action: "sandbox_compile";
    }
  | {
      action: "sandbox_deploy";
      isTestnet?: boolean;
      txHash?: `0x${string}`;
      chainId?: number;
      contractName?: string;
      address?: string;
    }
  | {
      action: "donation";
      txHash: `0x${string}`;
      chainId: number;
    }
  | {
      action: "update_display_name";
      displayName: string;
    }
  | {
      action: "set_leaderboard_opt_in";
      optIn: boolean;
    };

export type ProgressClaimResult =
  | {
      ok: true;
      profile: UserProgressProfile;
      newlyUnlockedBadges: string[];
      addedXp: number;
      extra?: Record<string, unknown>;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

export async function defaultVerifyOnChainTx(params: {
  chain: Chain;
  txHash: `0x${string}`;
}): Promise<VerifiedOnChainTx> {
  try {
    const client = createPublicClient({
      chain: params.chain,
      transport: http(undefined, { timeout: 12_000 }),
    });
    const [receipt, tx] = await Promise.all([
      client.getTransactionReceipt({ hash: params.txHash }),
      client.getTransaction({ hash: params.txHash }),
    ]);
    if (receipt.status !== "success") {
      return { ok: false, error: "On-chain transaction reverted." };
    }
    return {
      ok: true,
      to: tx.to,
      valueWei: tx.value,
      contractAddress: receipt.contractAddress,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `RPC transaction verification failed: ${err.message}`
          : "RPC transaction verification failed.",
    };
  }
}

function finalizePlaybookIfReady(
  profile: UserProgressProfile,
  unlocked: string[],
  todayStr?: string
): UserProgressProfile {
  const hasAll = REQUIRED_PLAYBOOK_CHECKLIST_IDS.every((id) =>
    profile.mainnetChecklist.includes(id)
  );
  if (!hasAll) return profile;

  const completedBuildLevels = profile.completedBuildLevels.includes(
    "deployment-playbook"
  )
    ? profile.completedBuildLevels
    : [...profile.completedBuildLevels, "deployment-playbook"];

  const awarded = awardXpOnce(
    { ...profile, completedBuildLevels },
    "build-complete:deployment-playbook",
    XP_REWARDS.BUILD_LEVEL_COMPLETE,
    todayStr
  );
  void unlocked;
  return awarded.profile;
}

export async function processProgressClaim(
  initialProfile: UserProgressProfile,
  payload: ProgressClaimPayload,
  deps: ClaimDeps = {}
): Promise<ProgressClaimResult> {
  const startXp = initialProfile.xp;
  const inner = await executeClaimAction(initialProfile, payload, deps);
  if (!inner.ok) {
    return inner;
  }
  const milestone = evaluateMilestoneBadges(inner.profile);
  const allBadges = Array.from(
    new Set([...inner.newlyUnlockedBadges, ...milestone.unlockedBadges])
  );
  return {
    ok: true,
    profile: milestone.profile,
    newlyUnlockedBadges: allBadges,
    addedXp: Math.max(0, milestone.profile.xp - startXp),
    ...(inner.extra ? { extra: inner.extra } : {}),
  };
}

async function executeClaimAction(
  initialProfile: UserProgressProfile,
  payload: ProgressClaimPayload,
  deps: ClaimDeps = {}
): Promise<ProgressClaimResult> {
  const startXp = initialProfile.xp;
  const todayStr = deps.todayStr ?? utcDayString();
  const verifier = deps.verifyOnChainTx ?? defaultVerifyOnChainTx;

  const streakRes = updateStreakWithResult(initialProfile, todayStr);
  let next = streakRes.profile;
  const unlocked = [...streakRes.unlockedBadges];

  switch (payload.action) {
    case "theory_lesson": {
      const mod = THEORY_MODULES.find((m) => m.id === payload.moduleId);
      const lesson = mod?.lessons.find((l) => l.id === payload.lessonId);
      if (!mod || !lesson) {
        return { ok: false, status: 400, error: "Unknown theory module or lesson." };
      }
      if (
        payload.quickCheckAnswerIndex !== undefined &&
        payload.quickCheckAnswerIndex !== lesson.quickCheck.correctIndex
      ) {
        return {
          ok: false,
          status: 400,
          error: "Quick Check answer is incorrect.",
        };
      }
      const fullKey = `${mod.id}:${lesson.id}`;
      const completedTheoryLessons = next.completedTheoryLessons.includes(fullKey)
        ? next.completedTheoryLessons
        : [...next.completedTheoryLessons, fullKey];
      next = awardXpOnce(
        { ...next, completedTheoryLessons },
        `theory-lesson:${fullKey}`,
        XP_REWARDS.THEORY_LESSON,
        todayStr
      ).profile;
      return {
        ok: true,
        profile: next,
        newlyUnlockedBadges: unlocked,
        addedXp: Math.max(0, next.xp - startXp),
      };
    }

    case "theory_quiz": {
      const mod = THEORY_MODULES.find((m) => m.id === payload.moduleId);
      if (!mod) {
        return { ok: false, status: 400, error: "Unknown theory module." };
      }
      const answers = payload.answers ?? {};
      let correct = 0;
      for (const q of mod.quiz) {
        if (answers[q.id] === q.correctIndex) correct++;
      }
      const scorePct = Math.round((correct / mod.quiz.length) * 100);
      next = {
        ...next,
        quizScores: {
          ...next.quizScores,
          [mod.id]: Math.max(next.quizScores[mod.id] ?? 0, scorePct),
        },
        updatedAt: Date.now(),
      };
      if (scorePct >= 60) {
        next = awardXpOnce(
          next,
          `quiz-pass:${mod.id}`,
          XP_REWARDS.QUIZ_PASS,
          todayStr
        ).profile;
        const scholar = unlockBadge(next, "theory-scholar");
        next = scholar.profile;
        if (scholar.newlyUnlocked) unlocked.push("theory-scholar");
      }
      if (scorePct === 100) {
        next = awardXpOnce(
          next,
          `quiz-perfect:${mod.id}`,
          XP_REWARDS.QUIZ_PERFECT_BONUS,
          todayStr
        ).profile;
        const zeroBug = unlockBadge(next, "zero-bug-quizzer");
        next = zeroBug.profile;
        if (zeroBug.newlyUnlocked) unlocked.push("zero-bug-quizzer");
      }
      return {
        ok: true,
        profile: next,
        newlyUnlockedBadges: unlocked,
        addedXp: Math.max(0, next.xp - startXp),
        extra: { scorePct },
      };
    }

    case "build_level": {
      const lvl = BUILD_LEVELS.find((l) => l.id === payload.levelId);
      if (!lvl) {
        return { ok: false, status: 400, error: "Unknown builder level." };
      }
      if (!payload.files || typeof payload.files !== "object") {
        return { ok: false, status: 400, error: "Solidity files map required." };
      }
      const gradeRes = await gradeBuildLevel(lvl.id, payload.files);
      if (!gradeRes.allPassed) {
        return {
          ok: false,
          status: 400,
          error:
            gradeRes.compileError ||
            "Solution did not pass all EVM assertions.",
        };
      }

      const completedBuildLevels = next.completedBuildLevels.includes(lvl.id)
        ? next.completedBuildLevels
        : [...next.completedBuildLevels, lvl.id];

      const assisted = Boolean(payload.assisted);
      const currentAssisted = next.assistedBuildLevels ?? [];
      const assistedBuildLevels =
        assisted && !currentAssisted.includes(lvl.id)
          ? [...currentAssisted, lvl.id]
          : currentAssisted;

      const xpReward = assisted
        ? Math.round(XP_REWARDS.BUILD_LEVEL_COMPLETE * 0.5)
        : XP_REWARDS.BUILD_LEVEL_COMPLETE;

      next = awardXpOnce(
        { ...next, completedBuildLevels, assistedBuildLevels },
        `build-complete:${lvl.id}`,
        xpReward,
        todayStr
      ).profile;

      const levelBadgeMap: Record<string, string> = {
        "ether-vault": "vault-defender",
        crowdfund: "time-lord",
        "mini-amm": "defi-engineer",
      };
      const badgeId = levelBadgeMap[lvl.id];
      if (badgeId) {
        const b = unlockBadge(next, badgeId);
        next = b.profile;
        if (b.newlyUnlocked) unlocked.push(badgeId);
      }

      return {
        ok: true,
        profile: next,
        newlyUnlockedBadges: unlocked,
        addedXp: Math.max(0, next.xp - startXp),
        extra: { assertions: gradeRes.assertions },
      };
    }

    case "build_step": {
      const lvl = BUILD_LEVELS.find((l) => l.id === payload.levelId);
      if (!lvl) {
        return { ok: false, status: 400, error: "Unknown builder level." };
      }
      if (
        !Number.isInteger(payload.stepIndex) ||
        payload.stepIndex < 0 ||
        payload.stepIndex >= lvl.steps.length
      ) {
        return { ok: false, status: 400, error: "Invalid builder step index." };
      }
      next = awardXpOnce(
        next,
        `build-step:${lvl.id}:${payload.stepIndex}`,
        XP_REWARDS.BUILD_STEP,
        todayStr
      ).profile;
      return {
        ok: true,
        profile: next,
        newlyUnlockedBadges: unlocked,
        addedXp: Math.max(0, next.xp - startXp),
      };
    }

    case "build_playbook": {
      const validIds = (payload.checklistIds ?? []).filter((id) =>
        (REQUIRED_PLAYBOOK_CHECKLIST_IDS as readonly string[]).includes(id)
      );
      const mergedChecklist = Array.from(
        new Set([...next.mainnetChecklist, ...validIds])
      );
      const hasAll = REQUIRED_PLAYBOOK_CHECKLIST_IDS.every((id) =>
        mergedChecklist.includes(id)
      );
      if (!hasAll) {
        return {
          ok: false,
          status: 400,
          error: "Complete all 6 production launch checklist items to claim Level 7.",
        };
      }
      next = finalizePlaybookIfReady(
        { ...next, mainnetChecklist: mergedChecklist },
        unlocked,
        todayStr
      );
      return {
        ok: true,
        profile: next,
        newlyUnlockedBadges: unlocked,
        addedXp: Math.max(0, next.xp - startXp),
      };
    }

    case "toggle_checklist": {
      const id = payload.itemId?.trim();
      if (!id || id.length > 64) {
        return { ok: false, status: 400, error: "Invalid checklist item ID." };
      }
      const exists = next.mainnetChecklist.includes(id);
      const mainnetChecklist = exists
        ? next.mainnetChecklist.filter((x) => x !== id)
        : [...next.mainnetChecklist, id];
      next = finalizePlaybookIfReady(
        { ...next, mainnetChecklist, updatedAt: Date.now() },
        unlocked,
        todayStr
      );
      return {
        ok: true,
        profile: next,
        newlyUnlockedBadges: unlocked,
        addedXp: Math.max(0, next.xp - startXp),
      };
    }

    case "deconstruct_complete": {
      const proto = PROTOCOL_DECONSTRUCTIONS.find(
        (p) => p.id === payload.protocolId
      );
      if (!proto) {
        return { ok: false, status: 400, error: "Unknown deconstruct protocol." };
      }
      const completedDeconstructions = next.completedDeconstructions.includes(proto.id)
        ? next.completedDeconstructions
        : [...next.completedDeconstructions, proto.id];
      next = awardXpOnce(
        { ...next, completedDeconstructions },
        `deconstruct:${proto.id}`,
        XP_REWARDS.DECONSTRUCT_COMPLETE,
        todayStr
      ).profile;
      if (proto.id === "uniswap-v2") {
        const b = unlockBadge(next, "uniswap-archaeologist");
        next = b.profile;
        if (b.newlyUnlocked) unlocked.push("uniswap-archaeologist");
      }
      return {
        ok: true,
        profile: next,
        newlyUnlockedBadges: unlocked,
        addedXp: Math.max(0, next.xp - startXp),
      };
    }

    case "sandbox_compile": {
      next = awardXpOnce(
        next,
        "sandbox-first-compile",
        XP_REWARDS.SANDBOX_FIRST_COMPILE,
        todayStr
      ).profile;
      const b = unlockBadge(next, "first-compile");
      next = b.profile;
      if (b.newlyUnlocked) unlocked.push("first-compile");
      return {
        ok: true,
        profile: next,
        newlyUnlockedBadges: unlocked,
        addedXp: Math.max(0, next.xp - startXp),
      };
    }

    case "sandbox_deploy": {
      next = awardXpOnce(
        next,
        "sandbox-first-deploy",
        XP_REWARDS.SANDBOX_FIRST_DEPLOY,
        todayStr
      ).profile;
      const hello = unlockBadge(next, "hello-evm");
      next = hello.profile;
      if (hello.newlyUnlocked) unlocked.push("hello-evm");

      if (payload.isTestnet) {
        if (!payload.txHash || !/^0x[0-9a-fA-F]{64}$/.test(payload.txHash)) {
          return {
            ok: false,
            status: 400,
            error: "Valid testnet transaction hash is required.",
          };
        }
        const net = payload.chainId
          ? ALLOWED_TESTNET_CHAINS[payload.chainId]
          : undefined;
        if (!net) {
          return {
            ok: false,
            status: 400,
            error: "Unsupported testnet chain ID (use Sepolia or Base Sepolia).",
          };
        }
        const check = await verifier({ chain: net.chain, txHash: payload.txHash });
        if (!check.ok) {
          return { ok: false, status: 400, error: check.error ?? "Testnet tx not verified." };
        }

        const record = {
          contractName: (payload.contractName || "Contract").slice(0, 64),
          address: (check.contractAddress || payload.address || "0x0").slice(0, 64),
          chainName: net.label,
          txHash: payload.txHash,
          timestamp: Date.now(),
        };
        const dedupedDeployments = [
          record,
          ...next.testnetDeployments.filter((d) => d.txHash !== payload.txHash),
        ].slice(0, 20);

        const completedBuildLevels = next.completedBuildLevels.includes(
          "deployment-playbook"
        )
          ? next.completedBuildLevels
          : [...next.completedBuildLevels, "deployment-playbook"];

        next = awardXpOnce(
          {
            ...next,
            testnetDeployments: dedupedDeployments,
            completedBuildLevels,
          },
          "first-testnet-deploy",
          XP_REWARDS.TESTNET_DEPLOY,
          todayStr
        ).profile;
        next = awardXpOnce(
          next,
          "build-complete:deployment-playbook",
          XP_REWARDS.BUILD_LEVEL_COMPLETE,
          todayStr
        ).profile;
        const pioneer = unlockBadge(next, "testnet-pioneer");
        next = pioneer.profile;
        if (pioneer.newlyUnlocked) unlocked.push("testnet-pioneer");
      }

      return {
        ok: true,
        profile: next,
        newlyUnlockedBadges: unlocked,
        addedXp: Math.max(0, next.xp - startXp),
      };
    }

    case "donation": {
      const donationWallet = (
        deps.donationWalletAddress ??
        process.env.NEXT_PUBLIC_DONATION_WALLET_ADDRESS ??
        ""
      ).trim();
      if (!donationWallet || !isAddress(donationWallet)) {
        return {
          ok: false,
          status: 400,
          error: "Donation wallet is not configured on this instance.",
        };
      }
      if (!payload.txHash || !/^0x[0-9a-fA-F]{64}$/.test(payload.txHash)) {
        return { ok: false, status: 400, error: "Valid transaction hash required." };
      }
      const net = ALLOWED_DONATION_CHAINS[payload.chainId];
      if (!net) {
        return {
          ok: false,
          status: 400,
          error:
            "Donations are only verified on production networks (Ethereum, Base, Arbitrum, Optimism). Testnet txs are not eligible.",
        };
      }
      const check = await verifier({ chain: net.chain, txHash: payload.txHash });
      if (!check.ok) {
        return {
          ok: false,
          status: 400,
          error: check.error ?? "Donation transaction could not be verified on-chain.",
        };
      }
      if (!check.to || check.to.toLowerCase() !== donationWallet.toLowerCase()) {
        return {
          ok: false,
          status: 400,
          error: "Transaction recipient does not match Kovexi project wallet.",
        };
      }
      if (!check.valueWei || check.valueWei <= 0n) {
        return {
          ok: false,
          status: 400,
          error: "Donation transaction must transfer > 0 ETH.",
        };
      }

      const donationRecord = {
        txHash: payload.txHash,
        amountEth: formatEther(check.valueWei),
        chainName: net.label,
        timestamp: Date.now(),
      };
      const existing = next.donations.some((d) => d.txHash === payload.txHash);
      next = {
        ...next,
        donations: existing
          ? next.donations
          : [donationRecord, ...next.donations].slice(0, 20),
        updatedAt: Date.now(),
      };
      // Cosmetic supporter badge only (0 XP bonus — leaderboard stays strictly skill-based)
      const patron = unlockBadge(next, "protocol-patron");
      next = patron.profile;
      if (patron.newlyUnlocked) unlocked.push("protocol-patron");

      return {
        ok: true,
        profile: next,
        newlyUnlockedBadges: unlocked,
        addedXp: Math.max(0, next.xp - startXp),
      };
    }

    case "update_display_name": {
      const clean = (payload.displayName ?? "").trim().slice(0, 40);
      if (!clean) {
        return { ok: false, status: 400, error: "Display name cannot be empty." };
      }
      if (looksLikeWalletAddress(clean)) {
        return {
          ok: false,
          status: 400,
          error:
            "For your OpSec, do not use a wallet address as your public handle.",
        };
      }
      next = {
        ...next,
        displayName: clean,
        updatedAt: Date.now(),
      };
      return {
        ok: true,
        profile: next,
        newlyUnlockedBadges: unlocked,
        addedXp: Math.max(0, next.xp - startXp),
      };
    }

    case "set_leaderboard_opt_in": {
      next = {
        ...next,
        leaderboardOptIn: Boolean(payload.optIn),
        updatedAt: Date.now(),
      };
      return {
        ok: true,
        profile: next,
        newlyUnlockedBadges: unlocked,
        addedXp: Math.max(0, next.xp - startXp),
      };
    }

    default:
      return { ok: false, status: 400, error: "Unsupported progress claim action." };
  }
}

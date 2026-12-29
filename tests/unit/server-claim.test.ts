import { describe, expect, it } from "vitest";
import { BUILD_LEVELS } from "@/data/build/levels";
import { createDefaultProfile } from "@/lib/gamification/engine";
import {
  processProgressClaim,
  REQUIRED_PLAYBOOK_CHECKLIST_IDS,
} from "@/lib/progress/server-claim";

describe("Server-Authoritative Progress Claims (Anti-Cheat)", () => {
  const donationWallet = "0x42b67E87B6D94bDe94De7222FC5Cf787eBF8B42c";

  it("scores theory quizzes server-side so spoofed high scores are impossible", async () => {
    const p = createDefaultProfile("wallet:0x123", "0x123");
    const wrongRes = await processProgressClaim(
      p,
      {
        action: "theory_quiz",
        moduleId: "evm-internals",
        answers: { "m1-q1": 3, "m1-q2": 3, "m1-q3": 3, "m1-q4": 3 },
      },
      { todayStr: "2026-12-16" }
    );
    expect(wrongRes.ok).toBe(true);
    if (wrongRes.ok) {
      expect(wrongRes.extra?.scorePct).toBe(0);
      expect(wrongRes.addedXp).toBe(0);
      expect(wrongRes.profile.badges).toEqual([]);
    }

    const perfectRes = await processProgressClaim(
      p,
      {
        action: "theory_quiz",
        moduleId: "evm-internals",
        answers: { "m1-q1": 1, "m1-q2": 2, "m1-q3": 1, "m1-q4": 1 },
      },
      { todayStr: "2026-12-16" }
    );
    expect(perfectRes.ok).toBe(true);
    if (perfectRes.ok) {
      expect(perfectRes.extra?.scorePct).toBe(100);
      expect(perfectRes.profile.badges).toContain("theory-scholar");
      expect(perfectRes.profile.badges).toContain("zero-bug-quizzer");
      expect(perfectRes.addedXp).toBe(100 + 25 + 50 + 75);
    }
  });

  it("runs Solidity EVM grading server-side before awarding build level XP", async () => {
    const p = createDefaultProfile("wallet:0x123", "0x123");
    const counterLvl = BUILD_LEVELS.find((l) => l.id === "counter")!;

    const starterAttempt = await processProgressClaim(
      p,
      {
        action: "build_level",
        levelId: "counter",
        files: counterLvl.starterFiles,
      },
      { todayStr: "2026-12-16" }
    );
    expect(starterAttempt.ok).toBe(false);
    if (!starterAttempt.ok) {
      expect(starterAttempt.status).toBe(400);
    }

    const solvedAttempt = await processProgressClaim(
      p,
      {
        action: "build_level",
        levelId: "counter",
        files: counterLvl.solutionFiles,
      },
      { todayStr: "2026-12-16" }
    );
    expect(solvedAttempt.ok).toBe(true);
    if (solvedAttempt.ok) {
      expect(solvedAttempt.profile.completedBuildLevels).toContain("counter");
      expect(solvedAttempt.profile.badges).toContain("counter-spark");
      expect(solvedAttempt.addedXp).toBe(300);
    }
  });

  it("rejects Sepolia testnet donations and grants 0 XP for verified mainnet donations", async () => {
    const p = createDefaultProfile("wallet:0x123", "0x123");
    const fakeTx =
      "0x1111111111111111111111111111111111111111111111111111111111111111" as const;

    const sepoliaRes = await processProgressClaim(
      p,
      { action: "donation", txHash: fakeTx, chainId: 11155111 },
      { donationWalletAddress: donationWallet, todayStr: "2026-12-16" }
    );
    expect(sepoliaRes.ok).toBe(false);
    if (!sepoliaRes.ok) {
      expect(sepoliaRes.status).toBe(400);
    }

    const baseMainnetRes = await processProgressClaim(
      p,
      { action: "donation", txHash: fakeTx, chainId: 8453 },
      {
        donationWalletAddress: donationWallet,
        todayStr: "2026-12-16",
        verifyOnChainTx: async () => ({
          ok: true,
          to: donationWallet,
          valueWei: 10_000_000_000_000_000n,
        }),
      }
    );
    expect(baseMainnetRes.ok).toBe(true);
    if (baseMainnetRes.ok) {
      expect(baseMainnetRes.addedXp).toBe(0);
      expect(baseMainnetRes.profile.xp).toBe(0);
      expect(baseMainnetRes.profile.badges).toContain("protocol-patron");
      expect(baseMainnetRes.newlyUnlockedBadges).toContain("protocol-patron");
    }
  });

  it("completes Level 7 (deployment-playbook) when all 6 checklist items are checked and emits streak-7 toast", async () => {
    let p = createDefaultProfile("wallet:0x123", "0x123");
    p = {
      ...p,
      streakDays: 6,
      lastActiveDate: "2026-12-15",
    };

    const res = await processProgressClaim(
      p,
      {
        action: "build_playbook",
        checklistIds: [...REQUIRED_PLAYBOOK_CHECKLIST_IDS],
      },
      { todayStr: "2026-12-16" }
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.profile.streakDays).toBe(7);
      expect(res.profile.badges).toContain("streak-7");
      expect(res.newlyUnlockedBadges).toContain("streak-7");
      expect(res.profile.completedBuildLevels).toContain("deployment-playbook");
    }
  });

  it("supports explicit leaderboard opt-in toggling and rejects wallet addresses as public handles", async () => {
    const p = createDefaultProfile("wallet:0x123", "0x123");
    expect(p.leaderboardOptIn).toBe(false);

    const badHandle = await processProgressClaim(
      p,
      {
        action: "update_display_name",
        displayName: "0x42b67E87B6D94bDe94De7222FC5Cf787eBF8B42c",
      },
      { todayStr: "2026-12-28" }
    );
    expect(badHandle.ok).toBe(false);
    if (!badHandle.ok) expect(badHandle.status).toBe(400);

    const goodHandle = await processProgressClaim(
      p,
      { action: "update_display_name", displayName: "Opcode-Builder" },
      { todayStr: "2026-12-28" }
    );
    expect(goodHandle.ok).toBe(true);
    if (goodHandle.ok) expect(goodHandle.profile.displayName).toBe("Opcode-Builder");

    const optIn = await processProgressClaim(
      p,
      { action: "set_leaderboard_opt_in", optIn: true },
      { todayStr: "2026-12-28" }
    );
    expect(optIn.ok).toBe(true);
    if (optIn.ok) expect(optIn.profile.leaderboardOptIn).toBe(true);

    const optOut = await processProgressClaim(
      optIn.ok ? optIn.profile : p,
      { action: "set_leaderboard_opt_in", optIn: false },
      { todayStr: "2026-12-28" }
    );
    expect(optOut.ok).toBe(true);
    if (optOut.ok) expect(optOut.profile.leaderboardOptIn).toBe(false);
  });
});

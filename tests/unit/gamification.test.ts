import { describe, expect, it } from "vitest";
import { buildEasCredentialPayload } from "@/lib/gamification/credentials";
import {
  awardXpOnce,
  computeRank,
  createDefaultProfile,
  evaluateMilestoneBadges,
  generatePseudonym,
  generatePublicId,
  looksLikeWalletAddress,
  mergeProfiles,
  toLeaderboardEntry,
  unlockBadge,
  updateStreakForToday,
  utcWeekString,
} from "@/lib/gamification/engine";

describe("Gamification Engine", () => {
  it("computes developer ranks accurately across XP thresholds", () => {
    expect(computeRank(0).tier.title).toBe("Initiate");
    expect(computeRank(150).tier.title).toBe("Apprentice");
    expect(computeRank(450).tier.title).toBe("Solidity Scripter");
    expect(computeRank(3800).tier.title).toBe("EVM Grandmaster");
    expect(computeRank(5000).progressPct).toBe(100);
  });

  it("enforces idempotent XP awards per event key", () => {
    const p = createDefaultProfile("wallet:0x123");
    const first = awardXpOnce(p, "theory:m1:l1", 50);
    expect(first.addedXp).toBe(50);
    expect(first.profile.xp).toBe(50);

    const dup = awardXpOnce(first.profile, "theory:m1:l1", 50);
    expect(dup.addedXp).toBe(0);
    expect(dup.profile.xp).toBe(50);
  });

  it("tracks consecutive UTC daily streaks and unlocks 7-day badge", () => {
    let p = createDefaultProfile("guest");
    for (let day = 1; day <= 7; day++) {
      const dateStr = `2026-12-0${day}`;
      p = updateStreakForToday(p, dateStr);
    }
    expect(p.streakDays).toBe(7);
    expect(p.badges).toContain("streak-7");

    // Reset streak if a day is missed
    p = updateStreakForToday(p, "2026-12-10");
    expect(p.streakDays).toBe(1);
  });

  it("merges guest progress into cloud wallet profile without losing work", () => {
    let guest = createDefaultProfile("guest");
    guest = awardXpOnce(guest, "build:counter", 250).profile;
    guest = unlockBadge(guest, "first-compile").profile;
    guest.completedBuildLevels = ["counter"];
    guest.lastSession = {
      route: "/learn/build/counter",
      stream: "build",
      title: "Counter",
      updatedAt: 2000,
    };

    let cloud = createDefaultProfile("wallet:0xabc", "0xabc");
    cloud = awardXpOnce(cloud, "theory:m1:l1", 50).profile;
    cloud.completedTheoryLessons = ["evm-internals:accounts"];
    cloud.lastSession = {
      route: "/learn/theory/evm-internals",
      stream: "theory",
      title: "EVM Internals",
      updatedAt: 1000,
    };

    const merged = mergeProfiles(cloud, guest);
    expect(merged.xp).toBe(guest.xp);
    expect(merged.badges).toContain("first-compile");
    expect(merged.completedBuildLevels).toContain("counter");
    expect(merged.completedTheoryLessons).toContain("evm-internals:accounts");
    expect(merged.lastSession?.route).toBe("/learn/build/counter");

    const lb = toLeaderboardEntry(merged);
    expect(Object.keys(lb).sort()).toEqual([
      "badgeCount",
      "displayName",
      "level",
      "modulesCompleted",
      "publicId",
      "rankTitle",
      "updatedAt",
      "weeklyWindow",
      "weeklyXp",
      "xp",
    ]);
    const serialized = JSON.stringify(lb);
    expect(serialized).not.toMatch(/0x[0-9a-fA-F]{4,}/i);
    expect(serialized).not.toContain("wallet:");
    expect(lb.publicId.startsWith("pub_")).toBe(true);
  });

  it("generates privacy-safe pseudonyms, opaque publicIds, and rolls over weeklyXp cleanly", () => {
    const pseudo = generatePseudonym();
    const pubId = generatePublicId();
    expect(looksLikeWalletAddress(pseudo)).toBe(false);
    expect(pubId).toMatch(/^pub_[0-9a-f]{24}$/);

    const walletProfile = createDefaultProfile(
      "wallet:0x1234567890123456789012345678901234567890",
      "0x1234567890123456789012345678901234567890"
    );
    expect(walletProfile.leaderboardOptIn).toBe(false);
    expect(looksLikeWalletAddress(walletProfile.displayName)).toBe(false);

    const w1 = utcWeekString("2026-12-21");
    const w2 = utcWeekString("2026-12-28");
    expect(w1).not.toBe(w2);

    const a1 = awardXpOnce(walletProfile, "ev:1", 100, "2026-12-21");
    expect(a1.profile.weeklyXp).toBe(100);
    expect(a1.profile.weeklyWindow).toBe(w1);

    const a2 = awardXpOnce(a1.profile, "ev:2", 50, "2026-12-22");
    expect(a2.profile.weeklyXp).toBe(150);

    const a3 = awardXpOnce(a2.profile, "ev:3", 75, "2026-12-28");
    expect(a3.profile.weeklyXp).toBe(75);
    expect(a3.profile.weeklyWindow).toBe(w2);
    expect(a3.profile.xp).toBe(225);

    // Sanitizes legacy wallet-like display names in leaderboard projection
    const sanitized = toLeaderboardEntry({
      ...a3.profile,
      displayName: "0x42b6...B42c",
    });
    expect(looksLikeWalletAddress(sanitized.displayName)).toBe(false);
  });

  it("unlocks tiered milestone badges across all 3 streams and generates Base EAS credential digest", () => {
    const p = {
      ...createDefaultProfile("wallet:0x123", "0x1234567890123456789012345678901234567890"),
      quizScores: { m1: 80, m2: 90, m3: 75, m4: 60, m5: 100, m6: 85 },
      completedBuildLevels: [
        "counter",
        "ether-vault",
        "custom-erc20",
        "crowdfund",
        "multisig-wallet",
        "mini-amm",
        "deployment-playbook",
      ],
      completedDeconstructions: [
        "weth9",
        "openzeppelin-core",
        "uniswap-v2",
        "safe-multisig",
        "aave-v3",
        "erc4626-vault",
      ],
    };

    const res = evaluateMilestoneBadges(p);
    expect(res.unlockedBadges).toEqual(
      expect.arrayContaining([
        "theory-master",
        "counter-spark",
        "token-smith",
        "multisig-guardian",
        "zero-hint-builder",
        "full-stack-web3",
        "protocol-grand-auditor",
      ])
    );

    const cred = buildEasCredentialPayload(res.profile);
    expect(cred.schemaVersion).toBe("kovexi-eas-v1");
    expect(cred.chain).toBe("base");
    expect(cred.attestationDigest).toMatch(/^0x[0-9a-f]{64}$/);
  });
});

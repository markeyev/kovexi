import {
  BADGE_BY_ID,
  RANK_TIERS,
  type BadgeDefinition,
  type RankTier,
} from "./catalog";

export interface LastSessionPointer {
  route: string;
  stream: "theory" | "build" | "deconstruct" | "sandbox";
  title: string;
  moduleId?: string;
  lessonId?: string;
  stepIndex?: number;
  activeFile?: string;
  updatedAt: number;
}

export interface DonationRecord {
  txHash: string;
  amountEth: string;
  chainName: string;
  timestamp: number;
}

export interface TestnetDeploymentRecord {
  contractName: string;
  address: string;
  chainName: string;
  txHash: string;
  timestamp: number;
}

export interface UserProgressProfile {
  uid: string;
  walletAddress: string | null;
  publicId?: string;
  leaderboardOptIn?: boolean;
  weeklyXp?: number;
  weeklyWindow?: string | null;
  displayName: string;
  xp: number;
  level: number;
  streakDays: number;
  lastActiveDate: string | null; // YYYY-MM-DD UTC
  badges: string[];
  awardedEvents: string[]; // idempotency keys so XP is never double-counted
  completedTheoryLessons: string[];
  quizScores: Record<string, number>; // moduleId -> best percentage (0..100)
  completedBuildLevels: string[];
  assistedBuildLevels?: string[];
  completedDeconstructions: string[];
  mainnetChecklist: string[];
  testnetDeployments: TestnetDeploymentRecord[];
  donations: DonationRecord[];
  lastSession: LastSessionPointer | null;
  updatedAt: number;
}

export interface LessonSubmission {
  lessonId: string;
  files: Record<string, string>;
  activeFile: string;
  stepIndex: number;
  passedTests: string[];
  lastPassedGas?: number;
  updatedAt: number;
}

export interface LeaderboardEntry {
  publicId: string;
  displayName: string;
  xp: number;
  weeklyXp: number;
  weeklyWindow: string | null;
  level: number;
  rankTitle: string;
  badgeCount: number;
  modulesCompleted: number;
  updatedAt: number;
  isBenchmark?: boolean;
}

const PSEUDONYM_WORDS = [
  "Keccak",
  "Calldata",
  "Opcode",
  "Merkle",
  "Selector",
  "Gwei",
  "Nonce",
  "Rollup",
  "Slot",
  "Bytecode",
  "Precompile",
  "Beacon",
] as const;

export function looksLikeWalletAddress(value: string): boolean {
  return /0x[0-9a-fA-F]{4,}/i.test(value);
}

export function generatePseudonym(): string {
  const word =
    PSEUDONYM_WORDS[Math.floor(Math.random() * PSEUDONYM_WORDS.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${word}-${num}`;
}

export function generatePublicId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return `pub_${globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;
  }
  const rand = Array.from({ length: 24 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join("");
  return `pub_${rand}`;
}

export function utcWeekString(input: Date | string = new Date()): string {
  const date =
    typeof input === "string"
      ? new Date(`${input.slice(0, 10)}T00:00:00.000Z`)
      : new Date(
          Date.UTC(input.getUTCFullYear(), input.getUTCMonth(), input.getUTCDate())
        );
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7
  );
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function createDefaultProfile(
  uid = "guest",
  walletAddress: string | null = null
): UserProgressProfile {
  const isGuest = uid === "guest";
  return {
    uid,
    walletAddress,
    publicId: isGuest ? "guest" : generatePublicId(),
    leaderboardOptIn: false,
    weeklyXp: 0,
    weeklyWindow: null,
    displayName: isGuest ? "Guest Builder" : generatePseudonym(),
    xp: 0,
    level: 1,
    streakDays: 0,
    lastActiveDate: null,
    badges: [],
    awardedEvents: [],
    completedTheoryLessons: [],
    quizScores: {},
    completedBuildLevels: [],
    assistedBuildLevels: [],
    completedDeconstructions: [],
    mainnetChecklist: [],
    testnetDeployments: [],
    donations: [],
    lastSession: null,
    updatedAt: Date.now(),
  };
}

export function computeRank(xp: number): {
  tier: RankTier;
  nextTier: RankTier | null;
  progressPct: number;
} {
  let current = RANK_TIERS[0];
  let next: RankTier | null = RANK_TIERS[1] ?? null;

  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (xp >= RANK_TIERS[i].minXp) {
      current = RANK_TIERS[i];
      next = RANK_TIERS[i + 1] ?? null;
    }
  }

  if (!next) {
    return { tier: current, nextTier: null, progressPct: 100 };
  }

  const span = next.minXp - current.minXp;
  const gained = xp - current.minXp;
  const progressPct = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));
  return { tier: current, nextTier: next, progressPct };
}

export function utcDayString(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function updateStreakWithResult(
  profile: UserProgressProfile,
  todayStr = utcDayString()
): { profile: UserProgressProfile; unlockedBadges: string[] } {
  if (profile.lastActiveDate === todayStr) {
    return { profile, unlockedBadges: [] };
  }

  let nextStreak = 1;
  if (profile.lastActiveDate) {
    const prev = new Date(`${profile.lastActiveDate}T00:00:00.000Z`);
    const curr = new Date(`${todayStr}T00:00:00.000Z`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86_400_000);
    if (diffDays === 1) {
      nextStreak = profile.streakDays + 1;
    }
  }

  let updated: UserProgressProfile = {
    ...profile,
    streakDays: nextStreak,
    lastActiveDate: todayStr,
    updatedAt: Date.now(),
  };

  const unlockedBadges: string[] = [];
  if (nextStreak >= 7) {
    const res = unlockBadge(updated, "streak-7");
    updated = res.profile;
    if (res.newlyUnlocked) unlockedBadges.push("streak-7");
  }

  return { profile: updated, unlockedBadges };
}

export function updateStreakForToday(
  profile: UserProgressProfile,
  todayStr = utcDayString()
): UserProgressProfile {
  return updateStreakWithResult(profile, todayStr).profile;
}

export function awardXpOnce(
  profile: UserProgressProfile,
  eventKey: string,
  xpAmount: number,
  todayStr?: string
): { profile: UserProgressProfile; addedXp: number } {
  if (profile.awardedEvents.includes(eventKey)) {
    return { profile, addedXp: 0 };
  }
  const nextXp = profile.xp + xpAmount;
  const { tier } = computeRank(nextXp);
  const week = utcWeekString(todayStr ?? new Date());
  const nextWeeklyXp =
    xpAmount > 0
      ? (profile.weeklyWindow === week ? (profile.weeklyXp ?? 0) : 0) + xpAmount
      : profile.weeklyWindow === week
      ? (profile.weeklyXp ?? 0)
      : 0;
  return {
    addedXp: xpAmount,
    profile: {
      ...profile,
      xp: nextXp,
      weeklyXp: nextWeeklyXp,
      weeklyWindow: xpAmount > 0 ? week : profile.weeklyWindow ?? null,
      level: tier.level,
      awardedEvents: [...profile.awardedEvents, eventKey].slice(-500),
      updatedAt: Date.now(),
    },
  };
}

export function unlockBadge(
  profile: UserProgressProfile,
  badgeId: string
): { profile: UserProgressProfile; newlyUnlocked: boolean } {
  if (profile.badges.includes(badgeId) || !BADGE_BY_ID[badgeId]) {
    return { profile, newlyUnlocked: false };
  }
  const badge = BADGE_BY_ID[badgeId];
  const nextXp = profile.xp + badge.xpBonus;
  const { tier } = computeRank(nextXp);
  return {
    newlyUnlocked: true,
    profile: {
      ...profile,
      badges: [...profile.badges, badgeId],
      xp: nextXp,
      level: tier.level,
      updatedAt: Date.now(),
    },
  };
}

export function evaluateMilestoneBadges(profile: UserProgressProfile): {
  profile: UserProgressProfile;
  unlockedBadges: string[];
} {
  let next = profile;
  const unlockedBadges: string[] = [];

  const grant = (badgeId: string) => {
    const res = unlockBadge(next, badgeId);
    if (res.newlyUnlocked) {
      next = res.profile;
      unlockedBadges.push(badgeId);
    }
  };

  const passedTheoryModules = Object.values(next.quizScores).filter(
    (s) => s >= 60
  ).length;
  if (passedTheoryModules >= 6) grant("theory-master");

  if (next.completedBuildLevels.includes("counter")) grant("counter-spark");
  if (next.completedBuildLevels.includes("custom-erc20")) grant("token-smith");
  if (next.completedBuildLevels.includes("multisig-wallet")) {
    grant("multisig-guardian");
  }

  const assisted = new Set(next.assistedBuildLevels ?? []);
  const unassistedCodingBuilds = next.completedBuildLevels.filter(
    (id) => id !== "deployment-playbook" && !assisted.has(id)
  ).length;
  if (unassistedCodingBuilds >= 3) grant("zero-hint-builder");

  if (next.completedBuildLevels.length >= 7) grant("full-stack-web3");
  if (next.completedDeconstructions.length >= 6) grant("protocol-grand-auditor");
  if (next.streakDays >= 7) grant("streak-7");

  return { profile: next, unlockedBadges };
}

export function computeBadgeProgress(
  profile: UserProgressProfile,
  badge: BadgeDefinition
): { current: number; target: number; pct: number } | null {
  if (!badge.progressKind) return null;
  const { type, target } = badge.progressKind;
  let raw = 0;

  if (type === "theory_modules") {
    raw = Object.values(profile.quizScores).filter((s) => s >= 60).length;
  } else if (type === "build_levels") {
    raw = profile.completedBuildLevels.length;
  } else if (type === "deconstruct_protocols") {
    raw = profile.completedDeconstructions.length;
  } else if (type === "streak") {
    raw = profile.streakDays;
  } else if (type === "unassisted_builds") {
    const assisted = new Set(profile.assistedBuildLevels ?? []);
    raw = profile.completedBuildLevels.filter(
      (id) => id !== "deployment-playbook" && !assisted.has(id)
    ).length;
  }

  const current = Math.min(target, raw);
  const pct = Math.min(100, Math.round((current / target) * 100));
  return { current, target, pct };
}

export function totalModulesCompleted(profile: UserProgressProfile): number {
  const passedQuizzes = Object.values(profile.quizScores).filter((s) => s >= 60).length;
  return (
    passedQuizzes +
    profile.completedBuildLevels.length +
    profile.completedDeconstructions.length
  );
}

export function toLeaderboardEntry(profile: UserProgressProfile): LeaderboardEntry {
  const { tier } = computeRank(profile.xp);
  const publicId =
    profile.publicId && !profile.publicId.startsWith("wallet:")
      ? profile.publicId
      : profile.uid === "guest"
      ? "guest"
      : "pub_anon";
  const rawName = (profile.displayName || "").trim();
  const safeName =
    !rawName || looksLikeWalletAddress(rawName)
      ? `Builder-${publicId.slice(-4)}`
      : rawName;

  return {
    publicId: publicId.slice(0, 40),
    displayName: safeName.slice(0, 40),
    xp: profile.xp,
    weeklyXp: profile.weeklyXp ?? 0,
    weeklyWindow: profile.weeklyWindow ?? null,
    level: tier.level,
    rankTitle: tier.title,
    badgeCount: profile.badges.length,
    modulesCompleted: totalModulesCompleted(profile),
    updatedAt: profile.updatedAt || Date.now(),
  };
}

/**
 * Merges guest local progress into a signed-in wallet cloud profile without losing work.
 */
export function mergeProfiles(
  cloud: UserProgressProfile,
  guest: UserProgressProfile
): UserProgressProfile {
  const mergedEvents = Array.from(
    new Set([...cloud.awardedEvents, ...guest.awardedEvents])
  );
  const mergedBadges = Array.from(new Set([...cloud.badges, ...guest.badges]));
  const mergedTheory = Array.from(
    new Set([...cloud.completedTheoryLessons, ...guest.completedTheoryLessons])
  );
  const mergedBuild = Array.from(
    new Set([...cloud.completedBuildLevels, ...guest.completedBuildLevels])
  );
  const mergedAssistedBuild = Array.from(
    new Set([
      ...(cloud.assistedBuildLevels ?? []),
      ...(guest.assistedBuildLevels ?? []),
    ])
  );
  const mergedDeconstruct = Array.from(
    new Set([
      ...cloud.completedDeconstructions,
      ...guest.completedDeconstructions,
    ])
  );
  const mergedChecklist = Array.from(
    new Set([...cloud.mainnetChecklist, ...guest.mainnetChecklist])
  );

  const mergedQuizzes: Record<string, number> = { ...cloud.quizScores };
  for (const [k, score] of Object.entries(guest.quizScores)) {
    mergedQuizzes[k] = Math.max(mergedQuizzes[k] ?? 0, score);
  }

  const mergedXp = Math.max(cloud.xp, guest.xp);
  const { tier } = computeRank(mergedXp);

  const lastSession =
    (guest.lastSession?.updatedAt ?? 0) > (cloud.lastSession?.updatedAt ?? 0)
      ? guest.lastSession
      : cloud.lastSession;

  return {
    ...cloud,
    publicId: cloud.publicId || (cloud.uid === "guest" ? "guest" : generatePublicId()),
    leaderboardOptIn: Boolean(cloud.leaderboardOptIn),
    weeklyXp: Math.max(cloud.weeklyXp ?? 0, guest.weeklyXp ?? 0),
    weeklyWindow:
      (guest.weeklyWindow ?? "") > (cloud.weeklyWindow ?? "")
        ? guest.weeklyWindow ?? null
        : cloud.weeklyWindow ?? null,
    displayName:
      cloud.displayName &&
      !cloud.displayName.startsWith("Guest") &&
      !looksLikeWalletAddress(cloud.displayName)
        ? cloud.displayName
        : guest.displayName &&
          !guest.displayName.startsWith("Guest") &&
          !looksLikeWalletAddress(guest.displayName)
        ? guest.displayName
        : cloud.displayName,
    xp: mergedXp,
    level: tier.level,
    streakDays: Math.max(cloud.streakDays, guest.streakDays),
    lastActiveDate:
      (guest.lastActiveDate ?? "") > (cloud.lastActiveDate ?? "")
        ? guest.lastActiveDate
        : cloud.lastActiveDate,
    badges: mergedBadges,
    awardedEvents: mergedEvents.slice(-500),
    completedTheoryLessons: mergedTheory,
    quizScores: mergedQuizzes,
    completedBuildLevels: mergedBuild,
    assistedBuildLevels: mergedAssistedBuild,
    completedDeconstructions: mergedDeconstruct,
    mainnetChecklist: mergedChecklist,
    testnetDeployments:
      guest.testnetDeployments.length > cloud.testnetDeployments.length
        ? guest.testnetDeployments
        : cloud.testnetDeployments,
    donations:
      guest.donations.length > cloud.donations.length
        ? guest.donations
        : cloud.donations,
    lastSession,
    updatedAt: Date.now(),
  };
}

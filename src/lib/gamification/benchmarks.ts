import type { LeaderboardEntry } from "./engine";

/**
 * Curriculum milestone benchmarks displayed clearly alongside real opted-in builders
 * whenever participant count is small, avoiding fake personas or wallet addresses.
 */
export const CURRICULUM_BENCHMARKS: LeaderboardEntry[] = [
  {
    publicId: "benchmark-grandmaster",
    displayName: "EVM Grandmaster Benchmark",
    xp: 3800,
    weeklyXp: 1200,
    weeklyWindow: null,
    level: 7,
    rankTitle: "EVM Grandmaster",
    badgeCount: 14,
    modulesCompleted: 18,
    updatedAt: 0,
    isBenchmark: true,
  },
  {
    publicId: "benchmark-auditor",
    displayName: "Security Auditor Benchmark",
    xp: 2600,
    weeklyXp: 850,
    weeklyWindow: null,
    level: 6,
    rankTitle: "Security Auditor",
    badgeCount: 10,
    modulesCompleted: 14,
    updatedAt: 0,
    isBenchmark: true,
  },
  {
    publicId: "benchmark-architect",
    displayName: "Protocol Architect Benchmark",
    xp: 1600,
    weeklyXp: 550,
    weeklyWindow: null,
    level: 5,
    rankTitle: "Protocol Architect",
    badgeCount: 7,
    modulesCompleted: 10,
    updatedAt: 0,
    isBenchmark: true,
  },
  {
    publicId: "benchmark-scripter",
    displayName: "Solidity Scripter Benchmark",
    xp: 450,
    weeklyXp: 250,
    weeklyWindow: null,
    level: 3,
    rankTitle: "Solidity Scripter",
    badgeCount: 3,
    modulesCompleted: 4,
    updatedAt: 0,
    isBenchmark: true,
  },
];

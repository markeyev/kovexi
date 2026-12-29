export type BadgeTier = "bronze" | "silver" | "gold" | "patron";

export type BadgeProgressKind =
  | { type: "theory_modules"; target: number }
  | { type: "build_levels"; target: number }
  | { type: "deconstruct_protocols"; target: number }
  | { type: "streak"; target: number }
  | { type: "unassisted_builds"; target: number };

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: "sandbox" | "theory" | "builder" | "deconstruct" | "community";
  tier: BadgeTier;
  xpBonus: number;
  actionHref: string;
  actionLabel: string;
  progressKind?: BadgeProgressKind;
}

export interface RankTier {
  level: number;
  title: string;
  minXp: number;
}

export const XP_REWARDS = {
  THEORY_LESSON: 50,
  QUIZ_PASS: 100,
  QUIZ_PERFECT_BONUS: 25,
  BUILD_STEP: 75,
  BUILD_LEVEL_COMPLETE: 250,
  TESTNET_DEPLOY: 300,
  DECONSTRUCT_COMPLETE: 150,
  SANDBOX_FIRST_COMPILE: 30,
  SANDBOX_FIRST_DEPLOY: 50,
  DONATION_BONUS: 0,
} as const;

export const RANK_TIERS: RankTier[] = [
  { level: 1, title: "Initiate", minXp: 0 },
  { level: 2, title: "Apprentice", minXp: 150 },
  { level: 3, title: "Solidity Scripter", minXp: 450 },
  { level: 4, title: "Gas Optimizer", minXp: 900 },
  { level: 5, title: "Protocol Architect", minXp: 1600 },
  { level: 6, title: "Security Auditor", minXp: 2500 },
  { level: 7, title: "EVM Grandmaster", minXp: 3800 },
];

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    id: "first-compile",
    name: "First Compile",
    description: "Compiled your first Solidity smart contract in the Sandbox.",
    icon: "Terminal",
    category: "sandbox",
    tier: "bronze",
    xpBonus: 25,
    actionHref: "/sandbox",
    actionLabel: "Compile in Sandbox",
  },
  {
    id: "hello-evm",
    name: "Hello EVM",
    description: "Deployed a contract onto the in-browser Cancun EVM.",
    icon: "Cpu",
    category: "sandbox",
    tier: "bronze",
    xpBonus: 50,
    actionHref: "/sandbox",
    actionLabel: "Deploy Contract",
  },
  {
    id: "theory-scholar",
    name: "Theory Scholar",
    description: "Passed your first Theory module mastery quiz (60%+).",
    icon: "BookOpen",
    category: "theory",
    tier: "bronze",
    xpBonus: 50,
    actionHref: "/learn/theory",
    actionLabel: "Explore Theory",
  },
  {
    id: "zero-bug-quizzer",
    name: "Zero-Bug Quizzer",
    description: "Scored 100% on any Theory mastery quiz.",
    icon: "Sparkles",
    category: "theory",
    tier: "silver",
    xpBonus: 75,
    actionHref: "/learn/theory",
    actionLabel: "Ace a Quiz",
  },
  {
    id: "theory-master",
    name: "Theory Master",
    description: "Passed all 6 Theory module quizzes across EVM, Solidity, ERCs, Proxies, Security & Protocol Stack.",
    icon: "GraduationCap",
    category: "theory",
    tier: "gold",
    xpBonus: 200,
    actionHref: "/learn/theory",
    actionLabel: "Finish All 6 Modules",
    progressKind: { type: "theory_modules", target: 6 },
  },
  {
    id: "counter-spark",
    name: "Counter Spark",
    description: "Built and EVM-verified your first stateful Counter contract in Stream 2.",
    icon: "Code2",
    category: "builder",
    tier: "bronze",
    xpBonus: 50,
    actionHref: "/learn/build/counter",
    actionLabel: "Build Counter",
  },
  {
    id: "vault-defender",
    name: "Vault Defender",
    description: "Built the CEI-protected EtherVault in Stream 2.",
    icon: "ShieldCheck",
    category: "builder",
    tier: "silver",
    xpBonus: 100,
    actionHref: "/learn/build/ether-vault",
    actionLabel: "Build EtherVault",
  },
  {
    id: "token-smith",
    name: "Token Smith",
    description: "Implemented your own mintable/burnable ERC-20 token ledger from scratch.",
    icon: "Coins",
    category: "builder",
    tier: "silver",
    xpBonus: 100,
    actionHref: "/learn/build/custom-erc20",
    actionLabel: "Build ERC-20",
  },
  {
    id: "time-lord",
    name: "Time Lord",
    description: "Completed the time-locked CrowdFund contract using EVM time-warp.",
    icon: "Clock",
    category: "builder",
    tier: "silver",
    xpBonus: 100,
    actionHref: "/learn/build/crowdfund",
    actionLabel: "Build CrowdFund",
  },
  {
    id: "multisig-guardian",
    name: "MultiSig Guardian",
    description: "Engineered a multi-owner quorum governance MultiSig wallet.",
    icon: "KeyRound",
    category: "builder",
    tier: "gold",
    xpBonus: 150,
    actionHref: "/learn/build/multisig-wallet",
    actionLabel: "Build MultiSig",
  },
  {
    id: "defi-engineer",
    name: "DeFi Engineer",
    description: "Built and verified the constant-product MiniAMM DEX pool.",
    icon: "ArrowLeftRight",
    category: "builder",
    tier: "gold",
    xpBonus: 150,
    actionHref: "/learn/build/mini-amm",
    actionLabel: "Build MiniAMM",
  },
  {
    id: "zero-hint-builder",
    name: "Zero-Hint Builder",
    description: "Solved at least 3 coding challenges unassisted without applying reference solutions.",
    icon: "Zap",
    category: "builder",
    tier: "gold",
    xpBonus: 150,
    actionHref: "/learn/build",
    actionLabel: "Solve Solo",
    progressKind: { type: "unassisted_builds", target: 3 },
  },
  {
    id: "testnet-pioneer",
    name: "Testnet Pioneer",
    description: "Deployed a smart contract onto a live Ethereum testnet.",
    icon: "Rocket",
    category: "builder",
    tier: "silver",
    xpBonus: 150,
    actionHref: "/learn/build/deployment-playbook",
    actionLabel: "Deploy to Sepolia",
  },
  {
    id: "full-stack-web3",
    name: "Full-Stack Web3",
    description: "Completed all 7 Stream 2 Builder & Production Playbook milestones.",
    icon: "Trophy",
    category: "builder",
    tier: "gold",
    xpBonus: 250,
    actionHref: "/learn/build",
    actionLabel: "Finish All 7",
    progressKind: { type: "build_levels", target: 7 },
  },
  {
    id: "uniswap-archaeologist",
    name: "Uniswap Archaeologist",
    description: "Deconstructed UniswapV2Pair.sol in Stream 3 Code X-Ray.",
    icon: "Microscope",
    category: "deconstruct",
    tier: "silver",
    xpBonus: 100,
    actionHref: "/learn/deconstruct/uniswap-v2",
    actionLabel: "X-Ray Uniswap V2",
  },
  {
    id: "protocol-grand-auditor",
    name: "Protocol Grand Auditor",
    description: "Deconstructed all 6 flagship protocols (WETH9, OZ, Uniswap V2, Safe, Aave V3, ERC-4626).",
    icon: "ShieldAlert",
    category: "deconstruct",
    tier: "gold",
    xpBonus: 200,
    actionHref: "/learn/deconstruct",
    actionLabel: "Audit All 6",
    progressKind: { type: "deconstruct_protocols", target: 6 },
  },
  {
    id: "streak-7",
    name: "7-Day Streak",
    description: "Practiced smart contract engineering 7 consecutive UTC days.",
    icon: "Flame",
    category: "community",
    tier: "silver",
    xpBonus: 150,
    actionHref: "/learn/build",
    actionLabel: "Keep Streak Alive",
    progressKind: { type: "streak", target: 7 },
  },
  {
    id: "protocol-patron",
    name: "Protocol Patron",
    description:
      "Supported Kovexi with a verified mainnet/L2 ETH donation (Cosmetic Supporter Crest · 0 XP).",
    icon: "HeartHandshake",
    category: "community",
    tier: "patron",
    xpBonus: 0,
    actionHref: "/#donate",
    actionLabel: "Support Kovexi",
  },
];

export const BADGE_BY_ID: Record<string, BadgeDefinition> = Object.fromEntries(
  BADGE_CATALOG.map((b) => [b.id, b])
);

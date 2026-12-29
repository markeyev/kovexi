import { keccak256, stringToHex } from "viem";
import { computeRank, totalModulesCompleted, type UserProgressProfile } from "./engine";

export interface EasCredentialPayload {
  schemaVersion: "kovexi-eas-v1";
  chain: "base";
  recipient: string;
  displayName: string;
  rankTitle: string;
  level: number;
  xp: number;
  completedModules: number;
  badges: string[];
  completedBuildLevels: string[];
  completedDeconstructions: string[];
  issuedAt: string;
  attestationDigest: `0x${string}`;
}

export function buildEasCredentialPayload(
  profile: UserProgressProfile
): EasCredentialPayload {
  const { tier } = computeRank(profile.xp);
  const core = {
    schemaVersion: "kovexi-eas-v1" as const,
    chain: "base" as const,
    recipient: profile.walletAddress ?? profile.uid,
    displayName: profile.displayName,
    rankTitle: tier.title,
    level: tier.level,
    xp: profile.xp,
    completedModules: totalModulesCompleted(profile),
    badges: [...profile.badges].sort(),
    completedBuildLevels: [...profile.completedBuildLevels].sort(),
    completedDeconstructions: [...profile.completedDeconstructions].sort(),
    issuedAt: new Date(profile.updatedAt || Date.now()).toISOString(),
  };

  const attestationDigest = keccak256(stringToHex(JSON.stringify(core)));
  return { ...core, attestationDigest };
}

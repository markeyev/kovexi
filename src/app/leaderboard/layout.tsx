import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy-First Global Leaderboard",
  description:
    "Opt-in, pseudonymous smart contract engineering standings with zero exposed Ethereum wallet addresses.",
  path: "/leaderboard",
});

export default function LeaderboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}

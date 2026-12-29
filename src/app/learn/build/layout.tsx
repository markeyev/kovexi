import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Interactive Solidity Builder",
  description:
    "Build Counter, EtherVault, ERC-20, CrowdFund, MultiSig, and MiniAMM step by step with real multi-account Cancun EVM grading and Mobile Micro-Code blocks.",
  path: "/learn/build",
  keywords: ["Solidity exercises", "build ERC-20", "build Uniswap AMM", "smart contract challenges"],
});

export default function BuildLayout({ children }: { children: React.ReactNode }) {
  return children;
}

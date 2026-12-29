import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Ethereum & Solidity Theory Modules",
  description:
    "Six interactive theory monographs covering EVM internals, storage packing, EIP-1559 gas, Solidity mastery, DeFi standards, proxies, auditing, and the L1/L2 protocol stack.",
  path: "/learn/theory",
  keywords: ["EVM internals", "Solidity theory", "EIP-1559 gas", "storage packing"],
});

export default function TheoryLayout({ children }: { children: React.ReactNode }) {
  return children;
}

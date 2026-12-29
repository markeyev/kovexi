import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Real-World Protocol X-Ray",
  description:
    "Line-by-line interactive code deconstructions of WETH9, OpenZeppelin, Uniswap V2 Pair, Safe Multisig, Aave V3 Flash Loans, and ERC-4626 Tokenized Vaults.",
  path: "/learn/deconstruct",
  keywords: ["Uniswap V2 explained", "Aave V3 flash loan", "ERC-4626", "Safe Multisig", "WETH9"],
});

export default function DeconstructLayout({ children }: { children: React.ReactNode }) {
  return children;
}

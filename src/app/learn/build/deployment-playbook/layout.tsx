import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Testnet & Mainnet Production Playbook",
  description:
    "Deploy Solidity smart contracts to Sepolia, Base Sepolia, and Ethereum Mainnet safely with burner keystores, fork simulations, verification, and Safe Multisig checklists.",
  path: "/learn/build/deployment-playbook",
  keywords: ["deploy smart contract mainnet", "Sepolia deploy", "Foundry verification"],
  type: "article",
});

export default function PlaybookLayout({ children }: { children: React.ReactNode }) {
  return children;
}

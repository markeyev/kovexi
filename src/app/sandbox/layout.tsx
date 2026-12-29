import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "In-Browser Solidity Sandbox & Cancun EVM",
  description:
    "Write, compile (solc 0.8.28 with OpenZeppelin), deploy, and test Solidity contracts directly in your browser on a local Cancun EVM — zero install required.",
  path: "/sandbox",
  keywords: ["Solidity online compiler", "Remix alternative", "browser EVM sandbox", "solc 0.8.28"],
});

export default function SandboxLayout({ children }: { children: React.ReactNode }) {
  return children;
}

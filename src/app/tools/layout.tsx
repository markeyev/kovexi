import type { Metadata } from "next";
import React from "react";
import { EVM_TOOLS } from "@/data/tools/catalog";
import {
  buildPageMetadata,
  canonicalUrl,
  safeJsonLd,
  SITE_NAME,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Free EVM & Solidity Developer Tools",
  description:
    "9 free browser-only Ethereum developer tools: EVM storage packer, ABI encoder, ECDSA lab, EIP-1559 gas calc, reentrancy simulator, and ERC-4626 math.",
  path: "/tools",
  keywords: [
    "EVM developer tools",
    "Solidity tools online",
    "EVM storage layout calculator",
    "ABI encoder online",
    "EIP-1559 gas calculator",
    "reentrancy simulator",
    "ERC-4626 calculator",
  ],
});

export default function ToolsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Free EVM & Solidity Developer Tools | ${SITE_NAME}`,
    url: canonicalUrl("/tools"),
    description:
      "Interactive browser-only utilities for Solidity storage packing, ABI encoding, cryptography, gas estimation, and DeFi security modeling.",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: EVM_TOOLS.map((tool, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: tool.title,
        url: canonicalUrl(`/tools/${tool.id}`),
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      {children}
    </>
  );
}

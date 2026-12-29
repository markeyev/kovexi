import type { Metadata } from "next";

export const SITE_URL = "https://kovexi.xyz";
export const SITE_NAME = "Kovexi";
export const SITE_TITLE_DEFAULT =
  "Kovexi — Ethereum & Solidity Smart Contract Academy";
export const SITE_DESCRIPTION =
  "Learn Solidity 0.8.28 & EVM engineering with zero setup: interactive theory, EVM-graded builds, Uniswap V2 & Aave V3 X-Rays, and an in-browser sandbox.";
export const SITE_OG_DESCRIPTION =
  "Free Solidity 0.8.28 & Cancun EVM lab: interactive theory, EVM-graded builds, DeFi X-Rays, and an in-browser sandbox.";

export const SITE_KEYWORDS = [
  "Solidity tutorial",
  "learn smart contracts",
  "Ethereum development",
  "EVM internals",
  "Solidity sandbox",
  "in-browser Solidity compiler",
  "Uniswap V2 explained",
  "Aave V3 flash loans",
  "ERC-4626 tokenized vault",
  "smart contract security",
  "Web3 engineering",
  "Cancun EVM",
];

export function canonicalUrl(path = "/"): string {
  if (!path || path === "/") return `${SITE_URL}/`;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildPageMetadata({
  title,
  description,
  path = "/",
  keywords,
  noIndex = false,
  type = "website",
}: {
  title: string;
  description: string;
  path?: string;
  keywords?: string[];
  noIndex?: boolean;
  type?: "website" | "article";
}): Metadata {
  const url = canonicalUrl(path);
  return {
    title,
    description,
    ...(keywords?.length ? { keywords } : {}),
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      url,
      siteName: SITE_NAME,
      type,
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
    },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
  };
}

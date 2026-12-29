"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Smartphone, Wallet, X } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";

export function MobileWalletModal() {
  const { walletModalOpen, setWalletModalOpen } = usePlatform();
  const [copied, setCopied] = useState(false);

  if (!walletModalOpen) return null;

  const isClient = typeof window !== "undefined";
  const href = isClient
    ? window.location.href
    : "https://kovexi.xyz/";
  const host = isClient ? window.location.host : "kovexi.xyz";
  const pathname = isClient ? window.location.pathname : "/";
  const search = isClient ? window.location.search : "";

  const links = {
    href,
    metamask: `https://metamask.app.link/dapp/${host}${pathname}${search}`,
    coinbase: `https://go.cbwallet.com/dapp?cb_url=${encodeURIComponent(href)}`,
    trust: `https://link.trustwallet.com/open_url?coin_id=60&url=${encodeURIComponent(href)}`,
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(links.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable on non-HTTPS previews
    }
  };

  return (
    <div
      data-testid="mobile-wallet-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1A1A1D]/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={() => setWalletModalOpen(false)}
    >
      <div
        className="w-full sm:max-w-md rounded-t-xl sm:rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#3F56BA]">
              <Smartphone className="h-3.5 w-3.5" />
              Connect Wallet
            </div>
            <h2 className="font-editorial text-xl font-semibold text-[#1A1A1D]">
              Open Kovexi in a Wallet Browser
            </h2>
            <p className="text-xs text-[#48484F] leading-relaxed">
              Standard mobile Safari/Chrome doesn&apos;t inject{" "}
              <code className="rounded border border-[#DCD8CC] bg-[#F2F0E8] px-1 py-0.5 font-mono text-[11px] text-[#3F56BA]">
                window.ethereum
              </code>
              . Tap below to open this exact page inside your mobile wallet:
            </p>
          </div>
          <button
            type="button"
            onClick={() => setWalletModalOpen(false)}
            aria-label="Close wallet modal"
            className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-1.5 text-[#48484F] hover:text-[#1A1A1D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2">
          <a
            href={links.metamask}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="deeplink-metamask"
            className="flex min-h-[44px] items-center justify-between rounded-md border border-[#DCD8CC] border-l-4 border-l-[#A86D10] bg-[#FAF9F5] px-4 py-2.5 text-sm font-semibold text-[#1A1A1D] transition hover:border-[#A86D10] hover:bg-[#FDF5E6]"
          >
            <span className="flex items-center gap-2.5">
              <Wallet className="h-4 w-4 text-[#A86D10]" />
              Open in MetaMask Mobile
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-[#76767E]" />
          </a>

          <a
            href={links.coinbase}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="deeplink-coinbase"
            className="flex min-h-[44px] items-center justify-between rounded-md border border-[#DCD8CC] border-l-4 border-l-[#627EEA] bg-[#FAF9F5] px-4 py-2.5 text-sm font-semibold text-[#1A1A1D] transition hover:border-[#627EEA] hover:bg-[#EEF1FD]"
          >
            <span className="flex items-center gap-2.5">
              <Wallet className="h-4 w-4 text-[#3F56BA]" />
              Open in Coinbase Wallet
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-[#76767E]" />
          </a>

          <a
            href={links.trust}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="deeplink-trust"
            className="flex min-h-[44px] items-center justify-between rounded-md border border-[#DCD8CC] border-l-4 border-l-[#17827C] bg-[#FAF9F5] px-4 py-2.5 text-sm font-semibold text-[#1A1A1D] transition hover:border-[#17827C] hover:bg-[#E6F5F4]"
          >
            <span className="flex items-center gap-2.5">
              <Wallet className="h-4 w-4 text-[#17827C]" />
              Open in Trust Wallet
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-[#76767E]" />
          </a>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#1A1A1D] transition hover:bg-[#F2F0E8]"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-[#17827C]" />
              Copied Link — Paste in Rainbow / Rabby
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-[#48484F]" />
              Copy Link for Any Wallet Browser
            </>
          )}
        </button>

        <div className="rounded-md border border-[#17827C]/30 bg-[#E6F5F4] p-3 text-[11px] text-[#11635E] leading-relaxed">
          <strong>No rush to sign in:</strong> Your XP, quiz scores, and Solidity
          code drafts already auto-save locally on this device. On desktop, install{" "}
          <a
            href="https://metamask.io/download/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-medium hover:text-[#1A1A1D]"
          >
            MetaMask
          </a>{" "}
          or{" "}
          <a
            href="https://rabby.io/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-medium hover:text-[#1A1A1D]"
          >
            Rabby
          </a>
          .
        </div>
        <p className="text-[11px] text-center text-[#76767E]">
          Your wallet address stays private and is never shown on the public
          leaderboard. By signing in, you agree to our{" "}
          <Link href="/terms" onClick={() => setWalletModalOpen(false)} className="text-[#3F56BA] underline">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" onClick={() => setWalletModalOpen(false)} className="text-[#3F56BA] underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

"use client";

import React from "react";
import Link from "next/link";
import { HeartHandshake } from "lucide-react";
import { openOnboardingTutorial } from "@/components/layout/OnboardingModal";
import { usePlatform } from "@/context/PlatformContext";

export function Footer() {
  const { setDonateOpen } = usePlatform();

  return (
    <footer className="mt-auto border-t border-[#DCD8CC] bg-[#F2F0E8] py-5 text-xs text-[#48484F]">
      <div className="mx-auto flex max-w-7xl flex-col md:flex-row items-center justify-between gap-3 px-4">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2 gap-y-1 text-center md:text-left">
          <span className="font-mono font-semibold text-[#3F56BA]">Ξ</span>
          <span>
            Kovexi · Educational only — audit before mainnet ·{" "}
            <span className="font-mono">solc 0.8.28</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/learn/build/deployment-playbook"
            className="hover:text-[#1A1A1D] transition"
          >
            Testnet &amp; Mainnet Guide
          </Link>
          <Link href="/tools" className="hover:text-[#1A1A1D] transition">
            EVM Tools
          </Link>
          <Link href="/sandbox" className="hover:text-[#1A1A1D] transition">
            Sandbox
          </Link>
          <button
            type="button"
            data-testid="open-onboarding-btn"
            onClick={openOnboardingTutorial}
            className="hover:text-[#1A1A1D] transition cursor-pointer"
          >
            Platform Briefing
          </button>
          <Link href="/terms" className="hover:text-[#1A1A1D] transition">
            Terms
          </Link>
          <Link href="/privacy" className="hover:text-[#1A1A1D] transition">
            Privacy
          </Link>
          <button
            type="button"
            onClick={() => setDonateOpen(true)}
            className="inline-flex items-center gap-1 font-medium text-[#3F56BA] hover:text-[#1A1A1D] transition"
          >
            <HeartHandshake className="h-3.5 w-3.5" />
            Support with ETH
          </button>
        </div>
      </div>
    </footer>
  );
}

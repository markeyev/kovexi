"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Code2, Rocket, Sparkles } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { BUILD_LEVELS } from "@/data/build/levels";

export default function BuildIndexPage() {
  const { profile } = usePlatform();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-8">
      <div className="space-y-2 border-b border-[#DCD8CC] pb-6">
        <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#17827C]">
          <Code2 className="h-3.5 w-3.5" />
          § 02 · Interactive Builder
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1A1A1D]">
          From Counter to DeFi AMM &amp; Mainnet Launch
        </h1>
        <p className="max-w-2xl text-sm text-[#48484F] leading-relaxed">
          Write real Solidity contracts in the Carbon Obsidian Sandbox or tap
          Micro-Code blocks on mobile, validate against live Cancun EVM graders,
          and ship via the Sepolia &amp; Mainnet Playbook.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {BUILD_LEVELS.map((lvl) => {
          const done = profile.completedBuildLevels.includes(lvl.id);
          return (
            <Link
              key={lvl.id}
              href={`/learn/build/${lvl.id}`}
              className="group rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 transition hover:border-[#17827C] flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-sm border border-[#DCD8CC] bg-[#F2F0E8] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#17827C]">
                    LVL {lvl.number} · {lvl.difficulty}
                  </span>
                  {done ? (
                    <span className="inline-flex items-center gap-1 rounded-sm border border-[#17827C]/30 bg-[#E6F5F4] px-2 py-0.5 font-mono text-[11px] font-medium text-[#11635E]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Solved
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#A86D10]">
                      <Sparkles className="h-3 w-3" /> +{lvl.xpReward} XP
                    </span>
                  )}
                </div>

                <h2 className="font-editorial text-xl font-semibold text-[#1A1A1D] group-hover:text-[#17827C]">
                  {lvl.title}
                </h2>
                <p className="text-xs text-[#48484F] leading-relaxed">
                  {lvl.summary}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E6E2D6] pt-3 text-xs">
                <span className="font-mono text-[11px] text-[#76767E]">
                  {lvl.activeFile}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#17827C]">
                  Launch IDE{" "}
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          );
        })}

        {/* Level 7: Testnet & Mainnet Playbook */}
        <Link
          href="/learn/build/deployment-playbook"
          className="group rounded-lg border border-[#DCD8CC] border-l-4 border-l-[#A86D10] bg-[#FDF5E6]/50 p-6 transition hover:border-[#A86D10] flex flex-col justify-between md:col-span-2 lg:col-span-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-sm border border-[#A86D10]/30 bg-[#FFFFFF] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#A86D10]">
                  <Rocket className="h-3.5 w-3.5" />
                  LVL 7 · Production Deployment Playbook
                </div>
                {profile.completedBuildLevels.includes("deployment-playbook") && (
                  <span className="inline-flex items-center gap-1 rounded-sm border border-[#17827C]/30 bg-[#E6F5F4] px-2 py-0.5 font-mono text-[11px] font-medium text-[#11635E]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Solved
                  </span>
                )}
              </div>
              <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D] group-hover:text-[#A86D10]">
                Testnet Setup → Etherscan Verification → Mainnet Launch
              </h2>
              <p className="max-w-3xl text-xs text-[#48484F] leading-relaxed">
                Complete guide on wallet/secret hygiene (
                <code className="font-mono text-[#1A1A1D]">cast wallet import</code>
                ), RPCs &amp; Sepolia faucets, live one-click testnet deployment,
                Foundry verification commands, and the Safe Multisig launch checklist.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#1A1A1D] px-4 py-2.5 text-xs font-semibold text-[#FAF9F5] shrink-0">
              Open Playbook <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}

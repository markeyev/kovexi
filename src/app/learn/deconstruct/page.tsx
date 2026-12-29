"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Microscope, Sparkles } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { PROTOCOL_DECONSTRUCTIONS } from "@/data/deconstruct/protocols";

export default function DeconstructIndexPage() {
  const { profile } = usePlatform();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-8">
      <div className="space-y-2 border-b border-[#DCD8CC] pb-6">
        <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#A86D10]">
          <Microscope className="h-3.5 w-3.5" />
          § 03 · Protocol Deconstruction
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1A1A1D]">
          Code X-Ray: Contracts from Top Market Players
        </h1>
        <p className="max-w-2xl text-sm text-[#48484F] leading-relaxed">
          Inspect authentic production patterns from WETH9, OpenZeppelin, Uniswap
          V2, Safe Multisig, Aave V3, and ERC-4626 Vaults. Jump to annotated lines
          and fork directly into the Carbon Workbench.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {PROTOCOL_DECONSTRUCTIONS.map((p) => {
          const done = profile.completedDeconstructions.includes(p.id);
          return (
            <Link
              key={p.id}
              href={`/learn/deconstruct/${p.id}`}
              className="group rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 transition hover:border-[#A86D10] flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-sm border border-[#DCD8CC] bg-[#F2F0E8] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#A86D10]">
                    {p.difficulty}
                  </span>
                  {done ? (
                    <span className="inline-flex items-center gap-1 rounded-sm border border-[#17827C]/30 bg-[#E6F5F4] px-2 py-0.5 font-mono text-[11px] font-medium text-[#11635E]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#A86D10]">
                      <Sparkles className="h-3 w-3" /> +150 XP
                    </span>
                  )}
                </div>

                <div className="font-mono text-[11px] text-[#76767E]">
                  {p.protocol}
                </div>
                <h2 className="font-editorial text-xl font-semibold text-[#1A1A1D] group-hover:text-[#A86D10]">
                  {p.name}
                </h2>
                <p className="text-xs text-[#48484F] leading-relaxed">
                  {p.summary}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E6E2D6] pt-3 text-xs">
                <span className="font-mono text-[11px] text-[#76767E]">
                  {p.annotations.length} X-Ray Notes
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#A86D10]">
                  Open X-Ray{" "}
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { THEORY_MODULES } from "@/data/theory/modules";

export default function TheoryIndexPage() {
  const { profile } = usePlatform();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-8">
      <div className="space-y-2 border-b border-[#DCD8CC] pb-6">
        <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#3F56BA]">
          <BookOpen className="h-3.5 w-3.5" />
          § 01 · Theory &amp; Foundations
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1A1A1D]">
          EVM, Solidity &amp; Protocol Stack
        </h1>
        <p className="max-w-2xl text-sm text-[#48484F] leading-relaxed">
          Build deep mental models of Ethereum storage slots, gas mechanics, token
          standards, upgradeable proxies, cryptography, and rollups — with Guided
          and Deep Dive layers, interactive labs, and mastery quizzes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {THEORY_MODULES.map((mod) => {
          const completedLessons = mod.lessons.filter((l) =>
            profile.completedTheoryLessons.includes(`${mod.id}:${l.id}`)
          ).length;
          const bestQuiz = profile.quizScores[mod.id];
          const passed = bestQuiz !== undefined && bestQuiz >= 60;

          return (
            <Link
              key={mod.id}
              href={`/learn/theory/${mod.id}`}
              className="group rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 transition hover:border-[#627EEA] flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-sm border border-[#DCD8CC] bg-[#F2F0E8] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#3F56BA]">
                    § 1.{mod.number} · {mod.difficulty}
                  </span>
                  {passed ? (
                    <span className="inline-flex items-center gap-1 rounded-sm border border-[#17827C]/30 bg-[#E6F5F4] px-2 py-0.5 font-mono text-[11px] font-medium text-[#11635E]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Quiz {bestQuiz}%
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#A86D10]">
                      <Sparkles className="h-3 w-3" />+
                      {mod.lessons.length * 50 + 100} XP
                    </span>
                  )}
                </div>

                <h2 className="font-editorial text-xl font-semibold text-[#1A1A1D] group-hover:text-[#3F56BA]">
                  {mod.title}
                </h2>
                <p className="text-xs text-[#48484F] leading-relaxed">
                  {mod.subtitle}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E6E2D6] pt-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#76767E]">
                  <Clock className="h-3.5 w-3.5" />
                  {completedLessons}/{mod.lessons.length} lessons · {mod.quiz.length} Qs
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#3F56BA]">
                  Open{" "}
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

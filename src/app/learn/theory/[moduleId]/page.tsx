"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  ExternalLink,
  HelpCircle,
  Layers,
  Lightbulb,
  ListTree,
  ShieldAlert,
  Sparkles,
  Terminal,
  ThumbsDown,
  ThumbsUp,
  X,
  XCircle,
} from "lucide-react";
import { SANDBOX_HANDOFF_KEY } from "@/app/sandbox/page";
import { SandboxWorkspace } from "@/components/sandbox/SandboxWorkspace";
import { AbiEncoderVisualizer } from "@/components/theory/AbiEncoderVisualizer";
import { CalldataMemoryVisualizer } from "@/components/theory/CalldataMemoryVisualizer";
import { GasCalculator } from "@/components/theory/GasCalculator";
import { KeySignatureVisualizer } from "@/components/theory/KeySignatureVisualizer";
import { ProxyCollisionVisualizer } from "@/components/theory/ProxyCollisionVisualizer";
import { ReentrancyVisualizer } from "@/components/theory/ReentrancyVisualizer";
import { StorageSlotVisualizer } from "@/components/theory/StorageSlotVisualizer";
import { TxLifecycleL2Visualizer } from "@/components/theory/TxLifecycleL2Visualizer";
import { VaultShareMathVisualizer } from "@/components/theory/VaultShareMathVisualizer";
import { RichText } from "@/components/ui/RichText";
import { usePlatform } from "@/context/PlatformContext";
import { THEORY_MODULES } from "@/data/theory/modules";
import type { TheorySection } from "@/data/theory/types";

const DEPTH_STORAGE_KEY = "kovexi:theory-depth";

function TheorySectionBlock({
  sec,
  id,
  accentClass = "text-[#1A1A1D]",
}: {
  sec: TheorySection;
  id?: string;
  accentClass?: string;
}) {
  return (
    <div id={id} className="space-y-4 border-t border-[#E6E2D6] pt-6">
      <h3 className={`font-editorial text-xl sm:text-2xl font-semibold ${accentClass}`}>
        <RichText text={sec.heading} />
      </h3>

      {sec.paragraphs.map((p, pIdx) => (
        <p key={pIdx} className="text-[14.5px] text-[#323238] leading-relaxed">
          <RichText text={p} />
        </p>
      ))}

      {sec.bullets && sec.bullets.length > 0 && (
        <ul className="list-disc pl-5 space-y-2 text-sm text-[#323238]">
          {sec.bullets.map((b, bIdx) => (
            <li key={bIdx} className="leading-relaxed">
              <RichText text={b} />
            </li>
          ))}
        </ul>
      )}

      {sec.table && (
        <div className="overflow-x-auto rounded-md border border-[#DCD8CC] bg-[#FFFFFF]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#DCD8CC] bg-[#F2F0E8] font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
              <tr>
                {sec.table.headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-3 py-2.5">
                    <RichText text={h} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2D6]">
              {sec.table.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#FAF9F5]">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2.5 text-[#323238] align-top">
                      <RichText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {sec.workedExample && (
        <div className="rounded-md border border-[#17827C]/35 border-l-4 border-l-[#17827C] bg-[#E6F5F4]/60 p-4 space-y-2.5">
          <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#11635E]">
            <RichText text={sec.workedExample.title} />
          </div>
          <ol className="space-y-1.5 text-xs text-[#1A1A1D]">
            {sec.workedExample.steps.map((step, sIdx) => (
              <li key={sIdx} className="leading-relaxed">
                <RichText text={step} />
              </li>
            ))}
          </ol>
          <div className="rounded-md border border-[#17827C]/30 bg-[#FFFFFF] px-3 py-2 text-xs text-[#11635E]">
            <RichText text={sec.workedExample.result} />
          </div>
        </div>
      )}

      {sec.codeComparison && (
        <div className="rounded-md border border-[#2C2C32] bg-[#141416] p-4 space-y-3">
          <div className="font-mono text-xs font-semibold text-[#E4E4E7]">
            {sec.codeComparison.title}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-md border border-[#B83232]/45 bg-[#1B1B1F] overflow-hidden">
              <div className="flex items-center gap-1.5 border-b border-[#B83232]/30 bg-[#B83232]/15 px-3 py-1.5 text-[11px] font-semibold text-[#F28B82]">
                <ThumbsDown className="h-3 w-3" />
                {sec.codeComparison.badLabel}
              </div>
              <pre className="overflow-x-auto p-3 font-mono text-[11px] text-[#FAD2CF] workbench-scroll">
                {sec.codeComparison.badCode}
              </pre>
            </div>
            <div className="rounded-md border border-[#17827C]/50 bg-[#1B1B1F] overflow-hidden">
              <div className="flex items-center gap-1.5 border-b border-[#17827C]/35 bg-[#17827C]/15 px-3 py-1.5 text-[11px] font-semibold text-[#4FD1C5]">
                <ThumbsUp className="h-3 w-3" />
                {sec.codeComparison.goodLabel}
              </div>
              <pre className="overflow-x-auto p-3 font-mono text-[11px] text-[#D1F5F2] workbench-scroll">
                {sec.codeComparison.goodCode}
              </pre>
            </div>
          </div>
          <p className="text-xs text-[#C4C4CC]">
            <RichText text={sec.codeComparison.explanation} inverted />
          </p>
        </div>
      )}

      {sec.keyTakeaway && (
        <div className="flex items-start gap-2 rounded-md border border-[#A86D10]/35 border-l-4 border-l-[#A86D10] bg-[#FDF5E6] p-3 text-xs text-[#6B4306]">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#A86D10]" />
          <span>
            <strong>Key Takeaway:</strong> <RichText text={sec.keyTakeaway} />
          </span>
        </div>
      )}
    </div>
  );
}

export default function TheoryModulePage({
  params,
}: {
  params: Promise<{ moduleId: string }>;
}) {
  const { moduleId } = use(params);
  const router = useRouter();
  const {
    profile,
    recordSession,
    markTheoryLessonComplete,
    recordQuizScore,
  } = usePlatform();

  const mod = THEORY_MODULES.find((m) => m.id === moduleId);
  const [activeTab, setActiveTab] = useState<string>(
    mod?.lessons[0]?.id ?? "quiz"
  );
  const [depthMode, setDepthMode] = useState<"beginner" | "deep">("beginner");
  const [glossaryExpanded, setGlossaryExpanded] = useState(false);
  const [miniSandboxSnippet, setMiniSandboxSnippet] = useState<{
    title: string;
    fileName: string;
    code: string;
    badge?: string;
  } | null>(null);
  const [quickChecks, setQuickChecks] = useState<Record<string, number>>({});
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Restore saved reader depth preference cleanly after hydration
  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(DEPTH_STORAGE_KEY);
    if (saved === "deep" || saved === "beginner") {
      Promise.resolve().then(() => {
        setDepthMode(saved);
        if (saved === "deep") setGlossaryExpanded(true);
      });
    }
  }, []);

  const updateDepthMode = (next: "beginner" | "deep") => {
    setDepthMode(next);
    setGlossaryExpanded(next === "deep");
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DEPTH_STORAGE_KEY, next);
    }
  };

  // Support deep links like /learn/theory/evm-internals?lesson=abi-encoding cleanly without SSR suspense issues
  useEffect(() => {
    if (!mod || typeof window === "undefined") return;
    const syncLessonFromUrl = (rawSearch?: string) => {
      const searchStr =
        rawSearch !== undefined
          ? rawSearch.includes("?")
            ? rawSearch.slice(rawSearch.indexOf("?"))
            : ""
          : window.location.search;
      const paramsObj = new URLSearchParams(searchStr);
      const requestedLesson = paramsObj.get("lesson");
      if (
        requestedLesson &&
        (requestedLesson === "quiz" ||
          mod.lessons.some((l) => l.id === requestedLesson))
      ) {
        setActiveTab(requestedLesson);
      }
    };
    Promise.resolve().then(() => syncLessonFromUrl());
    const onNav = (e: Event) => {
      const href = (e as CustomEvent<string>).detail;
      if (typeof href === "string" && href.includes(`/learn/theory/${mod.id}`)) {
        syncLessonFromUrl(href);
      }
    };
    window.addEventListener("kovexi:navigate", onNav);
    return () => window.removeEventListener("kovexi:navigate", onNav);
  }, [mod]);

  useEffect(() => {
    if (!mod) return;
    recordSession({
      route: `/learn/theory/${mod.id}`,
      stream: "theory",
      title: `Theory Module ${mod.number}: ${mod.title}`,
      moduleId: mod.id,
      lessonId: activeTab,
    });
  }, [mod, activeTab, recordSession]);

  if (!mod) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center space-y-4">
        <h1 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
          Module Not Found
        </h1>
        <Link href="/learn/theory" className="text-sm text-[#3F56BA] hover:underline">
          Back to Theory Curriculum
        </Link>
      </div>
    );
  }

  const activeLesson = mod.lessons.find((l) => l.id === activeTab);

  const handleOpenInSandbox = (snippet: {
    title: string;
    fileName: string;
    code: string;
  }) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        SANDBOX_HANDOFF_KEY,
        JSON.stringify({
          title: snippet.title,
          activeFile: snippet.fileName,
          files: { [snippet.fileName]: snippet.code },
        })
      );
    }
    router.push("/sandbox");
  };

  const handleSubmitQuiz = () => {
    let correct = 0;
    for (const q of mod.quiz) {
      if (answers[q.id] === q.correctIndex) correct++;
    }
    const pct = Math.round((correct / mod.quiz.length) * 100);
    setQuizSubmitted(true);
    recordQuizScore(mod.id, pct, answers);
  };

  const quizScorePct = (() => {
    let correct = 0;
    for (const q of mod.quiz) {
      if (answers[q.id] === q.correctIndex) correct++;
    }
    return Math.round((correct / mod.quiz.length) * 100);
  })();

  const selectedQuickAnswer = activeLesson
    ? quickChecks[activeLesson.id]
    : undefined;

  const lessonsDoneInMod = mod.lessons.filter((l) =>
    profile.completedTheoryLessons.includes(`${mod.id}:${l.id}`)
  ).length;
  const quizPassed = (profile.quizScores[mod.id] ?? 0) >= 60;
  const moduleProgressPct = Math.round(
    ((lessonsDoneInMod + (quizPassed ? 1 : 0)) / (mod.lessons.length + 1)) * 100
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/learn/theory"
          className="inline-flex items-center gap-1.5 text-xs text-[#48484F] hover:text-[#1A1A1D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Theory Modules
        </Link>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-[#DCD8CC] bg-[#F2F0E8] p-0.5 text-[11px]">
            <button
              type="button"
              data-testid="depth-mode-guided"
              onClick={() => updateDepthMode("beginner")}
              className={`rounded px-2.5 py-1 font-medium transition ${
                depthMode === "beginner"
                  ? "bg-[#FFFFFF] text-[#1A1A1D] shadow-xs"
                  : "text-[#48484F] hover:text-[#1A1A1D]"
              }`}
            >
              Guided Mode
            </button>
            <button
              type="button"
              data-testid="depth-mode-deep"
              onClick={() => updateDepthMode("deep")}
              className={`rounded px-2.5 py-1 font-medium transition ${
                depthMode === "deep"
                  ? "bg-[#627EEA] text-white"
                  : "text-[#48484F] hover:text-[#1A1A1D]"
              }`}
            >
              Deep Dive
            </button>
          </div>
          <span className="rounded-sm border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1 font-mono text-[11px] text-[#48484F]">
            § 1.{mod.number} · {mod.difficulty}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1A1A1D]">
            {mod.title}
          </h1>
          <p className="mt-1 text-sm text-[#48484F]">{mod.subtitle}</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#76767E]">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#DCD8CC]">
            <div
              className="h-full bg-[#627EEA] transition-all"
              style={{ width: `${moduleProgressPct}%` }}
            />
          </div>
          <span className="font-mono text-[11px] text-[#48484F] shrink-0">
            {lessonsDoneInMod}/{mod.lessons.length} Lessons · Quiz{" "}
            {profile.quizScores[mod.id] !== undefined
              ? `${profile.quizScores[mod.id]}%`
              : "Pending"}
          </span>
        </div>
      </div>

      {/* Lesson + Quiz Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#DCD8CC] pb-3">
        {mod.lessons.map((lesson, idx) => {
          const done = profile.completedTheoryLessons.includes(
            `${mod.id}:${lesson.id}`
          );
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => setActiveTab(lesson.id)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                activeTab === lesson.id
                  ? "border-[#627EEA] bg-[#EEF1FD] text-[#3F56BA]"
                  : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F] hover:border-[#C2BCB0] hover:text-[#1A1A1D]"
              }`}
            >
              {done && <CheckCircle2 className="h-3.5 w-3.5 text-[#17827C]" />}
              {idx + 1}. {lesson.title}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setActiveTab("quiz")}
          data-testid="theory-quiz-tab"
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
            activeTab === "quiz"
              ? "border-[#A86D10] bg-[#FDF5E6] text-[#8E5B08]"
              : "border-[#DCD8CC] bg-[#FFFFFF] text-[#A86D10] hover:border-[#A86D10]/50"
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          Mastery Quiz ({mod.quiz.length} Qs)
        </button>
      </div>

      {/* Studio Reader View */}
      {activeTab !== "quiz" && activeLesson && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sticky Studio Outline Rail */}
          <aside className="lg:col-span-3 lg:sticky lg:top-20 rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 space-y-4">
            <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#76767E]">
              <ListTree className="h-3.5 w-3.5 text-[#3F56BA]" />
              Lesson Outline
            </div>
            <nav className="space-y-1 text-xs">
              <a
                href="#mental-model"
                className="block rounded-md px-2.5 py-1.5 text-[#48484F] hover:bg-[#F2F0E8] hover:text-[#1A1A1D]"
              >
                Mental Model
              </a>
              {activeLesson.glossary.length > 0 && (
                <a
                  href="#key-terms"
                  className="block rounded-md px-2.5 py-1.5 text-[#48484F] hover:bg-[#F2F0E8] hover:text-[#1A1A1D]"
                >
                  Key Terms ({activeLesson.glossary.length})
                </a>
              )}
              {activeLesson.sections.map((s, sIdx) => (
                <a
                  key={sIdx}
                  href={`#sec-${sIdx}`}
                  className="block rounded-md px-2.5 py-1.5 text-[#48484F] hover:bg-[#F2F0E8] hover:text-[#1A1A1D]"
                >
                  <RichText text={s.heading} />
                </a>
              ))}
              {activeLesson.visualizer && (
                <a
                  href="#interactive-lab"
                  className="block rounded-md px-2.5 py-1.5 font-medium text-[#17827C] hover:bg-[#E6F5F4]"
                >
                  Interactive Lab
                </a>
              )}
              {depthMode === "deep" && (
                <>
                  <div className="mt-2 border-t border-[#E6E2D6] pt-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#3F56BA] px-2.5">
                    Deep Dive Layers
                  </div>
                  <a
                    href="#deep-dive-internals"
                    className="block rounded-md px-2.5 py-1.5 text-[#3F56BA] hover:bg-[#EEF1FD]"
                  >
                    Internals &amp; Spec Math
                  </a>
                  <a
                    href="#deep-dive-trace"
                    className="block rounded-md px-2.5 py-1.5 text-[#3F56BA] hover:bg-[#EEF1FD]"
                  >
                    EVM / Byte Trace
                  </a>
                  <a
                    href="#deep-dive-incident"
                    className="block rounded-md px-2.5 py-1.5 text-[#B83232] hover:bg-[#FDECEC]"
                  >
                    Mainnet Post-Mortem
                  </a>
                  <a
                    href="#deep-dive-lab"
                    className="block rounded-md px-2.5 py-1.5 text-[#17827C] hover:bg-[#E6F5F4]"
                  >
                    Deep Dive EVM Lab
                  </a>
                </>
              )}
              <a
                href="#quick-check"
                className="block rounded-md px-2.5 py-1.5 font-medium text-[#3F56BA] hover:bg-[#EEF1FD]"
              >
                Quick Check
              </a>
            </nav>

            {activeLesson.sandboxSnippet && (
              <div className="border-t border-[#E6E2D6] pt-3 space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    setMiniSandboxSnippet({
                      ...activeLesson.sandboxSnippet!,
                      badge: "Inline Lesson Lab",
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1A1A1D] px-3 py-2 text-xs font-semibold text-[#FAF9F5] hover:bg-[#33333A]"
                >
                  <Cpu className="h-3.5 w-3.5 text-[#4FD1C5]" />
                  Run Inline Mini-Lab
                </button>
              </div>
            )}
          </aside>

          {/* Main Reading Canvas */}
          <div className="lg:col-span-9 rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 sm:p-8 space-y-7">
            {/* Lesson Header */}
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#76767E]">
                <Clock className="h-3.5 w-3.5 text-[#3F56BA]" />
                {activeLesson.readTimeMin} min read ·{" "}
                <span className="text-[#48484F]">
                  {depthMode === "deep" ? "Deep Dive Monograph" : "Guided Monograph"}
                </span>
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1A1A1D]">
                {activeLesson.title}
              </h2>
              <p className="text-sm text-[#48484F] leading-relaxed">
                <RichText text={activeLesson.summary} />
              </p>
              {depthMode === "deep" && (
                <div className="mt-3 rounded-md border border-[#627EEA]/40 bg-[#EEF1FD] px-4 py-2.5 text-xs text-[#2B3D8F] flex items-start gap-2.5">
                  <Layers className="h-4 w-4 shrink-0 text-[#3F56BA] mt-0.5" />
                  <div>
                    <strong className="text-[#1A1A1D]">Deep Dive Engineering Mode:</strong>{" "}
                    <RichText text={activeLesson.deepDive.subtitle} />
                  </div>
                </div>
              )}
            </div>

            {/* Plain-English Analogy */}
            <div
              id="mental-model"
              className="rounded-md border border-[#DCD8CC] border-l-4 border-l-[#627EEA] bg-[#FAF9F5] p-4 space-y-1.5"
            >
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#3F56BA]">
                <Sparkles className="h-3.5 w-3.5" />
                Mental Model — {activeLesson.analogy.title}
              </div>
              <p className="text-sm text-[#323238] leading-relaxed">
                <RichText text={activeLesson.analogy.story} />
              </p>
            </div>

            {/* Collapsible Glossary */}
            {activeLesson.glossary.length > 0 && (
              <div id="key-terms" className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setGlossaryExpanded((v) => !v)}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#48484F] hover:text-[#1A1A1D]"
                >
                  {glossaryExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5 text-[#3F56BA]" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-[#3F56BA]" />
                  )}
                  <BookMarked className="h-3.5 w-3.5 text-[#3F56BA]" />
                  Key Terms ({activeLesson.glossary.length}) —{" "}
                  <span className="font-sans text-[11px] font-normal text-[#76767E]">
                    {glossaryExpanded ? "Click to collapse" : "Click to expand definitions"}
                  </span>
                </button>
                {!glossaryExpanded ? (
                  <div className="flex flex-wrap gap-2">
                    {activeLesson.glossary.map((item, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setGlossaryExpanded(true)}
                        className="rounded-sm border border-[#DCD8CC] bg-[#F2F0E8] px-2.5 py-1 text-xs font-semibold text-[#3F56BA] hover:border-[#627EEA]"
                      >
                        <RichText text={item.term} />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeLesson.glossary.map((item, i) => (
                      <div
                        key={i}
                        className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3 space-y-1"
                      >
                        <div className="text-xs font-bold text-[#3F56BA]">
                          <RichText text={item.term} />
                        </div>
                        <p className="text-xs text-[#48484F] leading-relaxed">
                          <RichText text={item.definition} />
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Structured Teaching Sections */}
            {activeLesson.sections.map((sec, idx) => (
              <TheorySectionBlock
                key={idx}
                id={`sec-${idx}`}
                sec={sec}
                accentClass="text-[#1A1A1D]"
              />
            ))}

            {/* Guided vs. Deep Dive Branch */}
            {depthMode === "beginner" ? (
              <div
                data-testid="deep-dive-upsell"
                className="rounded-lg border border-[#627EEA]/40 bg-[#EEF1FD]/65 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#3F56BA]">
                    <Layers className="h-4 w-4 text-[#627EEA]" />
                    Ready to go deeper?
                  </div>
                  <span className="rounded-sm border border-[#627EEA]/35 bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#3F56BA]">
                    +{activeLesson.deepDive.sections.length} Deep Sections · Trace · Post-Mortem · Lab
                  </span>
                </div>
                <p className="text-xs text-[#323238] leading-relaxed">
                  Switch to <strong>Deep Dive</strong> to unlock:{" "}
                  <RichText text={activeLesson.deepDive.subtitle} />
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-[#323238]">
                  <li className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-2.5">
                    <span className="font-semibold text-[#3F56BA] block">EVM / Byte Trace</span>
                    {activeLesson.deepDive.evmTrace.title}
                  </li>
                  <li className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-2.5">
                    <span className="font-semibold text-[#B83232] block">Mainnet Post-Mortem</span>
                    {activeLesson.deepDive.productionIncident.title}
                  </li>
                  <li className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-2.5">
                    <span className="font-semibold text-[#17827C] block">Hands-On Challenge</span>
                    {activeLesson.deepDive.handsOnChallenge.title}
                  </li>
                </ul>
                <button
                  type="button"
                  onClick={() => updateDepthMode("deep")}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#627EEA] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#4A63C9]"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Unlock Deep Dive for This Lesson
                </button>
              </div>
            ) : (
              <div
                data-testid="deep-dive-panel"
                className="rounded-lg border border-[#627EEA]/45 bg-[#FAF9F5] p-5 sm:p-6 space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#3F56BA]">
                    <Layers className="h-4 w-4 text-[#627EEA]" />
                    Deep Dive Internals &amp; Production Engineering
                  </div>
                  <span className="rounded-sm border border-[#627EEA]/35 bg-[#EEF1FD] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#3F56BA]">
                    Protocol Spec Level
                  </span>
                </div>

                <div id="deep-dive-internals" className="space-y-4">
                  {activeLesson.deepDive.sections.map((sec, idx) => (
                    <TheorySectionBlock
                      key={idx}
                      sec={sec}
                      accentClass="text-[#3F56BA]"
                    />
                  ))}
                </div>

                {/* EVM / Protocol Trace Table (Carbon Obsidian) */}
                <div
                  id="deep-dive-trace"
                  className="rounded-md border border-[#2C2C32] bg-[#141416] overflow-hidden"
                >
                  <div className="flex items-center gap-2 border-b border-[#2C2C32] bg-[#1B1B1F] px-4 py-2.5 font-mono text-xs font-semibold text-[#8EA4FF]">
                    <Terminal className="h-3.5 w-3.5" />
                    {activeLesson.deepDive.evmTrace.title}
                  </div>
                  <div className="overflow-x-auto workbench-scroll">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#2C2C32] font-mono text-[10px] uppercase tracking-wider text-[#9E9EA8]">
                        <tr>
                          <th className="px-3 py-2">Opcode / Step</th>
                          <th className="px-3 py-2">Stack / State Effect</th>
                          <th className="px-3 py-2">Gas / Window</th>
                          <th className="px-3 py-2">Engineering Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#232329] font-mono text-[11px]">
                        {activeLesson.deepDive.evmTrace.steps.map((st, sIdx) => (
                          <tr key={sIdx}>
                            <td className="px-3 py-2 font-semibold text-[#8EA4FF] whitespace-nowrap">
                              {st.op}
                            </td>
                            <td className="px-3 py-2 text-[#4FD1C5]">
                              {st.stackOrState}
                            </td>
                            <td className="px-3 py-2 text-[#F6C343] whitespace-nowrap">
                              {st.gas ?? "—"}
                            </td>
                            <td className="px-3 py-2 font-sans text-xs text-[#D4D4D8]">
                              <RichText text={st.note} inverted />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Production Incident / Post-Mortem Card */}
                <div
                  id="deep-dive-incident"
                  className="rounded-md border border-[#B83232]/35 border-l-4 border-l-[#B83232] bg-[#FDECEC]/70 p-4 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider text-[#B83232]">
                      <ShieldAlert className="h-4 w-4 text-[#B83232]" />
                      Mainnet Post-Mortem: {activeLesson.deepDive.productionIncident.title}
                    </div>
                    <span className="rounded-sm border border-[#B83232]/30 bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#8E2323]">
                      <RichText text={activeLesson.deepDive.productionIncident.protocol} />
                    </span>
                  </div>
                  <p className="text-[#323238] leading-relaxed">
                    <strong className="text-[#B83232]">Root Cause: </strong>
                    <RichText text={activeLesson.deepDive.productionIncident.rootCause} />
                  </p>
                  <p className="text-[#11635E] leading-relaxed">
                    <strong className="text-[#17827C]">Production Fix: </strong>
                    <RichText text={activeLesson.deepDive.productionIncident.fix} />
                  </p>
                </div>

                {/* Deep Dive Hands-On Solidity Challenge (Carbon Obsidian) */}
                <div
                  id="deep-dive-lab"
                  className="rounded-md border border-[#2C2C32] bg-[#141416] overflow-hidden"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C2C32] bg-[#1B1B1F] px-4 py-3">
                    <div className="space-y-0.5">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#4FD1C5]">
                        Deep Dive Hands-On EVM Challenge
                      </div>
                      <div className="text-xs font-bold text-[#F4F4F6]">
                        {activeLesson.deepDive.handsOnChallenge.title}{" "}
                        <span className="font-mono font-normal text-[#9E9EA8]">
                          ({activeLesson.deepDive.handsOnChallenge.fileName})
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid="open-deep-lab-btn"
                        onClick={() =>
                          setMiniSandboxSnippet({
                            title: activeLesson.deepDive.handsOnChallenge.title,
                            fileName: activeLesson.deepDive.handsOnChallenge.fileName,
                            code: activeLesson.deepDive.handsOnChallenge.code,
                            badge: "Deep Dive Challenge Lab",
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#627EEA] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4A63C9]"
                      >
                        <Cpu className="h-3.5 w-3.5" />
                        Run Deep Challenge in Mini-Lab
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenInSandbox({
                            title: activeLesson.deepDive.handsOnChallenge.title,
                            fileName: activeLesson.deepDive.handsOnChallenge.fileName,
                            code: activeLesson.deepDive.handsOnChallenge.code,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#34343D] bg-[#232329] px-2.5 py-1.5 text-xs text-[#E4E4E7] hover:text-white"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Open in Full IDE
                      </button>
                    </div>
                  </div>
                  <p className="border-b border-[#2C2C32] bg-[#1B1B1F]/60 px-4 py-2 text-xs text-[#C4C4CC]">
                    <RichText text={activeLesson.deepDive.handsOnChallenge.goal} inverted />
                  </p>
                  <pre className="overflow-x-auto p-4 font-mono text-xs text-[#E4E4E7] workbench-scroll">
                    {activeLesson.deepDive.handsOnChallenge.code}
                  </pre>
                </div>
              </div>
            )}

            {/* Interactive Visualizer */}
            <div id="interactive-lab">
              {activeLesson.visualizer === "storage-packing" && (
                <StorageSlotVisualizer />
              )}
              {activeLesson.visualizer === "eip1559-gas" && <GasCalculator />}
              {activeLesson.visualizer === "abi-encoder" && (
                <AbiEncoderVisualizer />
              )}
              {activeLesson.visualizer === "reentrancy-sim" && (
                <ReentrancyVisualizer />
              )}
              {activeLesson.visualizer === "data-locations" && (
                <CalldataMemoryVisualizer />
              )}
              {activeLesson.visualizer === "erc4626-math" && (
                <VaultShareMathVisualizer />
              )}
              {activeLesson.visualizer === "proxy-collision" && (
                <ProxyCollisionVisualizer />
              )}
              {activeLesson.visualizer === "key-signature-lab" && (
                <KeySignatureVisualizer />
              )}
              {activeLesson.visualizer === "tx-lifecycle-l2" && (
                <TxLifecycleL2Visualizer />
              )}
            </div>

            {/* Inline Quick Check */}
            <div
              id="quick-check"
              className="rounded-lg border border-[#627EEA]/35 bg-[#EEF1FD]/40 p-4 space-y-3"
              data-testid="quick-check-card"
            >
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#3F56BA]">
                Check Your Understanding
              </div>
              <div className="text-sm font-semibold text-[#1A1A1D]">
                <RichText text={activeLesson.quickCheck.question} />
              </div>
              <div className="space-y-2">
                {activeLesson.quickCheck.options.map((opt, oIdx) => {
                  const isChosen = selectedQuickAnswer === oIdx;
                  const isRight =
                    oIdx === activeLesson.quickCheck.correctIndex;
                  const answered = selectedQuickAnswer !== undefined;
                  let cls =
                    "border-[#DCD8CC] bg-[#FFFFFF] text-[#323238] hover:border-[#627EEA]";
                  if (answered) {
                    if (isRight) {
                      cls =
                        "border-[#17827C] bg-[#E6F5F4] text-[#11635E]";
                    } else if (isChosen) {
                      cls = "border-[#B83232] bg-[#FDECEC] text-[#8E2323]";
                    }
                  }
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() =>
                        setQuickChecks((prev) => ({
                          ...prev,
                          [activeLesson.id]: oIdx,
                        }))
                      }
                      className={`w-full flex items-center justify-between rounded-md border px-3 py-2 text-left text-xs transition ${cls}`}
                    >
                      <span>
                        <RichText text={opt} />
                      </span>
                      {answered && isRight && (
                        <CheckCircle2 className="h-4 w-4 text-[#17827C] shrink-0" />
                      )}
                      {answered && isChosen && !isRight && (
                        <XCircle className="h-4 w-4 text-[#B83232] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
              {selectedQuickAnswer !== undefined && (
                <div
                  data-testid="quick-check-feedback"
                  className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-2.5 text-xs text-[#323238]"
                >
                  <strong className="text-[#3F56BA]">Explanation: </strong>
                  <RichText text={activeLesson.quickCheck.explanation} />
                </div>
              )}
            </div>

            {/* Sandbox Snippet */}
            {activeLesson.sandboxSnippet && (
              <div className="rounded-md border border-[#2C2C32] bg-[#141416] overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C2C32] bg-[#1B1B1F] px-4 py-2.5">
                  <span className="font-mono text-xs text-[#E4E4E7]">
                    {activeLesson.sandboxSnippet.fileName} —{" "}
                    {activeLesson.sandboxSnippet.title}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setMiniSandboxSnippet({
                          ...activeLesson.sandboxSnippet!,
                          badge: "Inline Lesson Lab",
                        })
                      }
                      data-testid="open-inline-lab-btn"
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#627EEA] px-3 py-1 text-xs font-semibold text-white hover:bg-[#4A63C9]"
                    >
                      <Cpu className="h-3.5 w-3.5" />
                      Run Inline Lab
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenInSandbox(activeLesson.sandboxSnippet!)
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[#34343D] bg-[#232329] px-2.5 py-1 text-xs text-[#E4E4E7] hover:text-white"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Full IDE
                    </button>
                  </div>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs text-[#E4E4E7] workbench-scroll">
                  {activeLesson.sandboxSnippet.code}
                </pre>
              </div>
            )}

            {/* Further Reading References */}
            {activeLesson.furtherReading && activeLesson.furtherReading.length > 0 && (
              <div className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-4 space-y-2">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#76767E]">
                  External Specs &amp; Further Reading
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeLesson.furtherReading.map((ref) => (
                    <a
                      key={ref.url + ref.label}
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={ref.note}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#3F56BA] transition hover:border-[#627EEA]"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      {ref.label}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E2D6] pt-4">
              <button
                type="button"
                onClick={() =>
                  markTheoryLessonComplete(mod.id, activeLesson.id)
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-[#1A1A1D] px-4 py-2 text-xs font-semibold text-[#FAF9F5] hover:bg-[#33333A]"
              >
                <CheckCircle2 className="h-4 w-4 text-[#4FD1C5]" />
                {profile.completedTheoryLessons.includes(
                  `${mod.id}:${activeLesson.id}`
                )
                  ? "Lesson Completed"
                  : "Mark Lesson Complete (+50 XP)"}
              </button>

              <button
                type="button"
                onClick={() => {
                  const idx = mod.lessons.findIndex(
                    (l) => l.id === activeLesson.id
                  );
                  if (idx >= 0 && idx < mod.lessons.length - 1) {
                    setActiveTab(mod.lessons[idx + 1].id);
                  } else {
                    setActiveTab("quiz");
                  }
                }}
                className="rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#1A1A1D] hover:bg-[#F2F0E8]"
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mastery Quiz View */}
      {activeTab === "quiz" && (
        <div className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-[#E6E2D6] pb-4">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
                Module {mod.number} Mastery Quiz
              </h2>
              <p className="text-xs text-[#48484F]">
                Score 60%+ to pass (+100 XP) or 100% for the Zero-Bug Quizzer badge.
              </p>
            </div>
            {quizSubmitted && (
              <div
                data-testid="quiz-result-banner"
                className={`rounded-sm border px-3 py-1.5 font-mono text-xs font-bold ${
                  quizScorePct >= 60
                    ? "border-[#17827C]/40 bg-[#E6F5F4] text-[#11635E]"
                    : "border-[#B83232]/40 bg-[#FDECEC] text-[#B83232]"
                }`}
              >
                Score: {quizScorePct}%
              </div>
            )}
          </div>

          <div className="space-y-5">
            {mod.quiz.map((q, qIdx) => {
              const selected = answers[q.id];
              return (
                <div
                  key={q.id}
                  className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-4 space-y-3"
                >
                  <div className="text-sm font-semibold text-[#1A1A1D]">
                    {qIdx + 1}. <RichText text={q.question} />
                  </div>
                  <div className="space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const isChosen = selected === optIdx;
                      const isCorrect = optIdx === q.correctIndex;
                      let cls =
                        "border-[#DCD8CC] bg-[#FFFFFF] text-[#323238] hover:border-[#627EEA]";
                      if (quizSubmitted) {
                        if (isCorrect) {
                          cls =
                            "border-[#17827C] bg-[#E6F5F4] text-[#11635E]";
                        } else if (isChosen && !isCorrect) {
                          cls =
                            "border-[#B83232] bg-[#FDECEC] text-[#8E2323]";
                        }
                      } else if (isChosen) {
                        cls = "border-[#627EEA] bg-[#EEF1FD] text-[#3F56BA]";
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                          }
                          className={`w-full flex items-center justify-between rounded-md border px-3 py-2 text-left text-xs transition ${cls}`}
                        >
                          <span>
                            <RichText text={opt} />
                          </span>
                          {quizSubmitted && isCorrect && (
                            <CheckCircle2 className="h-4 w-4 text-[#17827C] shrink-0" />
                          )}
                          {quizSubmitted && isChosen && !isCorrect && (
                            <XCircle className="h-4 w-4 text-[#B83232] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-2.5 text-xs text-[#48484F]">
                      <strong className="text-[#3F56BA]">Explanation:</strong>{" "}
                      <RichText text={q.explanation} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex gap-3">
            {!quizSubmitted ? (
              <button
                type="button"
                onClick={handleSubmitQuiz}
                disabled={Object.keys(answers).length < mod.quiz.length}
                data-testid="submit-quiz-btn"
                className="rounded-md bg-[#1A1A1D] px-5 py-2.5 text-xs font-semibold text-[#FAF9F5] hover:bg-[#33333A] disabled:opacity-40"
              >
                Submit Quiz
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setQuizSubmitted(false);
                }}
                className="rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#1A1A1D] hover:bg-[#F2F0E8]"
              >
                Retake Quiz
              </button>
            )}
          </div>
        </div>
      )}
      {/* Slide-Over Inline Mini-Sandbox Drawer (Carbon Obsidian) */}
      {miniSandboxSnippet && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#1A1A1D]/60 backdrop-blur-xs"
          data-testid="inline-mini-sandbox"
          onClick={() => setMiniSandboxSnippet(null)}
        >
          <div
            className="w-full max-w-4xl h-full bg-[#141416] border-l border-[#2C2C32] p-4 flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#2C2C32] pb-3">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#4FD1C5]">
                  {miniSandboxSnippet.badge ?? "Inline Lesson Lab"}
                </div>
                <div className="text-sm font-bold text-[#F4F4F6]">
                  {miniSandboxSnippet.title} ({miniSandboxSnippet.fileName})
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMiniSandboxSnippet(null)}
                className="inline-flex items-center gap-1 rounded-md border border-[#34343D] bg-[#1B1B1F] px-3 py-1.5 text-xs text-[#E4E4E7] hover:bg-[#232329]"
              >
                <X className="h-4 w-4" /> Close Lab
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <SandboxWorkspace
                initialFiles={{
                  [miniSandboxSnippet.fileName]: miniSandboxSnippet.code,
                }}
                initialActiveFile={miniSandboxSnippet.fileName}
                showTemplates={false}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

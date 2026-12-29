"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  FlaskConical,
  GitMerge,
  Lightbulb,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { SANDBOX_HANDOFF_KEY } from "@/app/sandbox/page";
import { SolidityEditor } from "@/components/sandbox/SolidityEditor";
import { RichText } from "@/components/ui/RichText";
import { usePlatform } from "@/context/PlatformContext";
import type {
  AnnotationCategory,
  CodeAnnotation,
  ProtocolDeconstruction,
} from "@/data/deconstruct/protocols";

const CATEGORY_STYLES: Record<
  AnnotationCategory,
  { label: string; badge: string }
> = {
  architecture: {
    label: "Architecture",
    badge: "bg-[#EEF1FD] text-[#3F56BA] border-[#627EEA]/35",
  },
  math: {
    label: "Math & Invariants",
    badge: "bg-[#E6F5F4] text-[#11635E] border-[#17827C]/35",
  },
  security: {
    label: "Security",
    badge: "bg-[#FDECEC] text-[#B83232] border-[#B83232]/30",
  },
  gas: {
    label: "Gas Optimization",
    badge: "bg-[#FDF5E6] text-[#A86D10] border-[#A86D10]/30",
  },
};

export function DeconstructViewer({
  protocol,
}: {
  protocol: ProtocolDeconstruction;
}) {
  const router = useRouter();
  const { profile, recordSession, markDeconstructionComplete } = usePlatform();

  const [categoryFilter, setCategoryFilter] = useState<
    AnnotationCategory | "all"
  >("all");
  const [selectedAnn, setSelectedAnn] = useState<CodeAnnotation | null>(
    protocol.annotations[0] ?? null
  );
  const [inspectedIds, setInspectedIds] = useState<string[]>(() =>
    protocol.annotations[0] ? [protocol.annotations[0].id] : []
  );
  const [auditChoice, setAuditChoice] = useState<number | null>(null);

  const selectAnnotation = (ann: CodeAnnotation) => {
    setSelectedAnn(ann);
    setInspectedIds((prev) => (prev.includes(ann.id) ? prev : [...prev, ann.id]));
  };

  const isCompleted = profile.completedDeconstructions.includes(protocol.id);

  useEffect(() => {
    recordSession({
      route: `/learn/deconstruct/${protocol.id}`,
      stream: "deconstruct",
      title: `Deconstruct: ${protocol.name}`,
      lessonId: protocol.id,
      activeFile: protocol.fileName,
    });
  }, [protocol, recordSession]);

  const filteredAnnotations = useMemo(() => {
    if (categoryFilter === "all") return protocol.annotations;
    return protocol.annotations.filter((a) => a.category === categoryFilter);
  }, [protocol.annotations, categoryFilter]);

  const handleForkToSandbox = () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        SANDBOX_HANDOFF_KEY,
        JSON.stringify(protocol.sandboxFork)
      );
    }
    router.push("/sandbox");
  };

  const handleLineClick = (lineNumber: number) => {
    const match = protocol.annotations.find(
      (a) => lineNumber >= a.startLine && lineNumber <= a.endLine
    );
    if (match) {
      selectAnnotation(match);
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-4 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/learn/deconstruct"
            className="inline-flex items-center gap-1 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#48484F] hover:border-[#C2BCB0] hover:text-[#1A1A1D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Protocols
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-editorial text-xl font-medium text-[#1A1A1D]">{protocol.name}</h1>
              <span className="rounded-md border border-[#A86D10]/30 bg-[#FDF5E6] px-2 py-0.5 font-mono text-[11px] font-medium text-[#A86D10]">
                {protocol.protocol}
              </span>
            </div>
            <p className="text-xs text-[#48484F]">{protocol.summary}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleForkToSandbox}
            data-testid="fork-to-sandbox-btn"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#17827C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#11635E]"
          >
            <Cpu className="h-3.5 w-3.5" />
            Fork to Sandbox
          </button>
          <button
            type="button"
            onClick={() => markDeconstructionComplete(protocol.id)}
            data-testid="complete-deconstruct-btn"
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              isCompleted
                ? "border border-[#17827C]/35 bg-[#E6F5F4] text-[#11635E]"
                : "bg-[#627EEA] text-white hover:bg-[#516DD8]"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {isCompleted ? "Deconstruction Completed" : "Mark Complete (+150 XP)"}
          </button>
        </div>
      </div>

      {/* Call-Flow Diagram */}
      <div className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4">
        <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#48484F] mb-3">
          <GitMerge className="h-3.5 w-3.5 text-[#3F56BA]" />
          Protocol Call-Flow Architecture
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {protocol.flowSteps.map((step, i) => (
            <div
              key={i}
              className="relative rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3"
            >
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#3F56BA]">
                Step {i + 1} · {step.actor}
              </div>
              <div className="mt-1 font-mono text-xs font-bold text-[#1A1A1D]">
                {step.action}
              </div>
              <div className="mt-1 text-xs text-[#48484F]">{step.detail}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Split Code X-Ray */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: Monaco Read-Only Source with Highlight Decorations (Carbon Obsidian) */}
        <div className="xl:col-span-7 flex flex-col rounded-lg border border-[#2C2C32] bg-[#141416] overflow-hidden h-[640px]">
          <div className="flex items-center justify-between border-b border-[#2C2C32] bg-[#1B1B1F] px-3 py-2 text-xs">
            <span className="font-mono font-medium text-[#8EA4FF]">
              {protocol.fileName} (Read-Only X-Ray · Click highlighted lines)
            </span>
            {selectedAnn && (
              <span className="font-mono text-[11px] text-[#9E9EA8]">
                Lines {selectedAnn.startLine}–{selectedAnn.endLine}
              </span>
            )}
          </div>
          <div className="flex-1 min-h-0">
            <SolidityEditor
              fileName={protocol.fileName}
              value={protocol.sourceCode}
              readOnly
              onLineClick={handleLineClick}
              highlightRange={
                selectedAnn
                  ? {
                      startLine: selectedAnn.startLine,
                      endLine: selectedAnn.endLine,
                    }
                  : null
              }
            />
          </div>
        </div>

        {/* Right: Annotations & Sandbox Experiments (Archival Paper) */}
        <div className="xl:col-span-5 flex flex-col gap-4 rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 max-h-[640px] overflow-y-auto">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" data-testid="xray-filters">
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                categoryFilter === "all"
                  ? "border-[#1A1A1D] bg-[#1A1A1D] text-white"
                  : "border-[#DCD8CC] bg-[#FAF9F5] text-[#48484F] hover:text-[#1A1A1D]"
              }`}
            >
              All ({protocol.annotations.length})
            </button>
            {(Object.keys(CATEGORY_STYLES) as AnnotationCategory[]).map((cat) => {
              const count = protocol.annotations.filter(
                (a) => a.category === cat
              ).length;
              if (count === 0) return null;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                    categoryFilter === cat
                      ? CATEGORY_STYLES[cat].badge
                      : "border-[#DCD8CC] bg-[#FAF9F5] text-[#48484F] hover:text-[#1A1A1D]"
                  }`}
                >
                  {CATEGORY_STYLES[cat].label} ({count})
                </button>
              );
            })}
            </div>
            <span className="shrink-0 font-mono text-[11px] text-[#76767E]">
              {inspectedIds.length}/{protocol.annotations.length} Explored
            </span>
          </div>

          {/* Annotation Cards */}
          <div className="space-y-2.5">
            {filteredAnnotations.map((ann) => {
              const active = selectedAnn?.id === ann.id;
              return (
                <button
                  key={ann.id}
                  type="button"
                  onClick={() => selectAnnotation(ann)}
                  data-testid={`xray-card-${ann.id}`}
                  className={`w-full rounded-lg border p-3.5 text-left transition ${
                    active
                      ? "border-[#627EEA] bg-[#EEF1FD]/60"
                      : "border-[#DCD8CC] bg-[#FAF9F5] hover:border-[#C2BCB0]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${CATEGORY_STYLES[ann.category].badge}`}
                    >
                      {CATEGORY_STYLES[ann.category].label}
                    </span>
                    <span className="font-mono text-[11px] text-[#76767E]">
                      L{ann.startLine}–{ann.endLine}
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-[#1A1A1D]">
                    {ann.title}
                  </div>
                  <p className="mt-1.5 text-xs text-[#48484F] leading-relaxed">
                    <RichText text={ann.plainEnglish} />
                  </p>
                  {active && (
                    <div className="mt-3 space-y-2 border-t border-[#DCD8CC] pt-2.5">
                      <div className="rounded-md border border-[#17827C]/30 bg-[#E6F5F4] p-2 text-[11px] text-[#11635E]">
                        <strong className="text-[#11635E]">
                          Worked Example:{" "}
                        </strong>
                        <RichText text={ann.workedExample} />
                      </div>
                      <div className="rounded-md border border-[#B83232]/25 bg-[#FDECEC] p-2 text-[11px] text-[#7F1D1D]">
                        <strong className="text-[#B83232]">
                          What Breaks Without It:{" "}
                        </strong>
                        <RichText text={ann.whatBreaksIfRemoved} />
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Key Takeaways & Sandbox Experiments */}
          <div className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#A86D10]">
              <Lightbulb className="h-3.5 w-3.5" />
              Core Design Takeaways
            </div>
            <ul className="list-disc pl-4 space-y-1 text-xs text-[#48484F]">
              {protocol.keyTakeaways.map((t, i) => (
                <li key={i}>
                  <RichText text={t} />
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-[#17827C]/30 bg-[#E6F5F4]/60 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#11635E]">
                <FlaskConical className="h-3.5 w-3.5" />
                Guided Sandbox Experiments
              </span>
              <button
                type="button"
                onClick={handleForkToSandbox}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#11635E] hover:underline"
              >
                Launch <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <div className="space-y-1.5 text-xs text-[#1A1A1D]">
              {protocol.experiments.map((ex, i) => (
                <div key={i} className="leading-relaxed">
                  <RichText text={ex} />
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Protocol Audit Challenge */}
          <div
            data-testid="deconstruct-audit-challenge"
            className="rounded-lg border border-[#627EEA]/35 bg-[#EEF1FD]/60 p-3.5 space-y-2.5"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#3F56BA]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Protocol Invariant Audit Challenge
            </div>
            <div className="text-xs font-semibold text-[#1A1A1D] leading-relaxed">
              <RichText text={protocol.auditChallenge.question} />
            </div>
            <div className="space-y-1.5">
              {protocol.auditChallenge.options.map((opt, idx) => {
                const answered = auditChoice !== null;
                const isRight = idx === protocol.auditChallenge.correctIndex;
                const isPicked = auditChoice === idx;
                let cls =
                  "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F] hover:border-[#C2BCB0]";
                if (answered) {
                  if (isRight) {
                    cls = "border-[#17827C] bg-[#E6F5F4] text-[#11635E]";
                  } else if (isPicked) {
                    cls = "border-[#B83232] bg-[#FDECEC] text-[#7F1D1D]";
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAuditChoice(idx)}
                    className={`w-full flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-xs transition ${cls}`}
                  >
                    <span>
                      <RichText text={opt} />
                    </span>
                    {answered && isRight && (
                      <CheckCircle2 className="h-4 w-4 text-[#17827C] shrink-0" />
                    )}
                    {answered && isPicked && !isRight && (
                      <XCircle className="h-4 w-4 text-[#B83232] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
            {auditChoice !== null && (
              <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-2.5 text-[11px] text-[#48484F] leading-relaxed">
                <strong className="text-[#3F56BA]">Audit Verdict: </strong>
                <RichText text={protocol.auditChallenge.explanation} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

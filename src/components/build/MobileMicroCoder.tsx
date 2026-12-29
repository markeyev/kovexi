"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  FlaskConical,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { RichText } from "@/components/ui/RichText";
import {
  applyMicroDrillSelections,
  type LevelMicroDrill,
} from "@/data/build/micro-drills";

interface MobileMicroCoderProps {
  starterCode: string;
  activeFile: string;
  drill: LevelMicroDrill;
  isGrading: boolean;
  onApplyCode: (assembledCode: string) => void;
  onRunGrader: () => void;
}

export function MobileMicroCoder({
  starterCode,
  activeFile,
  drill,
  isGrading,
  onApplyCode,
  onRunGrader,
}: MobileMicroCoderProps) {
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [previewOpen, setPreviewOpen] = useState(false);

  const assembledCode = useMemo(
    () => applyMicroDrillSelections(starterCode, drill, selections),
    [starterCode, drill, selections]
  );

  const filledCount = drill.slots.filter((s) => Boolean(selections[s.id])).length;

  const handleSelect = (slotId: string, optionId: string) => {
    const next = { ...selections, [slotId]: optionId };
    setSelections(next);
    onApplyCode(applyMicroDrillSelections(starterCode, drill, next));
  };

  const handleReset = () => {
    setSelections({});
    onApplyCode(starterCode);
  };

  return (
    <div
      data-testid="mobile-micro-coder"
      className="space-y-4 rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#3F56BA]">
            <Sparkles className="h-3.5 w-3.5" />
            Mobile Micro-Code Mode
          </div>
          <p className="mt-0.5 text-xs text-[#48484F] leading-relaxed">
            {drill.intro}
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 rounded-md border border-[#DCD8CC] bg-[#FAF9F5] px-2.5 py-1.5 text-[11px] font-medium text-[#48484F] hover:bg-[#F2F0E8] hover:text-[#1A1A1D]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset Blocks
        </button>
      </div>

      {/* Progress Pill */}
      <div className="flex items-center gap-3 text-xs">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F2F0E8]">
          <div
            className="h-full rounded-full bg-[#17827C] transition-all"
            style={{ width: `${(filledCount / drill.slots.length) * 100}%` }}
          />
        </div>
        <span className="font-mono text-[11px] text-[#48484F] shrink-0">
          {filledCount}/{drill.slots.length} Blocks Assembled
        </span>
      </div>

      {/* Tap-to-Assemble Slots */}
      <div className="space-y-4">
        {drill.slots.map((slot) => {
          const chosenId = selections[slot.id];
          const chosenOpt = slot.options.find((o) => o.id === chosenId);
          const isRight = chosenId === slot.correctOptionId;

          return (
            <div
              key={slot.id}
              className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#1A1A1D]">
                  <span className="mr-1.5 rounded bg-[#EEF1FD] border border-[#627EEA]/30 px-1.5 py-0.5 font-mono text-[10px] text-[#3F56BA]">
                    {slot.stepNumber}
                  </span>
                  {slot.title}
                </div>
                {chosenId &&
                  (isRight ? (
                    <CheckCircle2 className="h-4 w-4 text-[#17827C] shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-[#B83232] shrink-0" />
                  ))}
              </div>
              <p className="text-xs text-[#48484F] leading-relaxed">
                <RichText text={slot.prompt} />
              </p>

              <div className="space-y-2">
                {slot.options.map((opt) => {
                  const selected = chosenId === opt.id;
                  const optRight = opt.id === slot.correctOptionId;
                  let borderCls =
                    "border-[#DCD8CC] bg-[#FFFFFF] hover:border-[#C2BCB0]";
                  if (selected) {
                    borderCls = optRight
                      ? "border-[#17827C] bg-[#E6F5F4]"
                      : "border-[#B83232] bg-[#FDECEC]";
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`micro-option-${slot.id}-${opt.id}`}
                      onClick={() => handleSelect(slot.id, opt.id)}
                      className={`w-full rounded-lg border p-3 text-left transition ${borderCls}`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#1A1A1D]">
                          {opt.label}
                        </span>
                        {selected && (
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              optRight
                                ? "bg-[#17827C]/15 text-[#11635E]"
                                : "bg-[#B83232]/15 text-[#B83232]"
                            }`}
                          >
                            {optRight ? "Solid" : "Buggy"}
                          </span>
                        )}
                      </div>
                      <pre className="workbench-scroll overflow-x-auto rounded-md border border-[#2C2C32] bg-[#141416] p-2 font-mono text-[11px] leading-relaxed text-[#E4E4E7]">
                        {opt.code}
                      </pre>
                    </button>
                  );
                })}
              </div>

              {chosenOpt && (
                <div
                  className={`rounded-md border px-3 py-2 text-[11px] leading-relaxed ${
                    isRight
                      ? "border-[#17827C]/30 bg-[#E6F5F4] text-[#11635E]"
                      : "border-[#A86D10]/30 bg-[#FDF5E6] text-[#5E3B06]"
                  }`}
                >
                  <RichText text={chosenOpt.feedback} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Collapsible Preview */}
      <div className="rounded-lg border border-[#2C2C32] bg-[#141416] overflow-hidden">
        <button
          type="button"
          onClick={() => setPreviewOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-[#E4E4E7] hover:bg-[#1B1B1F]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Code2 className="h-3.5 w-3.5 text-[#8EA4FF]" />
            Preview Assembled {activeFile}
          </span>
          {previewOpen ? (
            <ChevronDown className="h-4 w-4 text-[#9E9EA8]" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[#9E9EA8]" />
          )}
        </button>
        {previewOpen && (
          <pre className="workbench-scroll max-h-72 overflow-auto border-t border-[#2C2C32] p-3 font-mono text-[11px] text-[#E4E4E7]">
            {assembledCode}
          </pre>
        )}
      </div>

      <button
        type="button"
        data-testid="micro-run-grader-btn"
        onClick={onRunGrader}
        disabled={isGrading}
        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-md bg-[#17827C] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#11635E] disabled:opacity-60"
      >
        {isGrading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <FlaskConical className="h-4 w-4" />
        )}
        Compile &amp; Run EVM Grader
      </button>
    </div>
  );
}

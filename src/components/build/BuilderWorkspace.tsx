"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Group, Panel, Separator } from "react-resizable-panels";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Eye,
  FlaskConical,
  HelpCircle,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { MobileMicroCoder } from "@/components/build/MobileMicroCoder";
import { ShareAchievementBar } from "@/components/build/ShareAchievementBar";
import { SandboxWorkspace } from "@/components/sandbox/SandboxWorkspace";
import { SolidityEditor } from "@/components/sandbox/SolidityEditor";
import { RichText } from "@/components/ui/RichText";
import { usePlatform } from "@/context/PlatformContext";
import { BUILD_LEVELS, type BuildLevel } from "@/data/build/levels";
import { getMicroDrillForLevel } from "@/data/build/micro-drills";
import { gradeBuildLevel, type GradeSuiteResult } from "@/lib/build/grader";

export function BuilderWorkspace({ level }: { level: BuildLevel }) {
  const {
    profile,
    loadSubmission,
    saveSubmission,
    recordSession,
    markBuildLevelComplete,
    recordBuildStepPassed,
  } = usePlatform();

  const [files, setFiles] = useState<Record<string, string>>(level.starterFiles);
  const [activeFile, setActiveFile] = useState<string>(level.activeFile);
  const [stepIndex, setStepIndex] = useState(0);
  const [hintTier, setHintTier] = useState<0 | 1 | 2>(0);
  const [usedSolution, setUsedSolution] = useState(false);
  const [showSolutionDiff, setShowSolutionDiff] = useState(false);
  const [isGrading, setIsGrading] = useState(false);
  const [gradeResult, setGradeResult] = useState<GradeSuiteResult | null>(null);
  const [loadedDraft, setLoadedDraft] = useState(false);
  const [editorResetKey, setEditorResetKey] = useState(0);
  const [isDesktopXl, setIsDesktopXl] = useState(false);
  const [mobileView, setMobileView] = useState<"guide" | "micro" | "ide">("guide");
  const microDrill = useMemo(() => getMicroDrillForLevel(level.id), [level.id]);

  const isCompleted = profile.completedBuildLevels.includes(level.id);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1280px)");
    const sync = () => setIsDesktopXl(mq.matches);
    Promise.resolve().then(sync);
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Restore saved code submission for this level
  useEffect(() => {
    let mounted = true;
    loadSubmission(level.id).then((saved) => {
      if (!mounted) return;
      if (saved && Object.keys(saved.files).length > 0) {
        setFiles(saved.files);
        setActiveFile(saved.activeFile || level.activeFile);
        setStepIndex(
          Math.min(saved.stepIndex ?? 0, Math.max(0, level.steps.length - 1))
        );
      } else {
        setFiles(level.starterFiles);
        setActiveFile(level.activeFile);
        setStepIndex(0);
      }
      setLoadedDraft(true);
    });
    return () => {
      mounted = false;
    };
  }, [level, loadSubmission]);

  useEffect(() => {
    recordSession({
      route: `/learn/build/${level.id}`,
      stream: "build",
      title: `Build Level ${level.number}: ${level.title}`,
      lessonId: level.id,
      stepIndex,
      activeFile,
    });
  }, [level, stepIndex, activeFile, recordSession]);

  const handleFilesChange = useCallback(
    (nextFiles: Record<string, string>, nextActive: string) => {
      setFiles(nextFiles);
      setActiveFile(nextActive);
      saveSubmission(
        {
          lessonId: level.id,
          files: nextFiles,
          activeFile: nextActive,
          stepIndex,
          passedTests:
            gradeResult?.assertions.filter((a) => a.passed).map((a) => a.id) ??
            [],
          updatedAt: Date.now(),
        },
        false
      );
    },
    [level.id, stepIndex, gradeResult, saveSubmission]
  );

  const stepCompletion = useMemo(() => {
    if (!gradeResult || gradeResult.assertions.length === 0) {
      return level.steps.map(() => false);
    }
    const perStep = Math.max(
      1,
      Math.ceil(gradeResult.assertions.length / level.steps.length)
    );
    return level.steps.map((_, idx) => {
      const slice = gradeResult.assertions.slice(idx * perStep, (idx + 1) * perStep);
      return slice.length > 0 ? slice.every((a) => a.passed) : gradeResult.allPassed;
    });
  }, [gradeResult, level.steps]);

  const handleRunTests = useCallback(async () => {
    setIsGrading(true);
    try {
      const res = await gradeBuildLevel(level.id, files);
      setGradeResult(res);
      if (!isDesktopXl) {
        setMobileView("guide");
      }
      const passedIds = res.assertions
        .filter((a) => a.passed)
        .map((a) => a.id);

      saveSubmission(
        {
          lessonId: level.id,
          files,
          activeFile,
          stepIndex,
          passedTests: passedIds,
          updatedAt: Date.now(),
        },
        true
      );

      if (res.assertions.length > 0) {
        const perStep = Math.max(
          1,
          Math.ceil(res.assertions.length / level.steps.length)
        );
        level.steps.forEach((_, idx) => {
          const slice = res.assertions.slice(idx * perStep, (idx + 1) * perStep);
          const passed =
            slice.length > 0 ? slice.every((a) => a.passed) : res.allPassed;
          if (passed) {
            recordBuildStepPassed(level.id, idx);
          }
        });
      }

      if (res.allPassed) {
        markBuildLevelComplete(level.id, files, usedSolution);
      }
    } finally {
      setIsGrading(false);
    }
  }, [
    level.id,
    level.steps,
    files,
    activeFile,
    stepIndex,
    usedSolution,
    isDesktopXl,
    saveSubmission,
    recordBuildStepPassed,
    markBuildLevelComplete,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (!isGrading) {
          void handleRunTests();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleRunTests, isGrading]);

  const handleApplySolution = () => {
    setUsedSolution(true);
    setFiles(level.solutionFiles);
    setActiveFile(level.activeFile);
    setEditorResetKey((k) => k + 1);
    saveSubmission(
      {
        lessonId: level.id,
        files: level.solutionFiles,
        activeFile: level.activeFile,
        stepIndex,
        passedTests: [],
        updatedAt: Date.now(),
      },
      true
    );
    setShowSolutionDiff(false);
  };

  const handleResetStarter = () => {
    setUsedSolution(false);
    setHintTier(0);
    setFiles(level.starterFiles);
    setActiveFile(level.activeFile);
    setGradeResult(null);
    setEditorResetKey((k) => k + 1);
    saveSubmission(
      {
        lessonId: level.id,
        files: level.starterFiles,
        activeFile: level.activeFile,
        stepIndex: 0,
        passedTests: [],
        updatedAt: Date.now(),
      },
      true
    );
  };

  const nextLevel = BUILD_LEVELS.find((l) => l.number === level.number + 1);
  const currentStep = level.steps[stepIndex] ?? level.steps[0];

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-4 space-y-3">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
          <Link
            href="/learn/build"
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#48484F] hover:border-[#C2BCB0] hover:text-[#1A1A1D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Levels
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-editorial text-lg font-medium text-[#1A1A1D]">
                Level {level.number}: {level.title}
              </h1>
              {isCompleted && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#17827C]/30 bg-[#E6F5F4] px-2 py-0.5 text-[11px] font-semibold text-[#11635E]">
                  <CheckCircle2 className="h-3 w-3" /> Completed
                </span>
              )}
              {usedSolution && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#A86D10]/30 bg-[#FDF5E6] px-2 py-0.5 text-[11px] font-semibold text-[#A86D10]">
                  Assisted (50% XP)
                </span>
              )}
            </div>
            <p className="text-xs text-[#48484F]">{level.summary}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSolutionDiff((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#1A1A1D] hover:bg-[#F2F0E8]"
          >
            <Eye className="h-3.5 w-3.5 text-[#3F56BA]" />
            {showSolutionDiff ? "Hide Solution Diff" : "View Solution Diff"}
          </button>
          <button
            type="button"
            onClick={handleResetStarter}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#48484F] hover:border-[#A86D10]/50 hover:text-[#A86D10]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleRunTests}
            disabled={isGrading}
            data-testid="run-grader-btn"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#17827C] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#11635E] disabled:opacity-50"
          >
            {isGrading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FlaskConical className="h-3.5 w-3.5" />
            )}
            {isGrading ? "Testing on EVM..." : "Run Automated Tests (⌘↵)"}
          </button>
        </div>
      </div>

      {showSolutionDiff && (
        <div className="rounded-lg border border-[#627EEA]/35 bg-[#FFFFFF] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#3F56BA]">
              Your Code (Left) vs Reference Solution (Right) — {activeFile}
            </span>
            <button
              type="button"
              onClick={handleApplySolution}
              data-testid="apply-solution-btn"
              className="rounded-md bg-[#627EEA] px-3 py-1 text-xs font-semibold text-white hover:bg-[#516DD8]"
            >
              Load Reference Solution into Editor
            </button>
          </div>
          <div className="h-72 border border-[#2C2C32] rounded-md overflow-hidden bg-[#141416]">
            <SolidityEditor
              fileName={activeFile}
              diffOriginal={files[activeFile] ?? ""}
              value={level.solutionFiles[activeFile] ?? ""}
            />
          </div>
        </div>
      )}

      {/* Resizable Split Workspace (Single Sandbox Instance) */}
      {(() => {
        const instructionsPane = (
          <div className="flex h-full flex-col gap-4 overflow-y-auto rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4">
            {/* Step Tabs with Live Per-Step Assertion Checkmarks */}
            <div className="flex flex-wrap gap-1.5">
              {level.steps.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setStepIndex(idx);
                    setHintTier(0);
                  }}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    stepIndex === idx
                      ? "border-[#17827C] bg-[#E6F5F4] text-[#11635E]"
                      : stepCompletion[idx]
                      ? "border-[#17827C]/35 bg-[#E6F5F4]/60 text-[#11635E]"
                      : "border-[#DCD8CC] bg-[#FAF9F5] text-[#48484F] hover:text-[#1A1A1D]"
                  }`}
                >
                  {stepCompletion[idx] && (
                    <CheckCircle2 className="h-3 w-3 text-[#17827C] shrink-0" />
                  )}
                  Step {idx + 1}: {s.title.replace(/`/g, "")}
                </button>
              ))}
            </div>

            <div className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-editorial text-base font-medium text-[#1A1A1D]">
                  Step {stepIndex + 1}: {currentStep.title.replace(/`/g, "")}
                </h2>
                {stepCompletion[stepIndex] && (
                  <span className="font-mono text-[11px] font-semibold text-[#11635E]">
                    Step Verified (+75 XP)
                  </span>
                )}
              </div>

              <div className="rounded-md border border-[#627EEA]/30 bg-[#EEF1FD] p-2.5 space-y-1">
                <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#3F56BA]">
                  <BookOpen className="h-3 w-3" /> Why This Matters
                </div>
                <p className="text-xs text-[#1A1A1D] leading-relaxed">
                  <RichText text={currentStep.concept} />
                </p>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#11635E]">
                  Your Task
                </div>
                <p className="text-xs text-[#1A1A1D] leading-relaxed">
                  <RichText text={currentStep.instruction} />
                </p>
              </div>

              <div className="flex items-start gap-2 rounded-md border border-[#B83232]/25 bg-[#FDECEC] p-2.5 text-[11px] text-[#7F1D1D]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B83232]" />
                <span>
                  <strong className="text-[#B83232]">Common Pitfall: </strong>
                  <RichText text={currentStep.commonMistake} />
                </span>
              </div>

              {/* 3-Tier Hint Ladder */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setHintTier((t) => (t === 0 ? 1 : t === 1 ? 2 : 0))}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#A86D10] hover:underline"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  {hintTier === 0
                    ? "Hint Tier 1: Concept Nudge"
                    : hintTier === 1
                    ? "Hint Tier 2: Reveal Code Pattern"
                    : "Hide Hints"}
                </button>
              </div>
              {hintTier >= 1 && (
                <div className="rounded-md border border-[#A86D10]/30 bg-[#FDF5E6] p-2.5 text-xs text-[#5E3B06]">
                  <strong className="text-[#A86D10]">Nudge: </strong>
                  <RichText text={currentStep.hint} />
                </div>
              )}
              {hintTier >= 2 && currentStep.codeExample && (
                <pre className="workbench-scroll overflow-x-auto rounded-md border border-[#2C2C32] bg-[#141416] p-2.5 font-mono text-[11px] text-[#4FD1C5]">
                  {currentStep.codeExample}
                </pre>
              )}
            </div>

            {/* Automated Grader Results */}
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#48484F]">
                  Automated EVM Test Suite
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#A86D10]">
                  <Sparkles className="h-3.5 w-3.5" /> +{level.xpReward} XP
                </span>
              </div>

              {!gradeResult ? (
                <div className="rounded-md border border-dashed border-[#C2BCB0] bg-[#FAF9F5] p-4 text-xs text-[#48484F]">
                  Press <kbd className="rounded border border-[#DCD8CC] bg-[#FFFFFF] px-1 font-mono text-[#1A1A1D]">⌘↵</kbd>{" "}
                  or click{" "}
                  <strong className="text-[#11635E]">Run Automated Tests</strong>{" "}
                  above to compile your contract and run real multi-account EVM
                  assertions.
                </div>
              ) : (
                <div className="space-y-2" data-testid="grader-results">
                  {gradeResult.compileError && (
                    <pre className="workbench-scroll rounded-md border border-[#EB5757]/40 bg-[#141416] p-2.5 font-mono text-[11px] text-[#FCA5A5] whitespace-pre-wrap">
                      {gradeResult.compileError}
                    </pre>
                  )}

                  {gradeResult.assertions.map((a) => (
                    <div
                      key={a.id}
                      className={`flex items-start gap-2 rounded-md border p-2.5 text-xs ${
                        a.passed
                          ? "border-[#17827C]/30 bg-[#E6F5F4] text-[#11635E]"
                          : "border-[#B83232]/30 bg-[#FDECEC] text-[#7F1D1D]"
                      }`}
                    >
                      {a.passed ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#17827C]" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B83232]" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="font-medium">{a.name}</div>
                        {!a.passed && a.message && (
                          <div className="mt-0.5 font-mono text-[11px] opacity-85 break-all">
                            {a.message}
                          </div>
                        )}
                      </div>
                      {a.gasUsed !== undefined && a.gasUsed > 0n && (
                        <span className="font-mono text-[10px] text-[#76767E] shrink-0">
                          {a.gasUsed.toString()} gas
                        </span>
                      )}
                    </div>
                  ))}

                  {gradeResult.allPassed && (
                    <div
                      data-testid="level-passed-banner"
                      className="rounded-lg border border-[#17827C]/40 bg-[#E6F5F4] p-3 space-y-2"
                    >
                      <div className="text-xs font-bold text-[#11635E]">
                        All EVM assertions passed! Level {level.number} complete.
                      </div>
                      <Link
                        href={
                          nextLevel
                            ? `/learn/build/${nextLevel.id}`
                            : "/learn/build/deployment-playbook"
                        }
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#17827C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#11635E]"
                      >
                        {nextLevel
                          ? `Next: Level ${nextLevel.number} (${nextLevel.title})`
                          : "Next: Level 7 Testnet & Mainnet Playbook"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <ShareAchievementBar
                        levelNumber={level.number}
                        levelTitle={level.title}
                        levelId={level.id}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );

        const sandboxPane = loadedDraft ? (
          <div className="h-full min-h-[620px]">
            <SandboxWorkspace
              key={`${level.id}:${editorResetKey}`}
              initialFiles={files}
              initialActiveFile={activeFile}
              showTemplates={false}
              onFilesChange={handleFilesChange}
            />
          </div>
        ) : (
          <div className="flex h-full min-h-[620px] items-center justify-center rounded-lg border border-[#2C2C32] bg-[#141416] text-xs text-[#9E9EA8]">
            Restoring your saved draft...
          </div>
        );

        return isDesktopXl ? (
          <Group
            orientation="horizontal"
            className="h-[calc(100vh-170px)] min-h-[620px]"
          >
            <Panel defaultSize="36%" minSize="25%">
              {instructionsPane}
            </Panel>
            <Separator className="mx-1.5 w-1.5 rounded-full bg-[#DCD8CC] hover:bg-[#627EEA] transition-colors cursor-col-resize" />
            <Panel defaultSize="64%" minSize="42%">
              {sandboxPane}
            </Panel>
          </Group>
        ) : (
          <div className="space-y-3">
            {/* Tabbed Mobile/Tablet Builder Switcher (< 1280px) */}
            <div className="sticky top-[56px] md:top-[96px] z-20 isolate flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-1.5">
              <div
                data-testid="builder-mobile-tabs"
                className="flex flex-1 items-center gap-1 min-w-0"
              >
                <button
                  type="button"
                  data-testid="builder-tab-guide"
                  onClick={() => setMobileView("guide")}
                  className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
                    mobileView === "guide"
                      ? "bg-[#EEF1FD] text-[#3F56BA] border border-[#627EEA]/40"
                      : "text-[#48484F] hover:text-[#1A1A1D]"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Guide</span>
                </button>
                {microDrill && (
                  <button
                    type="button"
                    data-testid="builder-tab-micro"
                    onClick={() => setMobileView("micro")}
                    className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
                      mobileView === "micro"
                        ? "bg-[#EEF1FD] text-[#3F56BA] border border-[#627EEA]/40"
                        : "text-[#48484F] hover:text-[#1A1A1D]"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Micro-Code</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="builder-tab-ide"
                  onClick={() => setMobileView("ide")}
                  className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
                    mobileView === "ide"
                      ? "bg-[#E6F5F4] text-[#11635E] border border-[#17827C]/40"
                      : "text-[#48484F] hover:text-[#1A1A1D]"
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Full IDE</span>
                </button>
              </div>
              <button
                type="button"
                data-testid="mobile-run-grader-btn"
                onClick={handleRunTests}
                disabled={isGrading}
                className="shrink-0 min-h-[38px] inline-flex items-center gap-1.5 rounded-md bg-[#17827C] px-3 py-1 text-xs font-semibold text-white hover:bg-[#11635E] disabled:opacity-60"
              >
                {isGrading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FlaskConical className="h-3.5 w-3.5" />
                )}
                Test
              </button>
            </div>

            {mobileView === "guide" && instructionsPane}

            {mobileView === "micro" && microDrill && (
              <MobileMicroCoder
                starterCode={level.starterFiles[level.activeFile] ?? ""}
                activeFile={level.activeFile}
                drill={microDrill}
                isGrading={isGrading}
                onApplyCode={(assembledCode) => {
                  const nextFiles = {
                    ...files,
                    [level.activeFile]: assembledCode,
                  };
                  handleFilesChange(nextFiles, level.activeFile);
                  setEditorResetKey((k) => k + 1);
                }}
                onRunGrader={handleRunTests}
              />
            )}

            {mobileView === "ide" && <div className="h-[640px]">{sandboxPane}</div>}
          </div>
        );
      })()}
    </div>
  );
}

"use client";

import React, { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Cpu,
  Download,
  HeartHandshake,
  Keyboard,
  Microscope,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Trash2,
  X,
} from "lucide-react";

export const ONBOARDING_STORAGE_KEY = "kovexi:onboarding:v1";
const ONBOARDING_CHANGE_EVENT = "kovexi:onboarding-changed";
const ONBOARDING_OPEN_EVENT = "kovexi:open-onboarding";

type OnboardingStatus = "done" | "pending" | "ssr";
type StepIndex = 0 | 1 | 2 | 3;

const TABS: Array<{ index: StepIndex; code: string; label: string }> = [
  { index: 0, code: "01", label: "Architecture" },
  { index: 1, code: "02", label: "Burner OpSec" },
  { index: 2, code: "03", label: "Deploy & Verify" },
  { index: 3, code: "04", label: "Power Workflow" },
];

export function openOnboardingTutorial(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(ONBOARDING_OPEN_EVENT));
}

function subscribeToOnboarding(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === ONBOARDING_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(ONBOARDING_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(ONBOARDING_CHANGE_EVENT, callback);
  };
}

function getOnboardingSnapshot(): OnboardingStatus {
  try {
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === "done"
      ? "done"
      : "pending";
  } catch {
    return "pending";
  }
}

function getServerOnboardingSnapshot(): OnboardingStatus {
  return "ssr";
}

export function OnboardingModal() {
  const pathname = usePathname();
  const status = useSyncExternalStore(
    subscribeToOnboarding,
    getOnboardingSnapshot,
    getServerOnboardingSnapshot
  );
  const [manualOpen, setManualOpen] = useState(false);
  const [step, setStep] = useState<StepIndex>(0);

  const isLegalRoute = pathname === "/terms" || pathname === "/privacy";
  const isOpen = manualOpen || (status === "pending" && !isLegalRoute);

  const completeAndClose = useCallback(() => {
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, "done");
    } catch {
      // Ignore storage quota or private-mode restrictions.
    }
    setManualOpen(false);
    window.dispatchEvent(new Event(ONBOARDING_CHANGE_EVENT));
  }, []);

  useEffect(() => {
    const onOpen = () => {
      setStep(0);
      setManualOpen(true);
    };
    window.addEventListener(ONBOARDING_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(ONBOARDING_OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        completeAndClose();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setStep((prev) => (prev < 3 ? ((prev + 1) as StepIndex) : prev));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setStep((prev) => (prev > 0 ? ((prev - 1) as StepIndex) : prev));
      } else if (e.key >= "1" && e.key <= "4") {
        e.preventDefault();
        setStep((Number(e.key) - 1) as StepIndex);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [completeAndClose, isOpen]);

  if (!isOpen) return null;

  const stepLabel = `0${step + 1} / 04`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1A1D]/60 p-3 sm:p-4 backdrop-blur-xs"
      data-testid="onboarding-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      onClick={completeAndClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header + Step Tabs */}
        <div className="border-b border-[#DCD8CC] bg-[#FAF9F5] px-4 pt-4 pb-0 sm:px-6">
          <div className="flex items-start justify-between gap-3 pb-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#3F56BA]">
                <Terminal className="h-3.5 w-3.5 shrink-0" />
                <span>System Briefing · Engineer Onboarding</span>
                <span className="rounded-sm border border-[#DCD8CC] bg-[#FFFFFF] px-1.5 py-0.5 text-[#48484F]">
                  {stepLabel}
                </span>
              </div>
              <h2
                id="onboarding-title"
                className="mt-1 font-editorial text-xl sm:text-2xl font-semibold text-[#1A1A1D]"
              >
                {step === 0 && "Three-Stream Runtime & Architecture"}
                {step === 1 && "Burner Wallet OpSec & SIWE Cloud Sync"}
                {step === 2 && "Cancun EVM → Sepolia Testnet → Mainnet Gate"}
                {step === 3 && "Power-User Workflow & Data Portability"}
              </h2>
            </div>
            <button
              type="button"
              data-testid="onboarding-skip-btn"
              onClick={completeAndClose}
              aria-label="Close onboarding briefing"
              className="shrink-0 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-1.5 text-[#76767E] transition hover:border-[#1A1A1D] hover:text-[#1A1A1D]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Onboarding steps"
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pb-3"
          >
            {TABS.map((tab) => {
              const active = step === tab.index;
              const visited = tab.index < step;
              return (
                <button
                  key={tab.code}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`onboarding-tab-${tab.index}`}
                  onClick={() => setStep(tab.index)}
                  className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-left font-mono text-[11px] transition ${
                    active
                      ? "border-[#627EEA] bg-[#EEF1FD] font-semibold text-[#3F56BA]"
                      : visited
                        ? "border-[#17827C]/30 bg-[#E6F5F4]/60 text-[#11635E]"
                        : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F] hover:border-[#C2BCB0]"
                  }`}
                >
                  <span className="opacity-70">{tab.code}</span>
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-4 text-xs sm:text-[13px] leading-relaxed text-[#48484F]">
          {step === 0 && (
            <>
              <p className="text-[#1A1A1D]">
                Kovexi skips toy abstractions and runs a real{" "}
                <code className="rounded border border-[#DCD8CC] bg-[#F2F0E8] px-1 py-0.5 font-mono text-[11px] text-[#3F56BA]">
                  solc 0.8.28
                </code>{" "}
                WASM compiler plus a local{" "}
                <code className="rounded border border-[#DCD8CC] bg-[#F2F0E8] px-1 py-0.5 font-mono text-[11px] text-[#17827C]">
                  Cancun EVM
                </code>{" "}
                directly in your browser. Everything works in guest mode with
                zero signup or wallet connection.
              </p>

              <div className="grid grid-cols-1 gap-2.5">
                <div className="rounded-md border border-[#DCD8CC] border-l-4 border-l-[#627EEA] bg-[#FAF9F5] p-3.5">
                  <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#3F56BA]">
                    <BookOpen className="h-3.5 w-3.5" />§ 01 · Theory &amp; Deep Dive
                  </div>
                  <p className="mt-1 text-xs">
                    Interactive 32-byte storage packing, ABI calldata encoding,{" "}
                    <code className="font-mono text-[#1A1A1D]">ecrecover</code>{" "}
                    tampering, and EIP-1559 gas mechanics. Flip{" "}
                    <strong className="text-[#1A1A1D]">Guided → Deep Dive</strong>{" "}
                    inside any module for opcode traces, gas math, and challenge
                    labs.
                  </p>
                </div>

                <div className="rounded-md border border-[#DCD8CC] border-l-4 border-l-[#17827C] bg-[#FAF9F5] p-3.5">
                  <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#17827C]">
                    <Code2 className="h-3.5 w-3.5" />§ 02 · Interactive Builder
                  </div>
                  <p className="mt-1 text-xs">
                    Offline-cached{" "}
                    <code className="font-mono text-[#1A1A1D]">solc 0.8.28</code>{" "}
                    Web Worker + automated Cancun EVM unit-test grader from{" "}
                    <em>Counter</em> through <em>ERC-20</em>, <em>MultiSig</em>,
                    and <em>MiniAMM</em>. Includes auto-saved drafts, solution
                    diffs, and phone Micro-Code Mode + Solidity symbol bar.
                  </p>
                </div>

                <div className="rounded-md border border-[#DCD8CC] border-l-4 border-l-[#A86D10] bg-[#FAF9F5] p-3.5">
                  <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#A86D10]">
                    <Microscope className="h-3.5 w-3.5" />§ 03 · Protocol X-Ray &amp; Sandbox
                  </div>
                  <p className="mt-1 text-xs">
                    Line-by-line invariant breakdowns for WETH9, OpenZeppelin,
                    Uniswap V2, Safe, Aave V3, and ERC-4626. Every protocol
                    supports 1-click{" "}
                    <strong className="text-[#1A1A1D]">Fork to Sandbox</strong>{" "}
                    to compile, mutate, and inspect reverts/events live.
                  </p>
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="rounded-md border border-[#2C2C32] bg-[#141416] p-4 text-[#E4E4E7]">
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#F6C343]">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  Mandatory OpSec Rule
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#D4D4D8]">
                  <strong className="text-[#FAF9F5]">
                    Never connect a hardware wallet or mainnet vault
                  </strong>{" "}
                  to a learning/testing environment. Isolate all experiments
                  behind a dedicated zero-value burner account.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-start gap-3 rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#17827C]" />
                  <div>
                    <div className="text-xs font-semibold text-[#1A1A1D]">
                      1. Prepare a Dedicated Burner Wallet
                    </div>
                    <p className="mt-0.5 text-xs">
                      Create an isolated MetaMask or Rabby dev account holding
                      zero mainnet funds before testing any wallet flow.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#17827C]" />
                  <div>
                    <div className="text-xs font-semibold text-[#1A1A1D]">
                      2. Configure Sepolia (11155111) or Base Sepolia (84532)
                    </div>
                    <p className="mt-0.5 text-xs">
                      Enable testnets and fund with free test ETH from Google
                      Cloud Web3 Faucet or Alchemy Sepolia Faucet.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#17827C]" />
                  <div>
                    <div className="text-xs font-semibold text-[#1A1A1D]">
                      3. Optional Gasless SIWE (EIP-4361) Cloud Sync
                    </div>
                    <p className="mt-0.5 text-xs">
                      Clicking <strong className="text-[#1A1A1D]">Connect Wallet</strong>{" "}
                      requests an off-chain nonce signature (zero gas) to sync
                      saved Solidity drafts, XP, and your exact resume pointer
                      across devices via Firebase Auth.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-md border border-[#17827C]/30 bg-[#E6F5F4]/60 p-3 flex items-start gap-2.5 text-xs text-[#11635E]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#17827C]" />
                <div>
                  <strong>Zero-Wallet Leaderboard:</strong> Public leaderboard
                  visibility is <strong>OFF by default</strong>, keyed by an
                  opaque <code className="font-mono">pub_*</code> ID and
                  pseudonymous handle. Your{" "}
                  <code className="font-mono">0x</code> address is never
                  published or returned by public APIs.
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-[#1A1A1D]">
                Validate invariants locally first, prove real transactions on
                Sepolia, and only then evaluate the production readiness gate.
              </p>

              <div className="space-y-2.5">
                <div className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1A1A1D]">
                    <Cpu className="h-4 w-4 text-[#3F56BA]" />
                    Stage 1 · Local Cancun EVM Sandbox
                  </div>
                  <p className="mt-1 text-xs">
                    Zero-latency{" "}
                    <code className="font-mono text-[#1A1A1D]">solc 0.8.28</code>{" "}
                    compilation with pre-bundled{" "}
                    <code className="font-mono text-[#1A1A1D]">
                      @openzeppelin/contracts
                    </code>{" "}
                    VFS, local deployment, ABI execution, decoded events, and
                    custom error inspection.
                  </p>
                </div>

                <div className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1A1A1D]">
                    <Rocket className="h-4 w-4 text-[#17827C]" />
                    Stage 2 · Live Testnet Deployment (Level 7 Playbook)
                  </div>
                  <p className="mt-1 text-xs">
                    Open{" "}
                    <code className="font-mono text-[#1A1A1D]">
                      /learn/build/deployment-playbook
                    </code>
                    , compile{" "}
                    <code className="font-mono text-[#1A1A1D]">
                      SimpleRegistry.sol
                    </code>
                    , switch target to{" "}
                    <strong className="text-[#1A1A1D]">
                      Injected Wallet — Sepolia Testnet
                    </strong>
                    , deploy, and verify the tx hash on Sepolia Etherscan to
                    unlock <strong className="text-[#1A1A1D]">Testnet Pioneer</strong>.
                  </p>
                </div>

                <div className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1A1A1D]">
                    <ShieldCheck className="h-4 w-4 text-[#A86D10]" />
                    Stage 3 · 6-Point Mainnet Readiness Gate
                  </div>
                  <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1 font-mono text-[11px] text-[#48484F]">
                    <span>• Burner keystore hygiene</span>
                    <span>• Mainnet-fork dry-run</span>
                    <span>• Invariant fuzzing suite</span>
                    <span>• Static analysis (Slither/Aderyn)</span>
                    <span>• Safe multisig + timelock</span>
                    <span>• Verification &amp; monitoring</span>
                  </div>
                </div>

                <div className="rounded-md border border-[#627EEA]/30 bg-[#EEF1FD]/60 p-3 flex items-start gap-2.5 text-xs text-[#3F56BA]">
                  <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <strong>Optional ETH Support:</strong> If you test the{" "}
                    <strong>Donate</strong> flow, always run it on{" "}
                    <strong>Sepolia first</strong> (e.g.{" "}
                    <code className="font-mono">0.001 ETH</code>) to verify the
                    receipt link and <strong>Protocol Patron</strong> badge. All
                    curriculum content is free with zero paywalls.
                  </div>
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="grid grid-cols-1 gap-2.5">
                <div className="flex items-start gap-3 rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3.5">
                  <Keyboard className="mt-0.5 h-4 w-4 shrink-0 text-[#3F56BA]" />
                  <div>
                    <div className="text-xs font-semibold text-[#1A1A1D]">
                      Global Command Palette (
                      <kbd className="rounded border border-[#DCD8CC] bg-[#FFFFFF] px-1 font-mono text-[10px]">
                        ⌘K
                      </kbd>{" "}
                      /{" "}
                      <kbd className="rounded border border-[#DCD8CC] bg-[#FFFFFF] px-1 font-mono text-[10px]">
                        Ctrl+K
                      </kbd>
                      )
                    </div>
                    <p className="mt-0.5 text-xs">
                      Instant fuzzy search across every theory module, EIP &amp;
                      Solidity glossary term, build level, protocol X-Ray, and
                      this briefing.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3.5">
                  <Download className="mt-0.5 h-4 w-4 shrink-0 text-[#17827C]" />
                  <div>
                    <div className="text-xs font-semibold text-[#1A1A1D]">
                      Session Continuity &amp; Workspace Portability
                    </div>
                    <p className="mt-0.5 text-xs">
                      Active route, file, and step index persist automatically.
                      Use <strong className="text-[#1A1A1D]">/profile</strong> to
                      export/import complete JSON workspaces and EAS-compatible
                      attestation payloads anytime.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3.5">
                  <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B83232]" />
                  <div>
                    <div className="text-xs font-semibold text-[#1A1A1D]">
                      Self-Service Erasure &amp; Analytics Control
                    </div>
                    <p className="mt-0.5 text-xs">
                      Wipe Firestore, Auth, leaderboard entry, and local drafts
                      in one click via{" "}
                      <strong className="text-[#1A1A1D]">Delete My Data</strong>{" "}
                      in <code className="font-mono text-[#1A1A1D]">/profile</code>.
                      Optional GA4 Consent Mode v2 controls live in{" "}
                      <code className="font-mono text-[#1A1A1D]">/privacy</code>.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#76767E]">
                  Jump Straight In
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Link
                    href="/sandbox"
                    onClick={completeAndClose}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#1A1A1D] transition hover:border-[#1A1A1D] hover:bg-[#F2F0E8]"
                  >
                    <Cpu className="h-3.5 w-3.5 text-[#17827C]" />
                    Open Sandbox IDE
                  </Link>
                  <Link
                    href="/learn/theory/evm-internals"
                    onClick={completeAndClose}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#1A1A1D] transition hover:border-[#1A1A1D] hover:bg-[#F2F0E8]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#3F56BA]" />
                    EVM Internals
                  </Link>
                  <Link
                    href="/learn/build/deployment-playbook"
                    onClick={completeAndClose}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#1A1A1D] transition hover:border-[#1A1A1D] hover:bg-[#F2F0E8]"
                  >
                    <Rocket className="h-3.5 w-3.5 text-[#A86D10]" />
                    Deployment Playbook
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCD8CC] bg-[#FAF9F5] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            {step > 0 ? (
              <button
                type="button"
                data-testid="onboarding-prev-btn"
                onClick={() =>
                  setStep((prev) => (prev > 0 ? ((prev - 1) as StepIndex) : prev))
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#48484F] transition hover:border-[#1A1A1D] hover:text-[#1A1A1D]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            ) : (
              <span className="hidden sm:inline font-mono text-[10px] text-[#76767E]">
                ← → step · 1–4 jump · Esc skip
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={completeAndClose}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-[#76767E] transition hover:text-[#1A1A1D]"
            >
              Skip
            </button>

            {step < 3 ? (
              <button
                type="button"
                data-testid="onboarding-next-btn"
                onClick={() =>
                  setStep((prev) => (prev < 3 ? ((prev + 1) as StepIndex) : prev))
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-[#1A1A1D] px-3.5 py-1.5 text-xs font-semibold text-[#FAF9F5] transition hover:bg-[#3F56BA]"
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                data-testid="onboarding-finish-btn"
                onClick={completeAndClose}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#1A1A1D] px-3.5 py-1.5 text-xs font-semibold text-[#FAF9F5] transition hover:bg-[#17827C]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Done &amp; Enter Lab
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

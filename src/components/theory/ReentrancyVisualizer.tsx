"use client";

import React, { useState } from "react";
import { RotateCcw, ShieldAlert, ShieldCheck, StepForward } from "lucide-react";

interface SimStep {
  label: string;
  description: string;
  callStack: string[];
  vaultEth: number;
  recordedBalance: number;
  attackerEth: number;
  reverted?: boolean;
}

const VULNERABLE_STEPS: SimStep[] = [
  {
    label: "Initial State",
    description:
      "Vault holds 10 ETH total (9 ETH from honest users + 1 ETH deposited by Attacker). Attacker calls withdraw().",
    callStack: ["Attacker.attack()"],
    vaultEth: 10,
    recordedBalance: 1,
    attackerEth: 0,
  },
  {
    label: "1. Check Passes (balances[attacker] == 1 ETH)",
    description:
      "Vault verifies Attacker has 1 ETH recorded. Crucially, it has NOT zeroed balances[attacker] yet!",
    callStack: ["Attacker.attack()", "Vault.withdraw() [Check OK]"],
    vaultEth: 10,
    recordedBalance: 1,
    attackerEth: 0,
  },
  {
    label: "2. Interaction First: Vault sends 1 ETH",
    description:
      "Vault sends 1 ETH via msg.sender.call{value: 1 ETH}(). Sending ETH triggers Attacker's receive() hook before withdraw() finishes!",
    callStack: [
      "Attacker.attack()",
      "Vault.withdraw()",
      "Attacker.receive() (+1 ETH)",
    ],
    vaultEth: 9,
    recordedBalance: 1,
    attackerEth: 1,
  },
  {
    label: "3. Re-Enter withdraw() with Stale State!",
    description:
      "Inside receive(), Attacker calls Vault.withdraw() a SECOND time. Because balances[attacker] is STILL 1 ETH, the check passes again!",
    callStack: [
      "Attacker.attack()",
      "Vault.withdraw() #1",
      "Attacker.receive()",
      "Vault.withdraw() #2 [Check STILL 1 ETH!]",
    ],
    vaultEth: 8,
    recordedBalance: 1,
    attackerEth: 2,
  },
  {
    label: "4. Drained Until Empty",
    description:
      "The loop repeats until the Vault hits 0 ETH. Only as the stack unwinds does Vault set balances[attacker] = 0—far too late!",
    callStack: ["Attacker.attack() [Vault drained!]"],
    vaultEth: 0,
    recordedBalance: 0,
    attackerEth: 10,
  },
];

const SAFE_STEPS: SimStep[] = [
  {
    label: "Initial State",
    description:
      "Same setup: Vault holds 10 ETH (1 ETH belongs to Attacker). Vault follows Checks-Effects-Interactions (CEI).",
    callStack: ["Attacker.attack()"],
    vaultEth: 10,
    recordedBalance: 1,
    attackerEth: 0,
  },
  {
    label: "1. Check + Effect FIRST (balances[attacker] = 0)",
    description:
      "Vault checks balances[attacker] == 1 ETH AND immediately sets balances[attacker] = 0 BEFORE making any external call.",
    callStack: ["Attacker.attack()", "Vault.withdraw() [Effect: balance -> 0]"],
    vaultEth: 10,
    recordedBalance: 0,
    attackerEth: 0,
  },
  {
    label: "2. Interaction: Vault sends 1 ETH",
    description:
      "Now Vault sends 1 ETH to Attacker, triggering Attacker.receive().",
    callStack: [
      "Attacker.attack()",
      "Vault.withdraw()",
      "Attacker.receive() (+1 ETH)",
    ],
    vaultEth: 9,
    recordedBalance: 0,
    attackerEth: 1,
  },
  {
    label: "3. Re-Entry Attempt REVERTS!",
    description:
      "Attacker.receive() calls Vault.withdraw() again—but balances[attacker] is already 0, so require(bal > 0) reverts immediately! Honest users' 9 ETH is safe.",
    callStack: [
      "Attacker.attack()",
      "Vault.withdraw()",
      "Attacker.receive()",
      "Vault.withdraw() -> REVERT (Balance == 0)",
    ],
    vaultEth: 9,
    recordedBalance: 0,
    attackerEth: 1,
    reverted: true,
  },
];

export function ReentrancyVisualizer() {
  const [mode, setMode] = useState<"vulnerable" | "safe">("vulnerable");
  const [stepIdx, setStepIdx] = useState(0);

  const steps = mode === "vulnerable" ? VULNERABLE_STEPS : SAFE_STEPS;
  const current = steps[Math.min(stepIdx, steps.length - 1)];

  return (
    <div
      className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-4"
      data-testid="reentrancy-visualizer"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {mode === "vulnerable" ? (
            <ShieldAlert className="h-4 w-4 text-[#B83232]" />
          ) : (
            <ShieldCheck className="h-4 w-4 text-[#17827C]" />
          )}
          <h3 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
            Interactive Reentrancy Call-Stack Simulator
          </h3>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode("vulnerable");
              setStepIdx(0);
            }}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
              mode === "vulnerable"
                ? "border-[#B83232] bg-[#FDECEC] text-[#B83232]"
                : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F]"
            }`}
          >
            Vulnerable Order
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("safe");
              setStepIdx(0);
            }}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
              mode === "safe"
                ? "border-[#17827C] bg-[#E6F5F4] text-[#11635E]"
                : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F]"
            }`}
          >
            Safe CEI Pattern
          </button>
        </div>
      </div>

      {/* Live Balances */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-2.5">
          <div className="font-mono text-[10px] uppercase text-[#76767E]">
            Vault Real ETH
          </div>
          <div className="mt-0.5 font-mono text-base font-bold text-[#3F56BA]">
            {current.vaultEth} ETH
          </div>
        </div>
        <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-2.5">
          <div className="font-mono text-[10px] uppercase text-[#76767E]">
            balances[attacker]
          </div>
          <div className="mt-0.5 font-mono text-base font-bold text-[#A86D10]">
            {current.recordedBalance} ETH
          </div>
        </div>
        <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-2.5">
          <div className="font-mono text-[10px] uppercase text-[#76767E]">
            Attacker ETH
          </div>
          <div className="mt-0.5 font-mono text-base font-bold text-[#B83232]">
            {current.attackerEth} ETH
          </div>
        </div>
      </div>

      {/* Step Explanation + Stack */}
      <div
        className={`rounded-md border p-3.5 space-y-2 ${
          current.reverted
            ? "border-[#17827C]/40 bg-[#E6F5F4]"
            : "border-[#DCD8CC] bg-[#FFFFFF]"
        }`}
      >
        <div className="text-xs font-bold text-[#1A1A1D]">{current.label}</div>
        <p className="text-xs text-[#48484F] leading-relaxed">
          {current.description}
        </p>
        <div className="space-y-1 pt-1 rounded-md border border-[#2C2C32] bg-[#141416] p-2.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#9E9EA8] mb-1">
            EVM Call Stack
          </div>
          {current.callStack.map((frame, i) => (
            <div
              key={i}
              style={{ marginLeft: `${i * 12}px` }}
              className={`rounded border px-2.5 py-1 font-mono text-[11px] ${
                frame.includes("REVERT")
                  ? "border-[#17827C]/60 bg-[#17827C]/20 text-[#72E0D8]"
                  : "border-[#2C2C32] bg-[#1B1B1F] text-[#E4E4E7]"
              }`}
            >
              {frame}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setStepIdx(0)}
          className="inline-flex items-center gap-1 rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#1A1A1D] hover:bg-[#F2F0E8]"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
        <div className="font-mono text-[11px] text-[#76767E]">
          Step {stepIdx + 1} / {steps.length}
        </div>
        <button
          type="button"
          disabled={stepIdx >= steps.length - 1}
          onClick={() => setStepIdx((i) => Math.min(i + 1, steps.length - 1))}
          className="inline-flex items-center gap-1 rounded-md bg-[#1A1A1D] px-3 py-1.5 text-xs font-semibold text-[#FAF9F5] hover:bg-[#33333A] disabled:opacity-40"
        >
          Next Step <StepForward className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

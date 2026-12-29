"use client";

import React, { useState } from "react";
import { AlertTriangle, Layers, Play, RotateCcw, ShieldCheck } from "lucide-react";

export function ProxyCollisionVisualizer() {
  const [mode, setMode] = useState<"naive" | "eip1967">("naive");
  const [executed, setExecuted] = useState(false);

  const originalImpl = "0xImpl_v1_Logic...77a1";
  const corruptedValue = "0x000000000000...BEEF";

  return (
    <div
      data-testid="proxy-collision-visualizer"
      className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#A86D10]" />
          <h4 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
            Interactive delegatecall Proxy Storage Slot Lab
          </h4>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode("naive");
              setExecuted(false);
            }}
            className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
              mode === "naive"
                ? "border-[#B83232] bg-[#FDECEC] text-[#B83232]"
                : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F]"
            }`}
          >
            Naive Proxy (Slot 0)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("eip1967");
              setExecuted(false);
            }}
            className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
              mode === "eip1967"
                ? "border-[#17827C] bg-[#E6F5F4] text-[#11635E]"
                : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F]"
            }`}
          >
            EIP-1967 Safe Slot
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setExecuted(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#1A1A1D] px-3 py-1.5 text-xs font-semibold text-[#FAF9F5] hover:bg-[#33333A]"
        >
          <Play className="h-3.5 w-3.5 text-[#8EA4FF]" />
          Execute setValue(0xBEEF) via delegatecall
        </button>
        <button
          type="button"
          onClick={() => setExecuted(false)}
          className="inline-flex items-center gap-1 rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#48484F] hover:text-[#1A1A1D]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-3.5 space-y-1.5">
          <div className="font-mono text-[10px] uppercase text-[#76767E]">
            Proxy Storage Slot 0
          </div>
          {mode === "naive" ? (
            <>
              <div className="text-[#48484F]">
                Variable:{" "}
                <code className="font-mono text-[#A86D10]">
                  address public implementation
                </code>
              </div>
              <div
                className={`font-mono font-bold ${
                  executed ? "text-[#B83232]" : "text-[#17827C]"
                }`}
              >
                {executed ? corruptedValue : originalImpl}
              </div>
              {executed && (
                <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B83232]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  COLLISION! Logic write overwrote the Proxy pointer — contract bricked!
                </div>
              )}
            </>
          ) : (
            <>
              <div className="text-[#48484F]">
                Variable:{" "}
                <code className="font-mono text-[#3F56BA]">
                  uint256 public value
                </code>
              </div>
              <div className="font-mono font-bold text-[#3F56BA]">
                {executed ? "0x000000000000...BEEF" : "0 (initial)"}
              </div>
            </>
          )}
        </div>

        <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-3.5 space-y-1.5">
          <div className="font-mono text-[10px] uppercase text-[#76767E]">
            {mode === "naive"
              ? "Implementation Storage Mapping"
              : "EIP-1967 Slot (0x360894a1...2bbc)"}
          </div>
          {mode === "naive" ? (
            <div className="text-[11px] text-[#48484F] leading-relaxed">
              Implementation wrote 0xBEEF into Slot 0 expecting its own{" "}
              <code className="font-mono">uint256 value</code>, colliding directly
              with the Proxy&apos;s <code className="font-mono">implementation</code> address!
            </div>
          ) : (
            <>
              <div className="text-[#48484F]">
                Variable:{" "}
                <code className="font-mono text-[#17827C]">implementation</code>
              </div>
              <div className="font-mono font-bold text-[#17827C]">
                {originalImpl}
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#11635E]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                Isolated! Implementation address stays intact at hashed 256-bit slot.
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

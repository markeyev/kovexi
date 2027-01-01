"use client";

import React, { useMemo, useState } from "react";
import { Check, Copy, Hash, RotateCcw } from "lucide-react";
import {
  computeKeccakAndSelector,
  type KeccakMode,
} from "@/lib/tools/evmCalculators";
import { useToolUrlState } from "@/lib/tools/urlState";

const DEFAULTS = {
  mode: "signature",
  input: "transfer(address,uint256)",
};

const PRESETS: { label: string; mode: KeccakMode; input: string }[] = [
  { label: "ERC-20 transfer", mode: "signature", input: "transfer(address,uint256)" },
  { label: "ERC-20 approve", mode: "signature", input: "approve(address,uint256)" },
  { label: "Transfer event", mode: "signature", input: "Transfer(address,address,uint256)" },
  { label: "Uniswap V2 swap", mode: "signature", input: "swap(uint256,uint256,address,bytes)" },
];

export function KeccakSelectorTool() {
  const [state, updateState, resetState] = useToolUrlState(DEFAULTS);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const mode: KeccakMode =
    state.mode === "utf8" || state.mode === "hex" ? state.mode : "signature";

  const result = useMemo(
    () => computeKeccakAndSelector(state.input, mode),
    [state.input, mode]
  );

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // Clipboard may be unavailable in restricted environments.
    }
  };

  return (
    <div
      className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-4"
      data-testid="keccak-selector-tool"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Hash className="h-4 w-4 text-[#3F56BA]" />
          <h3 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
            Keccak-256 &amp; 4-Byte Function Selector Lookup
          </h3>
        </div>
        <button
          type="button"
          onClick={resetState}
          className="inline-flex items-center gap-1 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#48484F] hover:text-[#1A1A1D] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: "signature", label: "Function / Event Signature" },
            { id: "utf8", label: "UTF-8 Text" },
            { id: "hex", label: "Hex Bytes (0x...)" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => updateState({ mode: tab.id })}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
              mode === tab.id
                ? "border-[#627EEA] bg-[#EEF1FD] text-[#3F56BA]"
                : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F] hover:text-[#1A1A1D]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        <label className="block space-y-1 text-xs">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
            {mode === "signature"
              ? "Solidity Signature (whitespace auto-normalized)"
              : mode === "utf8"
                ? "UTF-8 String Input"
                : "Raw Hex Bytes Input"}
          </span>
          <input
            type="text"
            value={state.input}
            onChange={(e) => updateState({ input: e.target.value })}
            data-testid="keccak-input"
            placeholder={
              mode === "signature"
                ? "transfer(address,uint256)"
                : mode === "utf8"
                  ? "hello ethereum"
                  : "0xdeadbeef"
            }
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[#76767E]">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.input}
              type="button"
              onClick={() => updateState({ mode: p.mode, input: p.input })}
              className="rounded border border-[#DCD8CC] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] text-[#48484F] hover:border-[#627EEA] hover:text-[#3F56BA] cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {result.ok ? (
        <div className="space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#627EEA]/40 bg-[#EEF1FD] px-3 py-2.5">
            <div className="space-y-0.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#3F56BA]">
                4-Byte Selector (Bytes 0–3)
              </div>
              <code
                className="font-mono text-base font-bold text-[#1A1A1D]"
                data-testid="keccak-selector-output"
              >
                {result.selector4Byte}
              </code>
            </div>
            <button
              type="button"
              onClick={() => handleCopy("selector", result.selector4Byte)}
              className="inline-flex items-center gap-1 rounded border border-[#627EEA]/40 bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#3F56BA] hover:bg-[#F4F6FE] cursor-pointer"
            >
              {copiedField === "selector" ? (
                <>
                  <Check className="h-3 w-3 text-[#17827C]" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy selector
                </>
              )}
            </button>
          </div>

          <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
                Full Keccak-256 Digest (32 bytes / Event Topic0)
              </span>
              <button
                type="button"
                onClick={() => handleCopy("hash", result.fullHash)}
                className="inline-flex items-center gap-1 rounded border border-[#DCD8CC] px-2 py-0.5 text-[10px] font-medium text-[#48484F] hover:text-[#1A1A1D] cursor-pointer"
              >
                {copiedField === "hash" ? (
                  <>
                    <Check className="h-3 w-3 text-[#17827C]" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> Copy hash
                  </>
                )}
              </button>
            </div>
            <code
              className="block break-all font-mono text-xs text-[#1A1A1D]"
              data-testid="keccak-hash-output"
            >
              {result.fullHash}
            </code>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-3 py-2 text-[11px] text-[#48484F]">
            <span className="truncate">
              Canonical input:{" "}
              <code className="font-mono text-[#1A1A1D]">{result.normalized}</code>
            </span>
            <span className="font-mono shrink-0">{result.byteLength} bytes</span>
          </div>
        </div>
      ) : (
        <div className="rounded-md border border-[#B83232]/30 bg-[#FDECEC] px-3 py-2 text-xs text-[#B83232]">
          {result.error}
        </div>
      )}
    </div>
  );
}

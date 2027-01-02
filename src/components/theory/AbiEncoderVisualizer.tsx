"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Binary } from "lucide-react";
import { encodeFunctionData, parseAbi, toFunctionSelector, type Abi } from "viem";
import { parseToolParams, syncToolParamsToUrl } from "@/lib/tools/urlState";

const ABI_URL_DEFAULTS = {
  fn: "transfer",
  a0: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
  a1: "100",
};

interface PresetFn {
  id: string;
  signature: string;
  description: string;
  defaultArgs: string[];
  argLabels: string[];
  argTypes: ("address" | "uint256")[];
}

const PRESETS: PresetFn[] = [
  {
    id: "transfer",
    signature: "function transfer(address to, uint256 amount)",
    description: "Standard ERC-20 token transfer (2 fixed 32-byte arguments)",
    defaultArgs: ["0x70997970C51812dc3A010C7d01b50e0d17dc79C8", "100"],
    argLabels: ["to (address)", "amount (uint256)"],
    argTypes: ["address", "uint256"],
  },
  {
    id: "approve",
    signature: "function approve(address spender, uint256 value)",
    description: "Grant a DEX or vault allowance to spend your tokens",
    defaultArgs: ["0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", "1000"],
    argLabels: ["spender (address)", "value (uint256)"],
    argTypes: ["address", "uint256"],
  },
  {
    id: "swap",
    signature: "function swap(uint256 amountIn, uint256 minOut)",
    description: "Swap input tokens with slippage protection",
    defaultArgs: ["500", "485"],
    argLabels: ["amountIn (uint256)", "minOut (uint256)"],
    argTypes: ["uint256", "uint256"],
  },
  {
    id: "increment",
    signature: "function increment()",
    description: "Zero-argument call (just the 4-byte function selector!)",
    defaultArgs: [],
    argLabels: [],
    argTypes: [],
  },
];

export function AbiEncoderVisualizer() {
  const [presetId, setPresetId] = useState<string>("transfer");
  const [argValues, setArgValues] = useState<string[]>(PRESETS[0].defaultArgs);

  useEffect(() => {
    if (!window.location.pathname.startsWith("/tools/abi-calldata-encoder")) return;
    const parsed = parseToolParams(window.location.search, ABI_URL_DEFAULTS);
    const matched = PRESETS.find((p) => p.id === parsed.fn) ?? PRESETS[0];
    const nextArgs = matched.defaultArgs.map((fallback, idx) => {
      if (idx === 0 && parsed.a0 !== ABI_URL_DEFAULTS.a0) return parsed.a0;
      if (idx === 1 && parsed.a1 !== ABI_URL_DEFAULTS.a1) return parsed.a1;
      return fallback;
    });
    const hasCustom =
      matched.id !== PRESETS[0].id ||
      nextArgs.some((v, idx) => v !== PRESETS[0].defaultArgs[idx]);
    if (hasCustom) {
      const id = window.requestAnimationFrame(() => {
        setPresetId(matched.id);
        setArgValues(nextArgs);
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, []);

  const syncUrl = (nextFn: string, nextArgs: string[]) => {
    if (!window.location.pathname.startsWith("/tools/abi-calldata-encoder")) return;
    syncToolParamsToUrl(
      { fn: nextFn, a0: nextArgs[0] ?? "", a1: nextArgs[1] ?? "" },
      ABI_URL_DEFAULTS
    );
  };

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  const handleSelectPreset = (nextId: string) => {
    const next = PRESETS.find((p) => p.id === nextId) ?? PRESETS[0];
    setPresetId(nextId);
    setArgValues([...next.defaultArgs]);
    syncUrl(nextId, next.defaultArgs);
  };

  const encoded = useMemo(() => {
    try {
      const abi = parseAbi([preset.signature]);
      const fnName = preset.signature.match(/function\s+([a-zA-Z0-9_]+)/)?.[1] ?? "";
      const selector = toFunctionSelector(preset.signature);
      const parsedArgs = preset.argTypes.map((t, idx) => {
        const raw = (argValues[idx] ?? "").trim();
        if (t === "uint256") return BigInt(raw || "0");
        return raw as `0x${string}`;
      });
      const calldata = encodeFunctionData({
        abi: abi as unknown as Abi,
        functionName: fnName,
        args: parsedArgs,
      });
      const bodyHex = calldata.slice(10);
      const words: string[] = [];
      for (let i = 0; i < bodyHex.length; i += 64) {
        words.push(bodyHex.slice(i, i + 64));
      }
      return { ok: true as const, selector, calldata, words };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Invalid argument format",
      };
    }
  }, [preset, argValues]);

  return (
    <div
      className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-4"
      data-testid="abi-encoder-visualizer"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Binary className="h-4 w-4 text-[#3F56BA]" />
          <h3 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
            Interactive ABI Calldata &amp; Selector Lab
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPreset(p.id)}
              className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition ${
                presetId === p.id
                  ? "border-[#627EEA] bg-[#EEF1FD] text-[#3F56BA]"
                  : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F] hover:text-[#1A1A1D]"
              }`}
            >
              {p.id}()
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-[#48484F]">
        <code className="rounded border border-[#DCD8CC] bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[#3F56BA]">
          {preset.signature}
        </code>{" "}
        — {preset.description}
      </p>

      {preset.argLabels.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {preset.argLabels.map((label, idx) => (
            <label key={idx} className="space-y-1 text-xs">
              <span className="font-mono text-[10px] uppercase text-[#76767E]">
                {label}
              </span>
              <input
                type="text"
                value={argValues[idx] ?? ""}
                onChange={(e) => {
                  const next = [...argValues];
                  next[idx] = e.target.value;
                  setArgValues(next);
                  syncUrl(presetId, next);
                }}
                className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-2.5 py-1.5 font-mono text-xs text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
              />
            </label>
          ))}
        </div>
      )}

      {encoded.ok ? (
        <div className="space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-[#627EEA]/40 bg-[#EEF1FD] px-3 py-2">
            <span className="font-semibold text-[#3F56BA]">
              Bytes 0–3 (4-byte Selector):
            </span>
            <code
              className="font-mono font-bold text-[#1A1A1D]"
              data-testid="abi-selector-hex"
            >
              {encoded.selector}
            </code>
          </div>

          {encoded.words.map((word, idx) => (
            <div
              key={idx}
              className="rounded-md border border-[#2C2C32] bg-[#141416] px-3 py-2 space-y-1"
            >
              <div className="flex justify-between text-[11px] text-[#9E9EA8]">
                <span>
                  Word #{idx} — {preset.argLabels[idx] ?? `Argument ${idx}`}
                </span>
                <span className="font-mono">
                  Bytes {4 + idx * 32}–{4 + (idx + 1) * 32 - 1} (32B)
                </span>
              </div>
              <div className="font-mono text-[11px] text-[#8EA4FF] break-all">
                0x{word}
              </div>
            </div>
          ))}

          <div className="rounded-md border border-[#2C2C32] bg-[#141416] p-2.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#9E9EA8] mb-1">
              Full Transaction Calldata ({(encoded.calldata.length - 2) / 2} bytes)
            </div>
            <div className="font-mono text-[11px] text-[#4FD1C5] break-all">
              {encoded.calldata}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-md border border-[#B83232]/30 bg-[#FDECEC] p-2.5 text-xs text-[#B83232]">
          {encoded.error}
        </div>
      )}
    </div>
  );
}

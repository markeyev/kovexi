"use client";

import React, { useMemo } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { encodeErrorResult, parseAbi } from "viem";
import { decodeRevertPayload, SOLIDITY_PANIC_CODES } from "@/lib/tools/evmCalculators";
import { useToolUrlState } from "@/lib/tools/urlState";

const PRESETS = [
  {
    label: "Error(string)",
    sig: "",
    data: encodeErrorResult({
      abi: parseAbi(["error Error(string message)"]),
      errorName: "Error",
      args: ["Insufficient allowance"],
    }),
  },
  {
    label: "Panic(0x11) Overflow",
    sig: "",
    data: encodeErrorResult({
      abi: parseAbi(["error Panic(uint256 code)"]),
      errorName: "Panic",
      args: [BigInt(0x11)],
    }),
  },
  {
    label: "ERC20InsufficientBalance",
    sig: "error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)",
    data: encodeErrorResult({
      abi: parseAbi([
        "error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)",
      ]),
      errorName: "ERC20InsufficientBalance",
      args: [
        "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
        BigInt("500000000000000000"),
        BigInt("1000000000000000000"),
      ],
    }),
  },
  {
    label: "OwnableUnauthorizedAccount",
    sig: "error OwnableUnauthorizedAccount(address account)",
    data: encodeErrorResult({
      abi: parseAbi(["error OwnableUnauthorizedAccount(address account)"]),
      errorName: "OwnableUnauthorizedAccount",
      args: ["0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"],
    }),
  },
];

const DEFAULTS: Record<"data" | "sig", string> = {
  data: PRESETS[0].data,
  sig: PRESETS[0].sig,
};

export function RevertDecoderTool() {
  const [state, updateState, resetState] = useToolUrlState(DEFAULTS);

  const decoded = useMemo(
    () => decodeRevertPayload(state.data, state.sig),
    [state.data, state.sig]
  );

  return (
    <div
      className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-4"
      data-testid="revert-decoder-tool"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-[#B83232]" />
          <h3 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
            Solidity Revert &amp; Custom Error Decoder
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
        <span className="text-[11px] text-[#76767E]">Presets:</span>
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => updateState({ data: p.data, sig: p.sig })}
            className="rounded border border-[#DCD8CC] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] text-[#48484F] hover:border-[#627EEA] hover:text-[#3F56BA] cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 text-xs">
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
            Revert Hex Payload (from eth_call / RPC / block explorer)
          </span>
          <textarea
            rows={3}
            value={state.data}
            onChange={(e) => updateState({ data: e.target.value })}
            data-testid="revert-data-input"
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
          />
        </label>

        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
            Custom Error Signature (optional — auto-decoded for Error &amp; Panic)
          </span>
          <input
            type="text"
            value={state.sig}
            onChange={(e) => updateState({ sig: e.target.value })}
            placeholder="error InsufficientBalance(uint256 available, uint256 required)"
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
          />
        </label>
      </div>

      {decoded.ok ? (
        <div className="space-y-2.5 text-xs">
          <div className="rounded-md border border-[#17827C]/40 bg-[#E6F5F4] p-3 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-[#11635E]">
              <span>{decoded.kind}</span>
              <span>Selector: {decoded.selector}</span>
            </div>
            <div
              className="font-mono text-sm font-bold text-[#1A1A1D] break-all"
              data-testid="revert-decoded-summary"
            >
              {decoded.summary}
            </div>
          </div>

          {decoded.args.length > 0 && (
            <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] divide-y divide-[#E6E2D6] font-mono text-[11px]">
              {decoded.args.map((arg, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row sm:justify-between gap-1 px-3 py-2">
                  <span className="text-[#76767E]">{arg.label}</span>
                  <span className="break-all text-[#1A1A1D]">{arg.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-md border border-[#B83232]/30 bg-[#FDECEC] px-3 py-2 text-xs text-[#B83232]">
          {decoded.error}
        </div>
      )}

      <details className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-3 py-2 text-xs">
        <summary className="cursor-pointer font-medium text-[#48484F]">
          Solidity Panic Code Reference (0x4e487b71)
        </summary>
        <div className="mt-2 grid gap-1 font-mono text-[11px]">
          {Object.entries(SOLIDITY_PANIC_CODES).map(([code, desc]) => (
            <div key={code} className="flex gap-2">
              <span className="font-semibold text-[#3F56BA] shrink-0">{code}</span>
              <span className="font-sans text-[#48484F]">{desc}</span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}

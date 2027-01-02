"use client";

import React, { useMemo, useState } from "react";
import { Check, Copy, MapPin, RotateCcw } from "lucide-react";
import { computeCreate2 } from "@/lib/tools/evmCalculators";
import { useToolUrlState } from "@/lib/tools/urlState";

const DEFAULTS = {
  deployer: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
  saltMode: "hex",
  salt: "0x0000000000000000000000000000000000000000000000000000000000000001",
  codeMode: "bytecode",
  code: "0x60006000fd",
};

const PRESETS = [
  {
    label: "Minimal Revert Initcode",
    codeMode: "bytecode",
    code: "0x60006000fd",
    saltMode: "hex",
    salt: "0x0000000000000000000000000000000000000000000000000000000000000001",
  },
  {
    label: "Empty Initcode",
    codeMode: "bytecode",
    code: "0x",
    saltMode: "hex",
    salt: "0x00",
  },
  {
    label: "Text Salt ('kovexi-v1')",
    codeMode: "bytecode",
    code: "0x60006000fd",
    saltMode: "text",
    salt: "kovexi-v1",
  },
];

export function Create2CalculatorTool() {
  const [state, updateState, resetState] = useToolUrlState(DEFAULTS);
  const [copied, setCopied] = useState(false);

  const saltMode = state.saltMode === "text" ? "text" : "hex";
  const codeMode = state.codeMode === "hash" ? "hash" : "bytecode";

  const result = useMemo(
    () =>
      computeCreate2({
        deployer: state.deployer,
        salt: state.salt,
        saltMode,
        code: state.code,
        codeMode,
      }),
    [state.deployer, state.salt, saltMode, state.code, codeMode]
  );

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be unavailable.
    }
  };

  return (
    <div
      className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-4"
      data-testid="create2-calculator-tool"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#3F56BA]" />
          <h3 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
            CREATE2 Deterministic Address Calculator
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
            onClick={() =>
              updateState({
                codeMode: p.codeMode,
                code: p.code,
                saltMode: p.saltMode,
                salt: p.salt,
              })
            }
            className="rounded border border-[#DCD8CC] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] text-[#48484F] hover:border-[#627EEA] hover:text-[#3F56BA] cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 text-xs">
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
            Deployer / Factory Address (20 bytes)
          </span>
          <input
            type="text"
            value={state.deployer}
            onChange={(e) => updateState({ deployer: e.target.value })}
            data-testid="create2-deployer-input"
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
          />
        </label>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
              Salt (bytes32)
            </span>
            <div className="flex gap-1">
              {(["hex", "text"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateState({ saltMode: m })}
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] cursor-pointer ${
                    saltMode === m
                      ? "border-[#627EEA] bg-[#EEF1FD] text-[#3F56BA]"
                      : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F]"
                  }`}
                >
                  {m === "hex" ? "Hex" : "UTF-8 (hashed)"}
                </button>
              ))}
            </div>
          </div>
          <input
            type="text"
            value={state.salt}
            onChange={(e) => updateState({ salt: e.target.value })}
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
              {codeMode === "hash"
                ? "Init Code Hash (keccak256(initCode), 32 bytes)"
                : "Init Bytecode (0x..., hashed automatically)"}
            </span>
            <div className="flex gap-1">
              {(["bytecode", "hash"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateState({ codeMode: m })}
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] cursor-pointer ${
                    codeMode === m
                      ? "border-[#627EEA] bg-[#EEF1FD] text-[#3F56BA]"
                      : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F]"
                  }`}
                >
                  {m === "bytecode" ? "Bytecode" : "Code Hash"}
                </button>
              ))}
            </div>
          </div>
          <textarea
            rows={2}
            value={state.code}
            onChange={(e) => updateState({ code: e.target.value })}
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
          />
        </div>
      </div>

      {result.ok ? (
        <div className="space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#17827C]/40 bg-[#E6F5F4] px-3 py-2.5">
            <div className="space-y-0.5 min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#11635E]">
                Predicted CREATE2 Address (EIP-1014)
              </div>
              <code
                className="block break-all font-mono text-sm font-bold text-[#1A1A1D]"
                data-testid="create2-address-output"
              >
                {result.address}
              </code>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(result.address)}
              className="inline-flex items-center gap-1 rounded border border-[#17827C]/40 bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#11635E] hover:bg-[#F2FAF9] cursor-pointer shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy address
                </>
              )}
            </button>
          </div>

          <div className="grid gap-2 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-3 font-mono text-[11px]">
            <div>
              <span className="text-[#76767E]">salt (bytes32): </span>
              <span className="break-all text-[#1A1A1D]">{result.saltBytes32}</span>
            </div>
            <div>
              <span className="text-[#76767E]">initCodeHash: </span>
              <span className="break-all text-[#1A1A1D]">{result.initCodeHash}</span>
            </div>
            <div>
              <span className="text-[#76767E]">preimage (85B): </span>
              <span className="break-all text-[#48484F]">{result.preimage}</span>
            </div>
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

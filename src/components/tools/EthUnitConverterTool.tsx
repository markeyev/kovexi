"use client";

import React, { useMemo, useState } from "react";
import { Calculator, Check, Copy, RotateCcw } from "lucide-react";
import {
  convertEthUnits,
  estimateGasCost,
  ETH_UNIT_DECIMALS,
  ETH_UNIT_LABELS,
  type EthUnit,
} from "@/lib/tools/evmCalculators";
import { useToolUrlState } from "@/lib/tools/urlState";

const DEFAULTS = {
  amount: "1",
  unit: "eth",
  gas: "21000",
  gwei: "15",
};

const GAS_PRESETS = [
  { label: "ETH transfer", gas: "21000" },
  { label: "ERC-20 transfer", gas: "65000" },
  { label: "Uniswap swap", gas: "150000" },
  { label: "Contract deploy", gas: "1200000" },
];

const UNITS = Object.keys(ETH_UNIT_DECIMALS) as EthUnit[];

export function EthUnitConverterTool() {
  const [state, updateState, resetState] = useToolUrlState(DEFAULTS);
  const [copiedUnit, setCopiedUnit] = useState<string | null>(null);

  const unit: EthUnit = UNITS.includes(state.unit as EthUnit)
    ? (state.unit as EthUnit)
    : "eth";

  const conversion = useMemo(
    () => convertEthUnits(state.amount, unit),
    [state.amount, unit]
  );

  const gasEstimate = useMemo(
    () => estimateGasCost(state.gas, state.gwei),
    [state.gas, state.gwei]
  );

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedUnit(key);
      setTimeout(() => setCopiedUnit(null), 1500);
    } catch {
      // Clipboard may be unavailable.
    }
  };

  return (
    <div
      className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-5"
      data-testid="eth-unit-converter-tool"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-[#3F56BA]" />
          <h3 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
            Exact BigInt Wei / Gwei / ETH Converter &amp; Gas Estimator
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

      <div className="grid gap-3 sm:grid-cols-[1fr_220px] text-xs">
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
            Amount
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={state.amount}
            onChange={(e) => updateState({ amount: e.target.value })}
            data-testid="eth-unit-amount-input"
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-3 py-2 font-mono text-sm text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
            Input Unit
          </span>
          <select
            value={unit}
            onChange={(e) => updateState({ unit: e.target.value })}
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
          >
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {ETH_UNIT_LABELS[u]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {conversion.ok ? (
        <div className="overflow-hidden rounded-md border border-[#DCD8CC] bg-[#FFFFFF]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#DCD8CC] bg-[#F2F0E8] font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
              <tr>
                <th className="px-3 py-2">Unit</th>
                <th className="px-3 py-2">Exact Value</th>
                <th className="px-3 py-2 text-right">Copy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2D6] font-mono">
              {UNITS.map((u) => (
                <tr key={u} className={u === unit ? "bg-[#EEF1FD]/60" : ""}>
                  <td className="px-3 py-2 font-sans font-medium text-[#1A1A1D]">
                    {ETH_UNIT_LABELS[u]}
                  </td>
                  <td
                    className="px-3 py-2 break-all text-[#1A1A1D]"
                    data-testid={`unit-value-${u}`}
                  >
                    {conversion.values[u]}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleCopy(u, conversion.values[u])}
                      className="inline-flex items-center gap-1 rounded border border-[#DCD8CC] bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-sans text-[#48484F] hover:text-[#1A1A1D] cursor-pointer"
                    >
                      {copiedUnit === u ? (
                        <Check className="h-3 w-3 text-[#17827C]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedUnit === u ? "Copied" : "Copy"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-md border border-[#B83232]/30 bg-[#FDECEC] px-3 py-2 text-xs text-[#B83232]">
          {conversion.error}
        </div>
      )}

      <div className="border-t border-[#E6E2D6] pt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-serif text-base font-semibold text-[#1A1A1D]">
            Quick Gas Cost Estimator (Gas × Gwei)
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {GAS_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => updateState({ gas: p.gas })}
                className="rounded border border-[#DCD8CC] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] text-[#48484F] hover:border-[#627EEA] hover:text-[#3F56BA] cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
              Gas Used (units)
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={state.gas}
              onChange={(e) => updateState({ gas: e.target.value })}
              className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
            />
          </label>
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
              Effective Gas Price (Gwei)
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={state.gwei}
              onChange={(e) => updateState({ gwei: e.target.value })}
              className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
            />
          </label>
        </div>

        {gasEstimate.ok ? (
          <div className="grid gap-2 sm:grid-cols-3 text-xs font-mono">
            <div className="rounded-md border border-[#17827C]/40 bg-[#E6F5F4] p-2.5">
              <div className="text-[10px] uppercase text-[#11635E]">Cost (ETH)</div>
              <div
                className="mt-0.5 font-bold text-[#1A1A1D]"
                data-testid="gas-cost-eth"
              >
                {gasEstimate.eth} ETH
              </div>
            </div>
            <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-2.5">
              <div className="text-[10px] uppercase text-[#76767E]">Cost (Gwei)</div>
              <div className="mt-0.5 font-semibold text-[#1A1A1D]">
                {gasEstimate.gwei}
              </div>
            </div>
            <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-2.5">
              <div className="text-[10px] uppercase text-[#76767E]">Cost (Wei)</div>
              <div className="mt-0.5 break-all text-[#1A1A1D]">
                {gasEstimate.wei}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-md border border-[#B83232]/30 bg-[#FDECEC] px-3 py-2 text-xs text-[#B83232]">
            {gasEstimate.error}
          </div>
        )}
      </div>
    </div>
  );
}

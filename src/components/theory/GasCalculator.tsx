"use client";

import React, { useState } from "react";
import { Fuel } from "lucide-react";

export function GasCalculator() {
  const [gasUsed, setGasUsed] = useState(85000);
  const [baseFeeGwei, setBaseFeeGwei] = useState(18);
  const [priorityFeeGwei, setPriorityFeeGwei] = useState(2);
  const [ethPriceUsd, setEthPriceUsd] = useState(3200);

  const totalGwei = gasUsed * (baseFeeGwei + priorityFeeGwei);
  const totalEth = totalGwei / 1e9;
  const burnedEth = (gasUsed * baseFeeGwei) / 1e9;
  const validatorEth = (gasUsed * priorityFeeGwei) / 1e9;
  const totalUsd = totalEth * ethPriceUsd;

  return (
    <div className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Fuel className="h-4 w-4 text-[#A86D10]" />
        <h3 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
          Interactive EIP-1559 Gas &amp; Burn Calculator
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-[#76767E]">
            Gas Used
          </span>
          <input
            type="number"
            min={21000}
            step={1000}
            value={gasUsed}
            onChange={(e) =>
              setGasUsed(Math.max(21000, Number(e.target.value) || 21000))
            }
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-2.5 py-1.5 font-mono text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-[#76767E]">
            Base Fee (Gwei)
          </span>
          <input
            type="number"
            min={0}
            step={1}
            value={baseFeeGwei}
            onChange={(e) =>
              setBaseFeeGwei(Math.max(0, Number(e.target.value) || 0))
            }
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-2.5 py-1.5 font-mono text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-[#76767E]">
            Priority Tip (Gwei)
          </span>
          <input
            type="number"
            min={0}
            step={0.5}
            value={priorityFeeGwei}
            onChange={(e) =>
              setPriorityFeeGwei(Math.max(0, Number(e.target.value) || 0))
            }
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-2.5 py-1.5 font-mono text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-[#76767E]">
            ETH Price (USD)
          </span>
          <input
            type="number"
            min={1}
            step={50}
            value={ethPriceUsd}
            onChange={(e) =>
              setEthPriceUsd(Math.max(1, Number(e.target.value) || 1))
            }
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-2.5 py-1.5 font-mono text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-3">
          <div className="font-mono text-[10px] uppercase text-[#76767E]">
            Total Fee Paid
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-[#1A1A1D]">
            {totalEth.toFixed(6)} ETH (${totalUsd.toFixed(2)})
          </div>
        </div>
        <div className="rounded-md border border-[#B83232]/30 bg-[#FDECEC] p-3">
          <div className="font-mono text-[10px] uppercase text-[#B83232]">
            Burned (Base Fee)
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-[#8E2323]">
            {burnedEth.toFixed(6)} ETH
          </div>
        </div>
        <div className="rounded-md border border-[#17827C]/30 bg-[#E6F5F4] p-3">
          <div className="font-mono text-[10px] uppercase text-[#17827C]">
            Validator Tip
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-[#11635E]">
            {validatorEth.toFixed(6)} ETH
          </div>
        </div>
      </div>
    </div>
  );
}

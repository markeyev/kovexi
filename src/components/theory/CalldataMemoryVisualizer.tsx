"use client";

import React, { useState } from "react";
import { Cpu } from "lucide-react";

type LocationKind = "calldata" | "memory" | "storage";

export function CalldataMemoryVisualizer() {
  const [elements, setElements] = useState(16);
  const [location, setLocation] = useState<LocationKind>("calldata");

  const calldataGas = 21_000 + elements * 16 + elements * 12;
  const memoryGas = 21_000 + elements * 64 + elements * 35;
  const storageGas = 21_000 + elements * 2_100;

  const currentGas =
    location === "calldata"
      ? calldataGas
      : location === "memory"
      ? memoryGas
      : storageGas;

  const pctSavedVsMemory = Math.round(
    ((memoryGas - calldataGas) / memoryGas) * 100
  );

  return (
    <div
      data-testid="data-locations-visualizer"
      className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-[#3F56BA]" />
          <h4 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
            Interactive Data Location Lab (calldata vs memory vs storage)
          </h4>
        </div>
        <div className="flex gap-1.5">
          {(["calldata", "memory", "storage"] as const).map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => setLocation(loc)}
              className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition ${
                location === loc
                  ? "border-[#627EEA] bg-[#EEF1FD] text-[#3F56BA]"
                  : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F] hover:text-[#1A1A1D]"
              }`}
            >
              {loc}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-xs text-[#48484F]">
          <span>Array Length (uint256[] parameter or state array):</span>
          <span className="font-mono font-bold text-[#3F56BA]">
            {elements} items
          </span>
        </div>
        <input
          type="range"
          min={1}
          max={64}
          value={elements}
          onChange={(e) => setElements(Number(e.target.value))}
          aria-label="Array length elements"
          className="w-full accent-[#627EEA]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div
          className={`rounded-md border p-3 ${
            location === "calldata"
              ? "border-[#17827C] bg-[#E6F5F4]"
              : "border-[#DCD8CC] bg-[#FFFFFF]"
          }`}
        >
          <div className="font-mono font-bold text-[#17827C]">
            calldata (Read-Only)
          </div>
          <div className="mt-1 font-mono text-base font-bold text-[#1A1A1D]">
            {calldataGas.toLocaleString()} gas
          </div>
          <p className="mt-1 text-[11px] text-[#48484F]">
            Reads directly from transaction input (CALLDATALOAD). Zero RAM copy.
            Saves <strong className="text-[#11635E]">{pctSavedVsMemory}%</strong>{" "}
            loop overhead vs memory.
          </p>
        </div>

        <div
          className={`rounded-md border p-3 ${
            location === "memory"
              ? "border-[#627EEA] bg-[#EEF1FD]"
              : "border-[#DCD8CC] bg-[#FFFFFF]"
          }`}
        >
          <div className="font-mono font-bold text-[#3F56BA]">
            memory (Mutable Temp)
          </div>
          <div className="mt-1 font-mono text-base font-bold text-[#1A1A1D]">
            {memoryGas.toLocaleString()} gas
          </div>
          <p className="mt-1 text-[11px] text-[#48484F]">
            Copies all {elements * 32} bytes into scratch RAM + quadratic memory
            expansion cost.
          </p>
        </div>

        <div
          className={`rounded-md border p-3 ${
            location === "storage"
              ? "border-[#A86D10] bg-[#FDF5E6]"
              : "border-[#DCD8CC] bg-[#FFFFFF]"
          }`}
        >
          <div className="font-mono font-bold text-[#A86D10]">
            storage (On-Chain Disk)
          </div>
          <div className="mt-1 font-mono text-base font-bold text-[#1A1A1D]">
            {storageGas.toLocaleString()} gas
          </div>
          <p className="mt-1 text-[11px] text-[#48484F]">
            Cold SLOAD costs ~2,100 gas per slot read. Persists permanently across
            transactions.
          </p>
        </div>
      </div>

      <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#48484F]">
        Active selection:{" "}
        <code className="font-mono font-semibold text-[#3F56BA]">{location}</code>{" "}
        · Estimated gas:{" "}
        <strong className="font-mono text-[#1A1A1D]">
          {currentGas.toLocaleString()}
        </strong>
      </div>
    </div>
  );
}

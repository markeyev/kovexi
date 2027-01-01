"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Layers } from "lucide-react";
import { parseToolParams, syncToolParamsToUrl } from "@/lib/tools/urlState";

const STORAGE_URL_DEFAULTS = { packed: "0" };

interface FieldItem {
  id: string;
  name: string;
  type: string;
  bytes: number;
  color: string;
}

const DEFAULT_FIELDS: FieldItem[] = [
  { id: "a", name: "amountA", type: "uint128", bytes: 16, color: "bg-[#627EEA] text-white" },
  { id: "b", name: "totalId", type: "uint256", bytes: 32, color: "bg-[#1A1A1D] text-[#FAF9F5]" },
  { id: "c", name: "amountB", type: "uint128", bytes: 16, color: "bg-[#17827C] text-white" },
  { id: "d", name: "owner", type: "address", bytes: 20, color: "bg-[#A86D10] text-white" },
  { id: "e", name: "active", type: "bool", bytes: 1, color: "bg-[#B83232] text-white" },
];

export function StorageSlotVisualizer() {
  const [packedMode, setPackedMode] = useState(false);

  useEffect(() => {
    if (!window.location.pathname.startsWith("/tools/")) return;
    const parsed = parseToolParams(window.location.search, STORAGE_URL_DEFAULTS);
    if (parsed.packed === "1") {
      const id = window.requestAnimationFrame(() => setPackedMode(true));
      return () => window.cancelAnimationFrame(id);
    }
  }, []);

  const updatePackedMode = (next: boolean) => {
    setPackedMode(next);
    if (window.location.pathname.startsWith("/tools/")) {
      syncToolParamsToUrl({ packed: next ? "1" : "0" }, STORAGE_URL_DEFAULTS);
    }
  };

  const slots = useMemo(() => {
    const result: { index: number; items: FieldItem[]; usedBytes: number }[] = [];

    if (!packedMode) {
      let current: FieldItem[] = [];
      let used = 0;
      for (const f of DEFAULT_FIELDS) {
        if (used + f.bytes > 32) {
          result.push({ index: result.length, items: current, usedBytes: used });
          current = [f];
          used = f.bytes;
        } else {
          current.push(f);
          used += f.bytes;
        }
      }
      if (current.length > 0) {
        result.push({ index: result.length, items: current, usedBytes: used });
      }
      return result;
    }

    const sorted = [...DEFAULT_FIELDS].sort((x, y) => y.bytes - x.bytes);
    for (const f of sorted) {
      const target = result.find((s) => s.usedBytes + f.bytes <= 32);
      if (target) {
        target.items.push(f);
        target.usedBytes += f.bytes;
      } else {
        result.push({ index: result.length, items: [f], usedBytes: f.bytes });
      }
    }
    return result;
  }, [packedMode]);

  const coldWriteGas = slots.length * 20000;

  return (
    <div
      className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-4"
      data-testid="storage-slot-visualizer"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#3F56BA]" />
          <h3 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
            Interactive 32-Byte Storage Slot Visualizer
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => updatePackedMode(false)}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
              !packedMode
                ? "border-[#B83232] bg-[#FDECEC] text-[#B83232]"
                : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F]"
            }`}
          >
            Naive Layout
          </button>
          <button
            type="button"
            onClick={() => updatePackedMode(true)}
            data-testid="toggle-packed-btn"
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
              packedMode
                ? "border-[#17827C] bg-[#E6F5F4] text-[#11635E]"
                : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F]"
            }`}
          >
            Packed Struct
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {slots.map((slot) => (
          <div key={slot.index} className="space-y-1">
            <div className="flex justify-between text-[11px] font-mono text-[#76767E]">
              <span>Slot #{slot.index}</span>
              <span>{slot.usedBytes} / 32 bytes used</span>
            </div>
            <div className="flex h-9 w-full overflow-hidden rounded-md border border-[#C2BCB0] bg-[#FFFFFF]">
              {slot.items.map((item) => (
                <div
                  key={item.id}
                  style={{ width: `${(item.bytes / 32) * 100}%` }}
                  className={`${item.color} flex items-center justify-center border-r border-white/25 px-1 text-[10px] font-mono font-semibold truncate`}
                  title={`${item.type} ${item.name} (${item.bytes} bytes)`}
                >
                  {item.type} ({item.bytes}B)
                </div>
              ))}
              {slot.usedBytes < 32 && (
                <div
                  style={{ width: `${((32 - slot.usedBytes) / 32) * 100}%` }}
                  className="flex items-center justify-center bg-drafting-grid text-[10px] font-mono text-[#76767E]"
                >
                  {32 - slot.usedBytes}B free
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-3 py-2 text-xs">
        <span className="text-[#48484F]">
          Total Slots Used:{" "}
          <strong className="font-mono text-[#1A1A1D]" data-testid="slot-count">
            {slots.length}
          </strong>
        </span>
        <span className="font-mono font-semibold text-[#A86D10]">
          Cold Write Cost: ~{coldWriteGas.toLocaleString()} gas
        </span>
      </div>
    </div>
  );
}

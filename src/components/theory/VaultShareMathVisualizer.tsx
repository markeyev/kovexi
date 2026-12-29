"use client";

import React, { useState } from "react";
import { ShieldAlert, ShieldCheck, Vault } from "lucide-react";

export function VaultShareMathVisualizer() {
  const [attackerDonate, setAttackerDonate] = useState(1000);
  const [victimDeposit, setVictimDeposit] = useState(500);
  const [virtualSharesEnabled, setVirtualSharesEnabled] = useState(false);

  const attackerInitialDeposit = 1;
  const virtualOffset = virtualSharesEnabled ? 1000 : 0;

  const totalAssets = attackerInitialDeposit + attackerDonate + virtualOffset;
  const totalShares = attackerInitialDeposit + virtualOffset;

  const victimShares = Math.floor((victimDeposit * totalShares) / totalAssets);
  const finalTotalAssets = totalAssets + victimDeposit;
  const finalTotalShares = totalShares + victimShares;

  const attackerRedeemValue = Math.floor(
    (attackerInitialDeposit * finalTotalAssets) / finalTotalShares
  );
  const victimRedeemValue = Math.floor(
    (victimShares * finalTotalAssets) / finalTotalShares
  );
  const attackerNetProfit =
    attackerRedeemValue - (attackerInitialDeposit + attackerDonate);

  return (
    <div
      data-testid="erc4626-math-visualizer"
      className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Vault className="h-4 w-4 text-[#3F56BA]" />
          <h4 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
            ERC-4626 Inflation Attack &amp; Virtual Shares Simulator
          </h4>
        </div>
        <button
          type="button"
          onClick={() => setVirtualSharesEnabled((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-semibold transition ${
            virtualSharesEnabled
              ? "border-[#17827C] bg-[#E6F5F4] text-[#11635E]"
              : "border-[#B83232] bg-[#FDECEC] text-[#B83232]"
          }`}
        >
          {virtualSharesEnabled ? (
            <ShieldCheck className="h-3.5 w-3.5" />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5" />
          )}
          {virtualSharesEnabled
            ? "OZ Virtual Offset ON (+1,000 shares)"
            : "Unprotected Vault (Offset = 0)"}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <label className="space-y-1">
          <span className="text-[#48484F] flex justify-between">
            <span>1. Attacker Direct Donation</span>
            <strong className="font-mono text-[#A86D10]">
              {attackerDonate} USDC
            </strong>
          </span>
          <input
            type="range"
            min={100}
            max={2000}
            step={100}
            value={attackerDonate}
            onChange={(e) => setAttackerDonate(Number(e.target.value))}
            className="w-full accent-[#A86D10]"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[#48484F] flex justify-between">
            <span>2. Victim Subsequent Deposit</span>
            <strong className="font-mono text-[#3F56BA]">
              {victimDeposit} USDC
            </strong>
          </span>
          <input
            type="range"
            min={100}
            max={2000}
            step={50}
            value={victimDeposit}
            onChange={(e) => setVictimDeposit(Number(e.target.value))}
            className="w-full accent-[#627EEA]"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-3">
          <div className="font-mono text-[10px] uppercase text-[#76767E]">
            Shares Minted to Victim
          </div>
          <div className="mt-1 font-mono text-lg font-bold text-[#1A1A1D]">
            {victimShares} shares
          </div>
          <div className="font-mono text-[10px] text-[#76767E]">
            floor({victimDeposit} × {totalShares} / {totalAssets})
          </div>
        </div>

        <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-3">
          <div className="font-mono text-[10px] uppercase text-[#76767E]">
            Victim Can Redeem
          </div>
          <div
            className={`mt-1 font-mono text-lg font-bold ${
              victimShares === 0 ? "text-[#B83232]" : "text-[#17827C]"
            }`}
          >
            {victimRedeemValue} USDC
          </div>
          <div className="text-[11px] text-[#76767E]">
            {victimShares === 0
              ? "Victim rounded down to 0 shares!"
              : "Deposit preserved fairly."}
          </div>
        </div>

        <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-3">
          <div className="font-mono text-[10px] uppercase text-[#76767E]">
            Attacker Net Profit
          </div>
          <div
            className={`mt-1 font-mono text-lg font-bold ${
              attackerNetProfit > 0 ? "text-[#B83232]" : "text-[#17827C]"
            }`}
          >
            {attackerNetProfit > 0
              ? `+${attackerNetProfit} USDC stolen`
              : `${attackerNetProfit} USDC (Unprofitable)`}
          </div>
          <div className="text-[11px] text-[#76767E]">
            Virtual shares absorb rounding dust cleanly.
          </div>
        </div>
      </div>
    </div>
  );
}

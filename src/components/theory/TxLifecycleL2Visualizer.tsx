"use client";

import React, { useState } from "react";
import { ArrowRight, Layers, Network, ShieldAlert, ShieldCheck } from "lucide-react";

interface LifecycleStage {
  id: number;
  title: string;
  tag: string;
  clientRole: string;
  reorgRisk: string;
  riskTone: "amber" | "rose" | "emerald";
  timing: string;
  summary: string;
  prodRule: string;
}

const STAGES: LifecycleStage[] = [
  {
    id: 1,
    title: "1. Wallet Sign (EIP-2718)",
    tag: "Off-Chain",
    clientRole: "Wallet / Signer",
    reorgRisk: "None (not broadcast)",
    riskTone: "amber",
    timing: "Instant",
    summary:
      "The wallet encodes a Type-2 envelope (0x02 || rlp([...])), computes its keccak256 hash, signs with the secp256k1 private key, and locks in nonce + chainId for replay protection.",
    prodRule:
      "Always simulate eth_call / estimateGas before prompting signatures and display decoded EIP-712 fields instead of blind hex.",
  },
  {
    id: 2,
    title: "2. Public Mempool",
    tag: "MEV Window",
    clientRole: "Execution P2P (devp2p)",
    reorgRisk: "Replaceable / Front-runnable",
    riskTone: "rose",
    timing: "0–12+ sec",
    summary:
      "Nodes validate signature, balance, and nonce, then gossip the transaction to peers. Searchers inspect pending swaps, liquidations, and mints to build sandwich or backrun bundles.",
    prodRule:
      "For slippage-sensitive swaps or rescues, set strict amountOutMin + deadline or route through a private RPC/builder relay.",
  },
  {
    id: 3,
    title: "3. Execution Block (latest)",
    tag: "Proposed",
    clientRole: "Execution + Consensus (Engine API)",
    reorgRisk: "Moderate (short reorgs possible)",
    riskTone: "amber",
    timing: "~12 sec (1 slot)",
    summary:
      "The slot's validator requests an execution payload from its Execution Client (Geth/Reth/Nethermind) via the Engine API, wraps it into a Beacon block, and broadcasts it for attestation.",
    prodRule:
      "UI feedback can show 'Confirmed', but never credit irreversible withdrawals or cross-chain mints off a single latest block.",
  },
  {
    id: 4,
    title: "4. Epoch Justified (safe)",
    tag: "Safe Tag",
    clientRole: "Consensus Client (Beacon Chain)",
    reorgRisk: "Low",
    riskTone: "amber",
    timing: "~6.4 min (32 slots)",
    summary:
      "At least 2/3 of staked ETH votes for the epoch boundary checkpoint. A supermajority agrees on the chain head, making accidental forks very unlikely.",
    prodRule:
      "Good threshold for medium-value app actions and off-chain indexing checkpoints while waiting for economic finality.",
  },
  {
    id: 5,
    title: "5. Casper FFG Finalized (finalized)",
    tag: "Final",
    clientRole: "Consensus Client (Gasper)",
    reorgRisk: "Economically irreversible",
    riskTone: "emerald",
    timing: "~12.8 min (2 epochs)",
    summary:
      "Two consecutive justified epochs finalize the earlier checkpoint. Reverting a finalized block would require slashing at least 1/3 of all staked ETH.",
    prodRule:
      "Use finalized block tag for exchange deposits, high-value settlements, and L1↔L2 bridge state roots.",
  },
];

const RISK_STYLES = {
  rose: "border-[#B83232]/35 bg-[#FDECEC] text-[#B83232]",
  amber: "border-[#A86D10]/35 bg-[#FDF5E6] text-[#A86D10]",
  emerald: "border-[#17827C]/35 bg-[#E6F5F4] text-[#11635E]",
};

export function TxLifecycleL2Visualizer() {
  const [tab, setTab] = useState<"lifecycle" | "l2">("lifecycle");
  const [stageIdx, setStageIdx] = useState(0);
  const [calldataBytes, setCalldataBytes] = useState(400);
  const [l1BaseFeeGwei, setL1BaseFeeGwei] = useState(25);
  const [blobBaseFeeGwei, setBlobBaseFeeGwei] = useState(2);

  const stage = STAGES[stageIdx];

  const l1ExecGas = 21_000 + calldataBytes * 16 + 110_000;
  const l1CostEth = (l1ExecGas * l1BaseFeeGwei) / 1e9;
  const compressedBytes = Math.round(calldataBytes * 0.6);
  const optBlobGas = compressedBytes * 1;
  const optL2ExecEth = (110_000 * 0.05) / 1e9;
  const optDataEth = (optBlobGas * blobBaseFeeGwei) / 1e9;
  const optFixedPostEth = (150 * l1BaseFeeGwei) / 1e9;
  const optTotalEth = optL2ExecEth + optDataEth + optFixedPostEth;
  const zkProofAmortizedEth = (600 * l1BaseFeeGwei) / 1e9;
  const zkTotalEth = optL2ExecEth + optDataEth + zkProofAmortizedEth;

  const optSavingsPct =
    l1CostEth > 0 ? Math.max(0, Math.round((1 - optTotalEth / l1CostEth) * 100)) : 0;
  const zkSavingsPct =
    l1CostEth > 0 ? Math.max(0, Math.round((1 - zkTotalEth / l1CostEth) * 100)) : 0;

  return (
    <div
      data-testid="tx-lifecycle-visualizer"
      className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-[#3F56BA]" />
          <h4 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
            Transaction Lifecycle &amp; L2 Blob Cost Simulator
          </h4>
        </div>
        <div className="inline-flex rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setTab("lifecycle")}
            className={`rounded px-2.5 py-1 font-medium transition ${
              tab === "lifecycle"
                ? "bg-[#EEF1FD] text-[#3F56BA]"
                : "text-[#48484F] hover:text-[#1A1A1D]"
            }`}
          >
            Transaction &amp; Finality
          </button>
          <button
            type="button"
            onClick={() => setTab("l2")}
            className={`rounded px-2.5 py-1 font-medium transition ${
              tab === "l2"
                ? "bg-[#EEF1FD] text-[#3F56BA]"
                : "text-[#48484F] hover:text-[#1A1A1D]"
            }`}
          >
            L1 vs. Rollup Economics
          </button>
        </div>
      </div>

      {tab === "lifecycle" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {STAGES.map((s, idx) => (
              <React.Fragment key={s.id}>
                <button
                  type="button"
                  onClick={() => setStageIdx(idx)}
                  className={`rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition ${
                    stageIdx === idx
                      ? "border-[#1A1A1D] bg-[#1A1A1D] text-[#FAF9F5]"
                      : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F] hover:text-[#1A1A1D]"
                  }`}
                >
                  {s.id}. {s.tag}
                </button>
                {idx < STAGES.length - 1 && (
                  <ArrowRight className="h-3 w-3 text-[#A0A0A8] shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-editorial text-lg font-semibold text-[#1A1A1D]">
                {stage.title}
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-semibold">
                <span className="rounded-sm border border-[#DCD8CC] bg-[#F2F0E8] px-2 py-0.5 text-[#48484F]">
                  {stage.clientRole}
                </span>
                <span className="rounded-sm border border-[#627EEA]/35 bg-[#EEF1FD] px-2 py-0.5 text-[#3F56BA]">
                  {stage.timing}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 ${
                    RISK_STYLES[stage.riskTone]
                  }`}
                >
                  {stage.riskTone === "emerald" ? (
                    <ShieldCheck className="h-3 w-3" />
                  ) : (
                    <ShieldAlert className="h-3 w-3" />
                  )}
                  {stage.reorgRisk}
                </span>
              </div>
            </div>
            <p className="text-xs text-[#48484F] leading-relaxed">
              {stage.summary}
            </p>
            <div className="rounded-md border border-[#17827C]/30 bg-[#E6F5F4] px-3 py-2 text-xs text-[#11635E]">
              <strong>Production Rule:</strong> {stage.prodRule}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-3 space-y-2">
              <div className="flex justify-between text-[#48484F]">
                <span>Tx Calldata</span>
                <span className="font-mono font-semibold text-[#3F56BA]">
                  {calldataBytes} B
                </span>
              </div>
              <input
                type="range"
                min={100}
                max={2000}
                step={50}
                value={calldataBytes}
                onChange={(e) => setCalldataBytes(Number(e.target.value))}
                className="w-full accent-[#627EEA]"
              />
            </label>

            <label className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-3 space-y-2">
              <div className="flex justify-between text-[#48484F]">
                <span>L1 Base Fee</span>
                <span className="font-mono font-semibold text-[#A86D10]">
                  {l1BaseFeeGwei} Gwei
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={120}
                step={1}
                value={l1BaseFeeGwei}
                onChange={(e) => setL1BaseFeeGwei(Number(e.target.value))}
                className="w-full accent-[#A86D10]"
              />
            </label>

            <label className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-3 space-y-2">
              <div className="flex justify-between text-[#48484F]">
                <span>EIP-4844 Blob Fee</span>
                <span className="font-mono font-semibold text-[#3F56BA]">
                  {blobBaseFeeGwei} Gwei
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={60}
                step={1}
                value={blobBaseFeeGwei}
                onChange={(e) => setBlobBaseFeeGwei(Number(e.target.value))}
                className="w-full accent-[#627EEA]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#48484F]">
                <Layers className="h-3.5 w-3.5 text-[#76767E]" />
                Ethereum L1
              </div>
              <div className="font-mono text-lg font-bold text-[#1A1A1D]">
                {l1CostEth.toFixed(6)} ETH
              </div>
              <div className="text-[11px] text-[#76767E]">
                ~{l1ExecGas.toLocaleString()} gas · ~12.8 min finality
              </div>
            </div>

            <div className="rounded-md border border-[#627EEA]/40 bg-[#EEF1FD] p-4 space-y-1.5">
              <div className="flex items-center justify-between font-semibold text-[#3F56BA]">
                <span>Optimistic Rollup</span>
                <span className="rounded-sm bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[10px]">
                  -{optSavingsPct}%
                </span>
              </div>
              <div className="font-mono text-lg font-bold text-[#1A1A1D]">
                {optTotalEth.toFixed(6)} ETH
              </div>
              <div className="text-[11px] text-[#48484F]">
                Blob DA ({compressedBytes}B compressed) · 7-day challenge window
              </div>
            </div>

            <div className="rounded-md border border-[#17827C]/40 bg-[#E6F5F4] p-4 space-y-1.5">
              <div className="flex items-center justify-between font-semibold text-[#11635E]">
                <span>ZK-Rollup</span>
                <span className="rounded-sm bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[10px]">
                  -{zkSavingsPct}%
                </span>
              </div>
              <div className="font-mono text-lg font-bold text-[#1A1A1D]">
                {zkTotalEth.toFixed(6)} ETH
              </div>
              <div className="text-[11px] text-[#48484F]">
                Blob DA + amortized ZK proof verification · Minutes to L1 finality
              </div>
            </div>
          </div>
          <p className="text-[11px] text-[#76767E]">
            Educational fee model assuming ~110k exec gas, ~40% batch compression, and ~500 txs/batch.
          </p>
        </div>
      )}
    </div>
  );
}

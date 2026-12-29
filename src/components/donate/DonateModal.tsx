"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  HeartHandshake,
  Loader2,
  Wallet,
  X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  createPublicClient,
  createWalletClient,
  custom,
  isAddress,
  parseEther,
} from "viem";
import { arbitrum, base, mainnet, optimism } from "viem/chains";
import { usePlatform } from "@/context/PlatformContext";

const DONATION_CHAINS = [
  { id: "mainnet", label: "Ethereum", chain: mainnet, explorer: "https://etherscan.io/tx/" },
  { id: "base", label: "Base", chain: base, explorer: "https://basescan.org/tx/" },
  { id: "arbitrum", label: "Arbitrum", chain: arbitrum, explorer: "https://arbiscan.io/tx/" },
  { id: "optimism", label: "Optimism", chain: optimism, explorer: "https://optimistic.etherscan.io/tx/" },
] as const;

const PRESET_AMOUNTS = ["0.005", "0.01", "0.05", "0.1"];

export function DonateModal() {
  const { donateOpen, setDonateOpen, recordDonation } = usePlatform();
  const [amountEth, setAmountEth] = useState("0.01");
  const [selectedChainId, setSelectedChainId] = useState<string>("base");
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "signing" | "pending" | "confirmed" | "error"
  >("idle");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!donateOpen) return null;

  const configuredAddress =
    process.env.NEXT_PUBLIC_DONATION_WALLET_ADDRESS?.trim() ?? "";
  const configuredEns = process.env.NEXT_PUBLIC_DONATION_WALLET_ENS?.trim() ?? "";
  const hasValidRecipient = isAddress(configuredAddress);
  const displayAddress = hasValidRecipient
    ? configuredAddress
    : "0x0000000000000000000000000000000000000000";

  const activeNet =
    DONATION_CHAINS.find((c) => c.id === selectedChainId) ?? DONATION_CHAINS[0];

  const handleCopy = () => {
    if (!hasValidRecipient) return;
    navigator.clipboard?.writeText(configuredAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendDonation = async () => {
    if (!hasValidRecipient) return;
    setErrorMsg(null);
    setTxHash(null);

    const eth = (window as unknown as { ethereum?: unknown }).ethereum;
    if (!eth) {
      setStatus("error");
      setErrorMsg("No wallet extension found. Copy the address or scan QR instead.");
      return;
    }

    let valueWei: bigint;
    try {
      valueWei = parseEther(amountEth || "0");
      if (valueWei <= 0n) throw new Error("Amount must be greater than 0");
    } catch {
      setStatus("error");
      setErrorMsg("Enter a valid positive ETH amount.");
      return;
    }

    try {
      setStatus("signing");
      const walletClient = createWalletClient({
        chain: activeNet.chain,
        transport: custom(eth as Parameters<typeof custom>[0]),
      });
      const publicClient = createPublicClient({
        chain: activeNet.chain,
        transport: custom(eth as Parameters<typeof custom>[0]),
      });

      const [sender] = await walletClient.requestAddresses();
      try {
        await walletClient.switchChain({ id: activeNet.chain.id });
      } catch {
        // Wallet may prompt or already be connected
      }

      const hash = await walletClient.sendTransaction({
        account: sender,
        to: configuredAddress as `0x${string}`,
        value: valueWei,
      });

      setTxHash(hash);
      setStatus("pending");
      await publicClient.waitForTransactionReceipt({ hash });
      setStatus("confirmed");
      recordDonation({
        txHash: hash,
        amountEth,
        chainName: activeNet.label,
        chainId: activeNet.chain.id,
        timestamp: Date.now(),
      });
    } catch (err) {
      setStatus("error");
      setErrorMsg(
        err instanceof Error ? err.message : "Transaction cancelled or failed"
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1A1D]/55 p-4 backdrop-blur-xs"
      data-testid="donate-modal"
    >
      <div className="relative w-full max-w-lg rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 shadow-2xl">
        <button
          type="button"
          onClick={() => setDonateOpen(false)}
          aria-label="Close donation modal"
          className="absolute right-4 top-4 rounded-md border border-transparent p-1 text-[#76767E] hover:border-[#DCD8CC] hover:bg-[#F2F0E8] hover:text-[#1A1A1D]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#627EEA]/35 bg-[#EEF1FD] text-[#3F56BA]">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#1A1A1D]">
              Support Kovexi with ETH
            </h2>
            <p className="text-xs text-[#48484F]">
              100% goes to open smart contract education &amp; unlocks the cosmetic Protocol Patron crest (0 XP — rankings remain skill-only).
            </p>
          </div>
        </div>

        {!hasValidRecipient && (
          <div className="mb-4 flex items-start gap-2 rounded-md border border-[#A86D10]/35 bg-[#FDF5E6] p-3 text-xs text-[#7C4F08]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#A86D10]" />
            <div>
              <strong>Project Wallet Pending Configuration:</strong> Set{" "}
              <code className="font-mono text-[#1A1A1D]">
                NEXT_PUBLIC_DONATION_WALLET_ADDRESS
              </code>{" "}
              in <code className="font-mono text-[#1A1A1D]">.env.local</code> before
              enabling live transfers.
            </div>
          </div>
        )}

        {/* Network Selector */}
        <div className="mb-4">
          <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#76767E] mb-1.5">
            Select Network
          </label>
          <div className="flex flex-wrap gap-1.5">
            {DONATION_CHAINS.map((net) => (
              <button
                key={net.id}
                type="button"
                onClick={() => setSelectedChainId(net.id)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  selectedChainId === net.id
                    ? "border-[#627EEA] bg-[#EEF1FD] text-[#3F56BA]"
                    : "border-[#DCD8CC] bg-[#FAF9F5] text-[#48484F] hover:border-[#C2BCB0] hover:text-[#1A1A1D]"
                }`}
              >
                {net.label}
              </button>
            ))}
          </div>
        </div>

        {/* Amount Presets */}
        <div className="mb-4">
          <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#76767E] mb-1.5">
            Amount (ETH)
          </label>
          <div className="grid grid-cols-4 gap-2 mb-2">
            {PRESET_AMOUNTS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmountEth(preset)}
                className={`rounded-md border py-1.5 text-xs font-mono font-semibold transition ${
                  amountEth === preset
                    ? "border-[#1A1A1D] bg-[#1A1A1D] text-[#FAF9F5]"
                    : "border-[#DCD8CC] bg-[#FAF9F5] text-[#1A1A1D] hover:border-[#C2BCB0]"
                }`}
              >
                {preset} ETH
              </button>
            ))}
          </div>
          <input
            type="text"
            value={amountEth}
            onChange={(e) => setAmountEth(e.target.value)}
            aria-label="Custom ETH amount"
            className="w-full rounded-md border border-[#C2BCB0] bg-[#FAF9F5] px-3 py-2 text-sm font-mono text-[#1A1A1D] focus:border-[#627EEA] focus:bg-[#FFFFFF] focus:outline-none"
          />
        </div>

        {/* Recipient Address & QR */}
        <div className="mb-4 flex items-center gap-4 rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3">
          <div className="rounded border border-[#DCD8CC] bg-[#FFFFFF] p-1.5 shrink-0">
            <QRCodeSVG value={`ethereum:${displayAddress}`} size={72} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#76767E]">
              Project Treasury {configuredEns ? `(${configuredEns})` : ""}
            </div>
            <div className="mt-0.5 truncate font-mono text-xs text-[#1A1A1D]">
              {hasValidRecipient ? configuredAddress : "Not yet configured"}
            </div>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!hasValidRecipient}
              className="mt-2 inline-flex items-center gap-1 rounded border border-[#C2BCB0] bg-[#FFFFFF] px-2 py-1 text-[11px] font-medium text-[#1A1A1D] hover:bg-[#F2F0E8] disabled:opacity-40"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-[#17827C]" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy Address
                </>
              )}
            </button>
          </div>
        </div>

        {status === "error" && errorMsg && (
          <div className="mb-3 rounded-md border border-[#B83232]/30 bg-[#FDECEC] p-2.5 text-xs text-[#B83232]">
            {errorMsg}
          </div>
        )}

        {status === "confirmed" && txHash && (
          <div className="mb-3 flex items-center justify-between rounded-md border border-[#17827C]/35 bg-[#E6F5F4] p-3 text-xs text-[#11635E]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-[#17827C]" />
              Thank you! Donation confirmed.
            </span>
            <a
              href={`${activeNet.explorer}${txHash}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#3F56BA] hover:underline"
            >
              Explorer <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        <p className="mb-3 text-[11px] text-[#76767E] leading-relaxed text-center">
          Voluntary, irreversible, and non-refundable gift (0 XP).{" "}
          <Link href="/terms#donations" onClick={() => setDonateOpen(false)} className="text-[#3F56BA] underline">
            Donation terms
          </Link>
          .
        </p>

        <button
          type="button"
          onClick={handleSendDonation}
          disabled={!hasValidRecipient || status === "signing" || status === "pending"}
          className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#627EEA] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4A63C9] disabled:opacity-40"
        >
          {status === "signing" || status === "pending" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {status === "signing" ? "Confirm in Wallet..." : "Confirming On-Chain..."}
            </>
          ) : (
            <>
              <Wallet className="h-4 w-4" />
              Send {amountEth} ETH on {activeNet.label}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

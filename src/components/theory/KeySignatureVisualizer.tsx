"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  getAddress,
  hashMessage,
  keccak256,
  parseSignature,
  recoverMessageAddress,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

const DEMO_KEYS: Array<{ label: string; key: `0x${string}` }> = [
  {
    label: "Demo Key #1",
    key: "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", // gitleaks:allow
  },
  {
    label: "Demo Key #2",
    key: "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d", // gitleaks:allow
  },
];

const SECP256K1_HALF_N = BigInt(
  "0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0"
);

function generateRandomDemoKey(): `0x${string}` {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  bytes[0] = (bytes[0] & 0x7f) || 0x01;
  return `0x${Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")}`;
}

export function KeySignatureVisualizer() {
  const [privateKey, setPrivateKey] = useState<`0x${string}`>(DEMO_KEYS[0].key);
  const [message, setMessage] = useState("Authorize Kovexi Lab #1");
  const [tampered, setTampered] = useState(false);
  const [signature, setSignature] = useState<`0x${string}` | null>(null);
  const [recovered, setRecovered] = useState<string | null>(null);
  const [isSigning, setIsSigning] = useState(false);

  const derived = useMemo(() => {
    const account = privateKeyToAccount(privateKey);
    const pubKey64 = `0x${account.publicKey.slice(4)}` as `0x${string}`;
    const pubKeyHash = keccak256(pubKey64);
    const last20Bytes = `0x${pubKeyHash.slice(-40)}` as `0x${string}`;
    const checksumAddress = getAddress(last20Bytes);
    const digest = hashMessage(message);
    return { account, pubKey64, pubKeyHash, last20Bytes, checksumAddress, digest };
  }, [privateKey, message]);

  const parsedSig = useMemo(() => {
    if (!signature) return null;
    const p = parseSignature(signature);
    const isLowS = BigInt(p.s) <= SECP256K1_HALF_N;
    return { ...p, isLowS };
  }, [signature]);

  const effectiveVerifyMessage = useMemo(() => {
    if (!tampered) return message;
    if (message.length === 0) return "!";
    const lastChar = message[message.length - 1];
    const replacement = lastChar === "!" ? "?" : "!";
    return `${message.slice(0, -1)}${replacement}`;
  }, [message, tampered]);

  const handleSign = async () => {
    setIsSigning(true);
    setTampered(false);
    try {
      const sig = await derived.account.signMessage({ message });
      setSignature(sig);
      const rec = await recoverMessageAddress({ message, signature: sig });
      setRecovered(rec);
    } finally {
      setIsSigning(false);
    }
  };

  useEffect(() => {
    if (!signature) return;
    let cancelled = false;
    recoverMessageAddress({
      message: effectiveVerifyMessage,
      signature,
    })
      .then((addr) => {
        if (!cancelled) setRecovered(addr);
      })
      .catch(() => {
        if (!cancelled) setRecovered(null);
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveVerifyMessage, signature]);

  const matchesSigner =
    recovered !== null &&
    recovered.toLowerCase() === derived.checksumAddress.toLowerCase();

  return (
    <div
      data-testid="key-signature-visualizer"
      className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-4 sm:p-5 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#3F56BA]" />
          <h4 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
            Interactive Key Derivation &amp; ECDSA Signature Lab
          </h4>
        </div>
        <span className="inline-flex items-center gap-1 rounded-sm border border-[#A86D10]/35 bg-[#FDF5E6] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#A86D10]">
          <AlertTriangle className="h-3 w-3" />
          Ephemeral Demo Keys Only — Never Fund
        </span>
      </div>

      {/* Private Key Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {DEMO_KEYS.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => {
              setPrivateKey(item.key);
              setSignature(null);
              setRecovered(null);
              setTampered(false);
            }}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
              privateKey === item.key
                ? "border-[#627EEA] bg-[#EEF1FD] text-[#3F56BA]"
                : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F] hover:text-[#1A1A1D]"
            }`}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setPrivateKey(generateRandomDemoKey());
            setSignature(null);
            setRecovered(null);
            setTampered(false);
          }}
          className="inline-flex items-center gap-1 rounded-md border border-[#C2BCB0] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#1A1A1D] hover:bg-[#F2F0E8]"
        >
          <RefreshCw className="h-3 w-3" />
          Randomize Key
        </button>
      </div>

      {/* Derivation Pipeline (Carbon Obsidian Hex Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] font-mono">
        <div className="rounded-md border border-[#B83232]/40 bg-[#141416] p-3 space-y-1">
          <div className="font-sans text-[10px] font-bold uppercase tracking-wider text-[#F28B82]">
            1. Private Key (32 bytes · secp256k1 scalar)
          </div>
          <div className="break-all text-[#FAD2CF]">{privateKey}</div>
        </div>

        <div className="rounded-md border border-[#2C2C32] bg-[#141416] p-3 space-y-1">
          <div className="font-sans text-[10px] font-bold uppercase tracking-wider text-[#9E9EA8]">
            2. Uncompressed Public Key (64B, no 0x04 prefix)
          </div>
          <div className="break-all text-[#E4E4E7]">{derived.pubKey64}</div>
        </div>

        <div className="rounded-md border border-[#2C2C32] bg-[#141416] p-3 space-y-1">
          <div className="font-sans text-[10px] font-bold uppercase tracking-wider text-[#9E9EA8]">
            3. keccak256(pubKey64) (32 bytes)
          </div>
          <div className="break-all text-[#E4E4E7]">{derived.pubKeyHash}</div>
        </div>

        <div className="rounded-md border border-[#17827C]/50 bg-[#141416] p-3 space-y-1">
          <div className="font-sans text-[10px] font-bold uppercase tracking-wider text-[#4FD1C5]">
            4. Last 20 Bytes → EIP-55 Checksum Address
          </div>
          <div className="text-[#9E9EA8]">raw: {derived.last20Bytes}</div>
          <div className="text-xs font-bold text-[#4FD1C5] break-all">
            {derived.checksumAddress}
          </div>
        </div>
      </div>

      {/* Message Signing & Verification */}
      <div className="rounded-md border border-[#DCD8CC] bg-[#FFFFFF] p-4 space-y-3">
        <div className="text-xs font-bold text-[#1A1A1D]">
          Sign &amp; Verify (EIP-191 Personal Sign)
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              setSignature(null);
              setRecovered(null);
              setTampered(false);
            }}
            className="flex-1 rounded-md border border-[#C2BCB0] bg-[#FAF9F5] px-3 py-1.5 text-xs font-mono text-[#1A1A1D] focus:border-[#627EEA] focus:outline-none"
            placeholder="Enter message to sign..."
          />
          <button
            type="button"
            onClick={handleSign}
            disabled={isSigning}
            data-testid="sign-message-btn"
            className="shrink-0 rounded-md bg-[#1A1A1D] px-4 py-1.5 text-xs font-semibold text-[#FAF9F5] hover:bg-[#33333A] disabled:opacity-50"
          >
            {isSigning ? "Signing..." : "Sign Message (EIP-191)"}
          </button>
          <button
            type="button"
            onClick={() => setTampered((t) => !t)}
            disabled={!signature}
            data-testid="tamper-message-btn"
            className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-40 ${
              tampered
                ? "border-[#B83232] bg-[#FDECEC] text-[#B83232]"
                : "border-[#C2BCB0] bg-[#FAF9F5] text-[#48484F] hover:border-[#A86D10] hover:text-[#A86D10]"
            }`}
          >
            {tampered ? "Restore Message" : "Tamper 1 Character"}
          </button>
        </div>

        <div className="text-[11px] font-mono text-[#76767E] break-all">
          EIP-191 Digest:{" "}
          <span className="text-[#1A1A1D]">{derived.digest}</span>
        </div>

        {parsedSig && (
          <div className="space-y-3 border-t border-[#E6E2D6] pt-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] font-mono">
              <div className="rounded-md border border-[#2C2C32] bg-[#141416] p-2.5">
                <div className="font-sans text-[10px] uppercase text-[#9E9EA8]">
                  r (32 bytes)
                </div>
                <div className="break-all text-[#8EA4FF]">{parsedSig.r}</div>
              </div>
              <div className="rounded-md border border-[#2C2C32] bg-[#141416] p-2.5">
                <div className="font-sans text-[10px] uppercase text-[#9E9EA8] flex items-center justify-between">
                  <span>s (32 bytes)</span>
                  <span
                    className={
                      parsedSig.isLowS ? "text-[#4FD1C5]" : "text-[#F28B82]"
                    }
                  >
                    {parsedSig.isLowS ? "EIP-2 Low-s ✓" : "High-s ✗"}
                  </span>
                </div>
                <div className="break-all text-[#C4B5FD]">{parsedSig.s}</div>
              </div>
              <div className="rounded-md border border-[#2C2C32] bg-[#141416] p-2.5">
                <div className="font-sans text-[10px] uppercase text-[#9E9EA8]">
                  v / yParity
                </div>
                <div className="text-[#F6C343]">
                  v = {parsedSig.v?.toString() ?? "?"} · yParity ={" "}
                  {parsedSig.yParity}
                </div>
                <div className="mt-1 font-sans text-[10px] text-[#9E9EA8]">
                  Selects which of the 2 secp256k1 curve points matches r.
                </div>
              </div>
            </div>

            <div
              data-testid="ecrecover-result"
              className={`rounded-md border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                matchesSigner
                  ? "border-[#17827C]/40 bg-[#E6F5F4] text-[#11635E]"
                  : "border-[#B83232]/40 bg-[#FDECEC] text-[#8E2323]"
              }`}
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-bold">
                  {matchesSigner ? (
                    <>
                      <ShieldCheck className="h-4 w-4 text-[#17827C]" />
                      ecrecover Match — Authentic Signature
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-4 w-4 text-[#B83232]" />
                      ecrecover Mismatch — Tampered Message!
                    </>
                  )}
                </div>
                <div className="font-mono text-[11px] break-all">
                  Verified message: &ldquo;{effectiveVerifyMessage}&rdquo;
                </div>
                <div className="font-mono text-[11px] break-all">
                  Recovered address: <strong>{recovered}</strong>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-1 rounded-sm border border-current/35 bg-[#FFFFFF]/70 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                {matchesSigner ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" /> Valid
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3 w-3" /> Forged / Altered
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

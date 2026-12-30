"use client";

import React from "react";
import { AbiEncoderVisualizer } from "@/components/theory/AbiEncoderVisualizer";
import { CalldataMemoryVisualizer } from "@/components/theory/CalldataMemoryVisualizer";
import { GasCalculator } from "@/components/theory/GasCalculator";
import { KeySignatureVisualizer } from "@/components/theory/KeySignatureVisualizer";
import { ProxyCollisionVisualizer } from "@/components/theory/ProxyCollisionVisualizer";
import { ReentrancyVisualizer } from "@/components/theory/ReentrancyVisualizer";
import { StorageSlotVisualizer } from "@/components/theory/StorageSlotVisualizer";
import { TxLifecycleL2Visualizer } from "@/components/theory/TxLifecycleL2Visualizer";
import { VaultShareMathVisualizer } from "@/components/theory/VaultShareMathVisualizer";

export function ToolRenderer({ toolId }: { toolId: string }) {
  switch (toolId) {
    case "evm-storage-packer":
      return <StorageSlotVisualizer />;
    case "abi-calldata-encoder":
      return <AbiEncoderVisualizer />;
    case "ecdsa-signature-verifier":
      return <KeySignatureVisualizer />;
    case "eip1559-gas-calculator":
      return <GasCalculator />;
    case "reentrancy-simulator":
      return <ReentrancyVisualizer />;
    case "proxy-storage-collision":
      return <ProxyCollisionVisualizer />;
    case "calldata-vs-memory":
      return <CalldataMemoryVisualizer />;
    case "tx-lifecycle-l2":
      return <TxLifecycleL2Visualizer />;
    case "erc4626-vault-math":
      return <VaultShareMathVisualizer />;
    default:
      return null;
  }
}

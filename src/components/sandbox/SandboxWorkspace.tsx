"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FilePlus2,
  Flame,
  Play,
  RefreshCw,
  Rocket,
  Send,
  Terminal,
  Trash2,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  createPublicClient,
  createWalletClient,
  custom,
  formatEther,
  parseEther,
  parseGwei,
  type Abi,
} from "viem";
import { baseSepolia, sepolia } from "viem/chains";
import { compileSolidity } from "@/lib/sandbox/compiler";
import { SANDBOX_ACCOUNTS, SandboxEVM } from "@/lib/sandbox/evm";
import { exportFoundryZip } from "@/lib/sandbox/exporter";
import { SANDBOX_TEMPLATES } from "@/lib/sandbox/templates";
import {
  formatAbiValue,
  parseAbiInputValue,
  placeholderForType,
  type AbiFunctionItem,
} from "@/lib/sandbox/abi-args";
import type {
  CompileResult,
  CompiledContract,
  DeployedInstance,
  EvmAccount,
  TxExecutionResult,
} from "@/lib/sandbox/types";
import { SolidityEditor } from "./SolidityEditor";

interface ConsoleEntry {
  id: string;
  time: string;
  kind: "info" | "success" | "error" | "warn";
  title: string;
  details?: string;
}

export interface SandboxWorkspaceProps {
  initialFiles?: Record<string, string>;
  initialActiveFile?: string;
  onFilesChange?: (files: Record<string, string>, activeFile: string) => void;
  onCompileSuccess?: (result: CompileResult) => void;
  onDeploySuccess?: (
    instance: DeployedInstance,
    result: TxExecutionResult
  ) => void;
  showTemplates?: boolean;
  extraHeaderActions?: React.ReactNode;
}

export function SandboxWorkspace({
  initialFiles,
  initialActiveFile,
  onFilesChange,
  onCompileSuccess,
  onDeploySuccess,
  showTemplates = true,
  extraHeaderActions,
}: SandboxWorkspaceProps) {
  const defaultTemplate = SANDBOX_TEMPLATES[0];
  const [files, setFiles] = useState<Record<string, string>>(
    () => initialFiles ?? defaultTemplate.files
  );
  const [activeFile, setActiveFile] = useState<string>(
    () =>
      initialActiveFile && (initialFiles ?? defaultTemplate.files)[initialActiveFile]
        ? initialActiveFile
        : Object.keys(initialFiles ?? defaultTemplate.files)[0]
  );

  const [accounts, setAccounts] = useState<EvmAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<`0x${string}`>(
    SANDBOX_ACCOUNTS[0].address
  );
  const [blockInfo, setBlockInfo] = useState<{ timestamp: bigint; number: bigint }>({
    timestamp: 0n,
    number: 1n,
  });

  const [valueInput, setValueInput] = useState("0");
  const [valueUnit, setValueUnit] = useState<"ETH" | "Gwei" | "Wei">("ETH");

  const [deployTarget, setDeployTarget] = useState<"local" | "sepolia" | "baseSepolia">("local");
  const [isCompiling, setIsCompiling] = useState(false);
  const [compileResult, setCompileResult] = useState<CompileResult | null>(null);
  const [selectedContractIdx, setSelectedContractIdx] = useState(0);
  const [constructorArgs, setConstructorArgs] = useState<Record<number, string>>({});

  const [deployedInstances, setDeployedInstances] = useState<DeployedInstance[]>([]);
  const [fnArgs, setFnArgs] = useState<Record<string, string>>({});
  const [rawEthInputs, setRawEthInputs] = useState<Record<string, string>>({});
  const [instanceBalances, setInstanceBalances] = useState<Record<string, bigint>>({});

  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>(() => [
    {
      id: "init",
      time: "Ready",
      kind: "info",
      title: "Sandbox EVM initialized (Cancun hardfork, 5 pre-funded 100 ETH accounts)",
    },
  ]);

  const [newFilePrompt, setNewFilePrompt] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [rightTab, setRightTab] = useState<"deploy" | "console">("deploy");
  const [mobileTab, setMobileTab] = useState<"code" | "deploy" | "console">("code");

  const evmRef = useRef<SandboxEVM | null>(null);
  const getEvm = useCallback(() => {
    if (!evmRef.current) {
      evmRef.current = new SandboxEVM();
    }
    return evmRef.current;
  }, []);

  const logConsole = useCallback(
    (kind: ConsoleEntry["kind"], title: string, details?: string) => {
      setConsoleEntries((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          time: new Date().toLocaleTimeString(),
          kind,
          title,
          details,
        },
        ...prev.slice(0, 80),
      ]);
    },
    []
  );

  const refreshEvmState = useCallback(async () => {
    const evm = getEvm();
    const accs = await evm.getAccounts();
    setAccounts(accs);
    setBlockInfo(evm.getBlockInfo());
    const nextBals: Record<string, bigint> = {};
    for (const inst of deployedInstances) {
      if (!inst.isTestnet) {
        nextBals[inst.address] = await evm.getBalance(inst.address);
      }
    }
    setInstanceBalances(nextBals);
  }, [deployedInstances, getEvm]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void refreshEvmState();
    });
    return () => {
      active = false;
    };
  }, [refreshEvmState]);

  const updateFiles = (nextFiles: Record<string, string>, nextActive = activeFile) => {
    setFiles(nextFiles);
    setActiveFile(nextActive);
    onFilesChange?.(nextFiles, nextActive);
  };

  const getValueWei = (): bigint => {
    const trimmed = valueInput.trim() || "0";
    try {
      if (valueUnit === "ETH") return parseEther(trimmed);
      if (valueUnit === "Gwei") return parseGwei(trimmed);
      return BigInt(trimmed);
    } catch {
      return 0n;
    }
  };

  const handleCompile = async () => {
    setIsCompiling(true);
    try {
      const res = await compileSolidity(files);
      setCompileResult(res);
      setSelectedContractIdx(0);
      setConstructorArgs({});
      if (res.success) {
        logConsole(
          "success",
          `Compiled ${res.contracts.length} contract(s) in ${res.compileTimeMs}ms`,
          res.contracts
            .map((c) => `${c.name} (${c.bytecodeSizeBytes} / 24576 bytes)`)
            .join(", ")
        );
        onCompileSuccess?.(res);
      } else {
        logConsole(
          "error",
          `Compilation failed with ${res.errors.length} error(s)`,
          res.errors.map((e) => `${e.file}:${e.line}: ${e.message}`).join("\n")
        );
      }
    } catch (err) {
      logConsole(
        "error",
        "Compiler exception",
        err instanceof Error ? err.message : String(err)
      );
    } finally {
      setIsCompiling(false);
    }
  };

  const selectedContract: CompiledContract | undefined =
    compileResult?.contracts[selectedContractIdx];

  const constructorItem = useMemo(() => {
    if (!selectedContract) return undefined;
    return (selectedContract.abi as unknown as AbiFunctionItem[]).find(
      (item) => item.type === "constructor"
    );
  }, [selectedContract]);

  const handleDeploy = async () => {
    if (!selectedContract) return;
    const args: unknown[] = [];
    try {
      const inputs = constructorItem?.inputs ?? [];
      for (let i = 0; i < inputs.length; i++) {
        args.push(parseAbiInputValue(constructorArgs[i] ?? "", inputs[i].type));
      }
    } catch (err) {
      logConsole(
        "error",
        "Invalid constructor arguments",
        err instanceof Error ? err.message : String(err)
      );
      return;
    }

    if (deployTarget !== "local") {
      // Deploy via Injected Wallet to Sepolia or Base Sepolia
      const eth = (window as unknown as { ethereum?: unknown }).ethereum;
      if (!eth) {
        logConsole(
          "error",
          "No EIP-1193 wallet detected",
          "Install MetaMask or Rabby to deploy directly to a live testnet."
        );
        return;
      }
      const chain = deployTarget === "sepolia" ? sepolia : baseSepolia;
      try {
        const walletClient = createWalletClient({
          chain,
          transport: custom(eth as Parameters<typeof custom>[0]),
        });
        const publicClient = createPublicClient({
          chain,
          transport: custom(eth as Parameters<typeof custom>[0]),
        });
        const [account] = await walletClient.requestAddresses();
        try {
          await walletClient.switchChain({ id: chain.id });
        } catch {
          // User may already be on chain or wallet handles switch
        }
        const hash = await walletClient.deployContract({
          abi: selectedContract.abi as unknown as Abi,
          bytecode: selectedContract.bytecode,
          args,
          account,
          value: getValueWei(),
        });
        logConsole("info", `Broadcasted deploy tx to ${chain.name}: ${hash}`);
        const receipt = await publicClient.waitForTransactionReceipt({ hash });
        if (receipt.contractAddress) {
          const instance: DeployedInstance = {
            id: `${receipt.contractAddress}-${Date.now()}`,
            contractName: selectedContract.name,
            address: receipt.contractAddress,
            abi: selectedContract.abi,
            deployedAtBlock: receipt.blockNumber,
            deployer: account,
            isTestnet: true,
            chainName: chain.name,
            txHash: hash,
          };
          setDeployedInstances((prev) => [instance, ...prev]);
          logConsole(
            "success",
            `Deployed ${selectedContract.name} to ${chain.name} at ${receipt.contractAddress}`,
            `Tx: ${hash} | Gas: ${receipt.gasUsed.toString()}`
          );
          onDeploySuccess?.(instance, {
            success: true,
            txHash: hash,
            contractAddress: receipt.contractAddress,
            rawReturnData: "0x",
            gasUsed: receipt.gasUsed,
            logs: [],
          });
        }
      } catch (err) {
        logConsole(
          "error",
          "Testnet deployment failed",
          err instanceof Error ? err.message : String(err)
        );
      }
      return;
    }

    // Local In-Browser EVM deploy
    const evm = evmRef.current!;
    const res = await evm.deploy({
      abi: selectedContract.abi,
      bytecode: selectedContract.bytecode,
      args,
      from: selectedAccount,
      valueWei: getValueWei(),
    });

    if (res.success && res.contractAddress) {
      const instance: DeployedInstance = {
        id: `${res.contractAddress}-${Date.now()}`,
        contractName: selectedContract.name,
        address: res.contractAddress,
        abi: selectedContract.abi,
        deployedAtBlock: evm.getBlockInfo().number,
        deployer: selectedAccount,
        txHash: res.txHash,
      };
      setDeployedInstances((prev) => [instance, ...prev]);
      logConsole(
        "success",
        `Deployed ${selectedContract.name} at ${res.contractAddress}`,
        `Gas used: ${res.gasUsed.toString()} | Logs: ${res.logs.length}`
      );
      onDeploySuccess?.(instance, res);
      await refreshEvmState();
    } else {
      logConsole(
        "error",
        `Deploy reverted (${selectedContract.name})`,
        res.revertReason ?? res.error
      );
    }
  };

  const handleCallFunction = async (
    instance: DeployedInstance,
    fn: AbiFunctionItem,
    fnKey: string
  ) => {
    const evm = evmRef.current!;
    const inputs = fn.inputs ?? [];
    const args: unknown[] = [];
    try {
      for (let i = 0; i < inputs.length; i++) {
        args.push(parseAbiInputValue(fnArgs[`${fnKey}:${i}`] ?? "", inputs[i].type));
      }
    } catch (err) {
      logConsole(
        "error",
        `Invalid arguments for ${fn.name}`,
        err instanceof Error ? err.message : String(err)
      );
      return;
    }

    const isRead = fn.stateMutability === "view" || fn.stateMutability === "pure";

    if (instance.isTestnet) {
      const eth = (window as unknown as { ethereum?: unknown }).ethereum;
      if (!eth) return;
      const chain = instance.chainName?.includes("Base") ? baseSepolia : sepolia;
      try {
        const publicClient = createPublicClient({
          chain,
          transport: custom(eth as Parameters<typeof custom>[0]),
        });
        if (isRead) {
          const val = await publicClient.readContract({
            address: instance.address,
            abi: instance.abi as unknown as Abi,
            functionName: fn.name!,
            args,
          });
          logConsole("success", `${instance.contractName}.${fn.name}()`, formatAbiValue(val));
        } else {
          const walletClient = createWalletClient({
            chain,
            transport: custom(eth as Parameters<typeof custom>[0]),
          });
          const [account] = await walletClient.requestAddresses();
          const hash = await walletClient.writeContract({
            address: instance.address,
            abi: instance.abi as unknown as Abi,
            functionName: fn.name!,
            args,
            account,
            value: fn.stateMutability === "payable" ? getValueWei() : 0n,
          });
          logConsole("info", `Sent ${fn.name} tx on ${chain.name}: ${hash}`);
          const receipt = await publicClient.waitForTransactionReceipt({ hash });
          logConsole(
            receipt.status === "success" ? "success" : "error",
            `${fn.name} confirmed on ${chain.name}`,
            `Gas used: ${receipt.gasUsed.toString()}`
          );
        }
      } catch (err) {
        logConsole(
          "error",
          `Testnet call failed (${fn.name})`,
          err instanceof Error ? err.message : String(err)
        );
      }
      return;
    }

    if (isRead) {
      const res = await evm.callView({
        to: instance.address,
        abi: instance.abi,
        functionName: fn.name!,
        args,
        from: selectedAccount,
      });
      if (res.success) {
        logConsole(
          "success",
          `[CALL] ${instance.contractName}.${fn.name}() -> ${formatAbiValue(res.returnValue)}`,
          `Est. execution gas: ${res.gasUsed.toString()}`
        );
      } else {
        logConsole(
          "error",
          `[CALL REVERT] ${instance.contractName}.${fn.name}()`,
          res.revertReason ?? res.error
        );
      }
      return;
    }

    const res = await evm.sendTx({
      to: instance.address,
      abi: instance.abi,
      functionName: fn.name!,
      args,
      from: selectedAccount,
      valueWei: fn.stateMutability === "payable" ? getValueWei() : 0n,
    });

    if (res.success) {
      const eventStr =
        res.logs.length > 0
          ? "\nEvents:\n" +
            res.logs
              .map(
                (l) =>
                  `  • ${l.eventName}(${Object.entries(l.args)
                    .map(([k, v]) => `${k}: ${formatAbiValue(v)}`)
                    .join(", ")})`
              )
              .join("\n")
          : "";
      const retStr =
        res.returnValue !== undefined ? ` -> ${formatAbiValue(res.returnValue)}` : "";
      logConsole(
        "success",
        `[TX] ${instance.contractName}.${fn.name}()${retStr}`,
        `Gas used: ${res.gasUsed.toString()}${eventStr}`
      );
      await refreshEvmState();
    } else {
      logConsole(
        "error",
        `[TX REVERT] ${instance.contractName}.${fn.name}()`,
        `${res.revertReason ?? res.error} (Gas used: ${res.gasUsed.toString()})`
      );
    }
  };

  const handleSendRawEth = async (instance: DeployedInstance) => {
    if (instance.isTestnet) return;
    const rawVal = rawEthInputs[instance.id] ?? "0.1";
    let valueWei = 0n;
    try {
      valueWei = parseEther(rawVal || "0");
    } catch {
      logConsole("error", "Invalid ETH amount");
      return;
    }
    const res = await evmRef.current!.sendRawEth({
      to: instance.address,
      from: selectedAccount,
      valueWei,
    });
    if (res.success) {
      logConsole(
        "success",
        `Sent ${rawVal} ETH -> ${instance.contractName} (${instance.address})`,
        `Gas used: ${res.gasUsed.toString()} | Events: ${res.logs.map((l) => l.eventName).join(", ") || "none"}`
      );
      await refreshEvmState();
    } else {
      logConsole("error", "ETH transfer reverted", res.revertReason ?? res.error);
    }
  };

  const handleTimeWarp = async (seconds: number, label: string) => {
    const info = evmRef.current!.advanceTime(seconds);
    setBlockInfo(info);
    logConsole(
      "info",
      `Time-warped ${label}`,
      `Block #${info.number.toString()} | Timestamp: ${info.timestamp.toString()}`
    );
  };

  const handleResetEvm = async () => {
    await evmRef.current!.reset();
    setDeployedInstances([]);
    await refreshEvmState();
    logConsole("warn", "Local EVM state reset (fresh 100 ETH accounts)");
  };

  const handleExportZip = async () => {
    const name = selectedContract?.name ?? Object.keys(files)[0]?.replace(/\.sol$/, "") ?? "Contract";
    const blob = await exportFoundryZip(files, name);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name.toLowerCase()}-foundry.zip`;
    a.click();
    URL.revokeObjectURL(url);
    logConsole("success", `Exported Foundry project (${name.toLowerCase()}-foundry.zip)`);
  };

  const handleCreateFile = () => {
    const clean = newFileName.trim().replace(/[^a-zA-Z0-9_.-]/g, "");
    if (!clean) return;
    const finalName = clean.endsWith(".sol") ? clean : `${clean}.sol`;
    if (files[finalName]) {
      setActiveFile(finalName);
      setNewFilePrompt(false);
      setNewFileName("");
      return;
    }
    const next = {
      ...files,
      [finalName]: `// SPDX-License-Identifier: MIT\npragma solidity ^0.8.28;\n\ncontract ${finalName.replace(/\.sol$/, "")} {\n    \n}\n`,
    };
    updateFiles(next, finalName);
    setNewFilePrompt(false);
    setNewFileName("");
  };

  const handleDeleteFile = (fileName: string) => {
    const keys = Object.keys(files);
    if (keys.length <= 1) return;
    const next = { ...files };
    delete next[fileName];
    const nextActive = activeFile === fileName ? Object.keys(next)[0] : activeFile;
    updateFiles(next, nextActive);
  };

  const allDiagnostics = [
    ...(compileResult?.errors ?? []),
    ...(compileResult?.warnings ?? []),
  ];

  return (
    <div className="flex h-full min-h-[640px] flex-col rounded-lg border border-[#2C2C32] bg-[#141416] text-[#E4E4E7] overflow-hidden">
      {/* Top IDE Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C2C32] bg-[#1B1B1F] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCompile}
            disabled={isCompiling}
            data-testid="sandbox-compile-btn"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#627EEA] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#516DD8] disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {isCompiling ? "Compiling..." : "Compile (0.8.28)"}
          </button>

          {showTemplates && (
            <select
              aria-label="Load Starter Template"
              defaultValue=""
              onChange={(e) => {
                const tpl = SANDBOX_TEMPLATES.find((t) => t.id === e.target.value);
                if (!tpl) return;
                updateFiles(tpl.files, tpl.activeFile);
                setCompileResult(null);
                setDeployedInstances([]);
                logConsole("info", `Loaded template: ${tpl.name}`);
                e.target.value = "";
              }}
              className="rounded-md border border-[#2C2C32] bg-[#141416] px-2.5 py-1.5 text-xs text-[#E4E4E7] focus:border-[#627EEA] focus:outline-none"
            >
              <option value="" disabled>
                Load Template...
              </option>
              {SANDBOX_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handleExportZip}
            title="Export as Foundry project (.zip)"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2C2C32] bg-[#141416] px-2.5 py-1.5 text-xs font-medium text-[#E4E4E7] hover:border-[#404049] hover:bg-[#232328]"
          >
            <Download className="h-3.5 w-3.5 text-[#4FD1C5]" />
            Export Foundry
          </button>

          {extraHeaderActions}
        </div>

        <div className="flex items-center gap-2 text-xs">
          {compileResult && (
            <span
              data-testid="compile-status-badge"
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 font-medium ${
                compileResult.success
                  ? "bg-[#17827C]/20 text-[#4FD1C5] border border-[#29B6AF]/40"
                  : "bg-[#B83232]/20 text-[#FCA5A5] border border-[#EB5757]/40"
              }`}
            >
              {compileResult.success ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <XCircle className="h-3.5 w-3.5" />
              )}
              {compileResult.success
                ? `Compiled (${compileResult.compileTimeMs}ms)`
                : `${compileResult.errors.length} Error(s)`}
            </span>
          )}

          <span className="hidden sm:inline-flex items-center gap-1 rounded-md border border-[#2C2C32] bg-[#141416] px-2 py-1 font-mono text-[11px] text-[#9E9EA8]">
            <Clock className="h-3 w-3 text-[#F6C343]" />
            Block #{blockInfo.number.toString()} · {blockInfo.timestamp.toString()}
          </span>
        </div>
      </div>

      {/* Mobile Tab Switcher (< lg) */}
      <div
        data-testid="sandbox-mobile-tabs"
        className="flex lg:hidden border-b border-[#2C2C32] bg-[#1B1B1F] px-2 py-1.5 gap-1"
      >
        <button
          type="button"
          onClick={() => setMobileTab("code")}
          className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition ${
            mobileTab === "code"
              ? "bg-[#627EEA]/20 text-[#8EA4FF] border border-[#627EEA]/45"
              : "text-[#9E9EA8] hover:text-[#E4E4E7]"
          }`}
        >
          Code
          {compileResult && !compileResult.success && (
            <span className="h-1.5 w-1.5 rounded-full bg-[#EB5757]" />
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setMobileTab("deploy");
            setRightTab("deploy");
          }}
          className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition ${
            mobileTab === "deploy"
              ? "bg-[#627EEA]/20 text-[#8EA4FF] border border-[#627EEA]/45"
              : "text-[#9E9EA8] hover:text-[#E4E4E7]"
          }`}
        >
          Deploy ({deployedInstances.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setMobileTab("console");
            setRightTab("console");
          }}
          className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition ${
            mobileTab === "console"
              ? "bg-[#627EEA]/20 text-[#8EA4FF] border border-[#627EEA]/45"
              : "text-[#9E9EA8] hover:text-[#E4E4E7]"
          }`}
        >
          Console ({consoleEntries.length})
        </button>
      </div>

      {/* Main Split Body */}
      <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-12">
        {/* Left: File Tabs + Monaco/Touch Editor + Diagnostics */}
        <div
          className={`${
            mobileTab === "code" ? "flex" : "hidden lg:flex"
          } min-h-[420px] flex-col border-b border-[#2C2C32] lg:col-span-7 lg:border-b-0 lg:border-r`}
        >
          {/* File Tabs */}
          <div className="workbench-scroll flex items-center gap-1 overflow-x-auto border-b border-[#2C2C32] bg-[#1B1B1F] px-2 py-1.5">
            {Object.keys(files).map((fileName) => {
              const isActive = fileName === activeFile;
              const fileHasErr = compileResult?.errors.some((e) => e.file === fileName);
              return (
                <div
                  key={fileName}
                  className={`group flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-mono cursor-pointer transition ${
                    isActive
                      ? "bg-[#141416] text-[#8EA4FF] border border-[#2C2C32]"
                      : "text-[#9E9EA8] hover:bg-[#232328] hover:text-[#E4E4E7]"
                  }`}
                  onClick={() => setActiveFile(fileName)}
                >
                  <span>{fileName}</span>
                  {fileHasErr && <span className="h-1.5 w-1.5 rounded-full bg-[#EB5757]" />}
                  {Object.keys(files).length > 1 && (
                    <button
                      type="button"
                      aria-label={`Delete ${fileName}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFile(fileName);
                      }}
                      className="opacity-60 hover:text-[#EB5757] hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}

            {newFilePrompt ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleCreateFile();
                    if (e.key === "Escape") setNewFilePrompt(false);
                  }}
                  placeholder="Helper.sol"
                  autoFocus
                  className="w-28 rounded border border-[#627EEA]/60 bg-[#141416] px-2 py-0.5 text-xs text-[#E4E4E7] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCreateFile}
                  className="rounded bg-[#627EEA] px-2 py-0.5 text-[11px] font-semibold text-white"
                >
                  Add
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setNewFilePrompt(true)}
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-[#9E9EA8] hover:bg-[#232328] hover:text-[#8EA4FF]"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                New
              </button>
            )}
          </div>

          {/* Editor */}
          <div className="relative flex-1 min-h-[300px]">
            <SolidityEditor
              fileName={activeFile}
              value={files[activeFile] ?? ""}
              diagnostics={allDiagnostics}
              onSaveShortcut={handleCompile}
              onChange={(nextVal) => {
                updateFiles({ ...files, [activeFile]: nextVal }, activeFile);
              }}
            />
          </div>

          {/* Compiler Error / Warning Strip */}
          {compileResult && (compileResult.errors.length > 0 || compileResult.warnings.length > 0) && (
            <div className="workbench-scroll max-h-36 overflow-y-auto border-t border-[#2C2C32] bg-[#111113] p-2 space-y-1">
              {compileResult.errors.map((err, i) => (
                <div
                  key={`err-${i}`}
                  onClick={() => setActiveFile(err.file)}
                  className="flex items-start gap-2 rounded bg-[#B83232]/20 border border-[#EB5757]/35 px-2.5 py-1.5 text-xs text-[#FECACA] cursor-pointer"
                >
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F87171]" />
                  <div className="font-mono text-[11px] whitespace-pre-wrap">
                    <span className="font-semibold text-[#FCA5A5]">
                      {err.file}:{err.line}:{err.column}
                    </span>{" "}
                    — {err.message}
                  </div>
                </div>
              ))}
              {compileResult.warnings.map((w, i) => (
                <div
                  key={`warn-${i}`}
                  className="flex items-start gap-2 rounded bg-[#A86D10]/20 border border-[#F6C343]/35 px-2.5 py-1 text-xs text-[#FDE68A]"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F6C343]" />
                  <span className="font-mono text-[11px]">
                    {w.file}:{w.line} — {w.message}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: EVM Controls, Deploy & ABI Interaction + Console */}
        <div
          className={`${
            mobileTab === "code" ? "hidden lg:flex" : "flex"
          } min-h-[420px] flex-col bg-[#1B1B1F] lg:col-span-5`}
        >
          {/* Sub-tabs */}
          <div className="flex items-center justify-between gap-2 border-b border-[#2C2C32] px-2.5 py-1.5">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => setRightTab("deploy")}
                title="Deploy & Interact"
                className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                  rightTab === "deploy"
                    ? "bg-[#141416] text-[#8EA4FF] border border-[#2C2C32]"
                    : "text-[#9E9EA8] hover:text-[#E4E4E7]"
                }`}
              >
                <Rocket className="h-3.5 w-3.5 shrink-0" />
                Deploy ({deployedInstances.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab("console")}
                className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                  rightTab === "console"
                    ? "bg-[#141416] text-[#8EA4FF] border border-[#2C2C32]"
                    : "text-[#9E9EA8] hover:text-[#E4E4E7]"
                }`}
              >
                <Terminal className="h-3.5 w-3.5 shrink-0" />
                Console ({consoleEntries.length})
              </button>
            </div>
            <button
              type="button"
              onClick={handleResetEvm}
              title="Reset Local EVM State"
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-[#9E9EA8] hover:bg-[#232328] hover:text-[#F6C343]"
            >
              <RefreshCw className="h-3 w-3 shrink-0" />
              Reset EVM
            </button>
          </div>

          {rightTab === "deploy" ? (
            <div className="workbench-scroll flex-1 overflow-y-auto p-3 space-y-4">
              {/* Environment & Account Bar */}
              <div className="rounded-md border border-[#2C2C32] bg-[#141416] p-2.5 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-[#9E9EA8] mb-1">
                      Execution Environment
                    </label>
                    <select
                      aria-label="Execution Environment"
                      value={deployTarget}
                      onChange={(e) =>
                        setDeployTarget(
                          e.target.value as "local" | "sepolia" | "baseSepolia"
                        )
                      }
                      className="w-full rounded-md border border-[#2C2C32] bg-[#1B1B1F] px-2 py-1.5 text-xs text-[#E4E4E7]"
                    >
                      <option value="local">Local In-Browser EVM (Cancun)</option>
                      <option value="sepolia">Injected Wallet — Sepolia Testnet</option>
                      <option value="baseSepolia">
                        Injected Wallet — Base Sepolia
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-[#9E9EA8] mb-1">
                      msg.value
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={valueInput}
                        onChange={(e) => setValueInput(e.target.value)}
                        aria-label="msg.value amount"
                        className="w-full rounded-md border border-[#2C2C32] bg-[#1B1B1F] px-2 py-1.5 text-xs font-mono text-[#E4E4E7]"
                      />
                      <select
                        value={valueUnit}
                        onChange={(e) =>
                          setValueUnit(e.target.value as "ETH" | "Gwei" | "Wei")
                        }
                        aria-label="msg.value unit"
                        className="rounded-md border border-[#2C2C32] bg-[#1B1B1F] px-1.5 py-1.5 text-xs text-[#E4E4E7]"
                      >
                        <option value="ETH">ETH</option>
                        <option value="Gwei">Gwei</option>
                        <option value="Wei">Wei</option>
                      </select>
                    </div>
                  </div>
                </div>

                {deployTarget !== "local" && (
                  <div className="flex items-start gap-2 rounded-md border border-[#F6C343]/40 bg-[#A86D10]/20 px-2.5 py-2 text-[11px] text-[#FDE68A]">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F6C343]" />
                    <span>
                      Testnet deployment broadcasts to a public chain — use a
                      dedicated burner wallet, never a mainnet vault.
                    </span>
                  </div>
                )}

                {deployTarget === "local" && (
                  <>
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-[#9E9EA8] mb-1">
                        msg.sender (Local Test Account)
                      </label>
                      <select
                        aria-label="Sender Account"
                        value={selectedAccount}
                        onChange={(e) =>
                          setSelectedAccount(e.target.value as `0x${string}`)
                        }
                        className="w-full rounded-md border border-[#2C2C32] bg-[#1B1B1F] px-2 py-1.5 text-xs font-mono text-[#E4E4E7]"
                      >
                        {(accounts.length > 0
                          ? accounts
                          : SANDBOX_ACCOUNTS.map((a) => ({
                              ...a,
                              balanceWei: parseEther("100"),
                            }))
                        ).map((acc) => (
                          <option key={acc.address} value={acc.address}>
                            {acc.label} · {acc.address.slice(0, 6)}...
                            {acc.address.slice(-4)} (
                            {Number(formatEther(acc.balanceWei)).toFixed(3)} ETH)
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Time-warp controls */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10px] uppercase tracking-wider text-[#9E9EA8] mr-1">
                        Time-Warp:
                      </span>
                      <button
                        type="button"
                        onClick={() => handleTimeWarp(3600, "+1 hour")}
                        className="rounded border border-[#2C2C32] bg-[#1B1B1F] px-2 py-0.5 text-[11px] text-[#E4E4E7] hover:border-[#F6C343]/60 hover:text-[#F6C343]"
                      >
                        +1h
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTimeWarp(86400, "+1 day")}
                        className="rounded border border-[#2C2C32] bg-[#1B1B1F] px-2 py-0.5 text-[11px] text-[#E4E4E7] hover:border-[#F6C343]/60 hover:text-[#F6C343]"
                      >
                        +1d
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTimeWarp(7 * 86400, "+7 days")}
                        className="rounded border border-[#2C2C32] bg-[#1B1B1F] px-2 py-0.5 text-[11px] text-[#E4E4E7] hover:border-[#F6C343]/60 hover:text-[#F6C343]"
                      >
                        +7d
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Deploy Section */}
              <div className="rounded-md border border-[#2C2C32] bg-[#141416] p-2.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#E4E4E7]">
                    Deploy Contract
                  </span>
                  {selectedContract && (
                    <span className="text-[11px] font-mono text-[#9E9EA8]">
                      {selectedContract.bytecodeSizeBytes} / 24576 B
                    </span>
                  )}
                </div>

                {!compileResult?.success || !compileResult.contracts.length ? (
                  <p className="text-xs text-[#9E9EA8]">
                    Click <strong className="text-[#8EA4FF]">Compile (0.8.28)</strong> to
                    generate bytecode and ABI before deploying.
                  </p>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <select
                        aria-label="Compiled Contract"
                        value={selectedContractIdx}
                        onChange={(e) => {
                          setSelectedContractIdx(Number(e.target.value));
                          setConstructorArgs({});
                        }}
                        className="flex-1 rounded-md border border-[#2C2C32] bg-[#1B1B1F] px-2 py-1.5 text-xs font-mono text-[#E4E4E7]"
                      >
                        {compileResult.contracts.map((c, idx) => (
                          <option key={`${c.file}:${c.name}`} value={idx}>
                            {c.name} ({c.file})
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          if (!selectedContract) return;
                          navigator.clipboard?.writeText(
                            JSON.stringify(selectedContract.abi, null, 2)
                          );
                          logConsole("info", `Copied ${selectedContract.name} ABI to clipboard`);
                        }}
                        title="Copy ABI JSON"
                        className="inline-flex items-center gap-1 rounded-md border border-[#2C2C32] bg-[#1B1B1F] px-2 py-1.5 text-xs text-[#E4E4E7] hover:bg-[#232328]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        ABI
                      </button>
                    </div>

                    {(constructorItem?.inputs?.length ?? 0) > 0 && (
                      <div className="space-y-1.5">
                        {constructorItem!.inputs!.map((inp, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="w-28 truncate text-[11px] font-mono text-[#9E9EA8]">
                              {inp.name || `arg${idx}`} ({inp.type})
                            </span>
                            <input
                              type="text"
                              value={constructorArgs[idx] ?? ""}
                              onChange={(e) =>
                                setConstructorArgs((prev) => ({
                                  ...prev,
                                  [idx]: e.target.value,
                                }))
                              }
                              placeholder={placeholderForType(inp.type)}
                              className="flex-1 rounded border border-[#2C2C32] bg-[#1B1B1F] px-2 py-1 text-xs font-mono text-[#E4E4E7]"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleDeploy}
                      data-testid="sandbox-deploy-btn"
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-[#17827C] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1E9B94]"
                    >
                      {deployTarget === "local" ? (
                        <Flame className="h-3.5 w-3.5" />
                      ) : (
                        <Wallet className="h-3.5 w-3.5" />
                      )}
                      {deployTarget === "local"
                        ? `Deploy ${selectedContract?.name} to Local EVM`
                        : `Deploy ${selectedContract?.name} via Wallet`}
                    </button>
                  </>
                )}
              </div>

              {/* Deployed Instances */}
              {deployedInstances.length > 0 && (
                <div className="space-y-3" data-testid="deployed-instances">
                  {deployedInstances.map((inst) => {
                    const fns = (inst.abi as unknown as AbiFunctionItem[]).filter(
                      (item) => item.type === "function" && item.name
                    );
                    const bal = instanceBalances[inst.address] ?? 0n;
                    return (
                      <div
                        key={inst.id}
                        className="rounded-md border border-[#2C2C32] bg-[#141416] p-2.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-[#2C2C32] pb-2">
                          <div>
                            <div className="text-xs font-semibold text-[#4FD1C5]">
                              {inst.contractName}{" "}
                              {inst.isTestnet && (
                                <span className="ml-1 rounded bg-[#627EEA]/20 px-1.5 py-0.5 text-[10px] text-[#8EA4FF]">
                                  {inst.chainName}
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[11px] text-[#9E9EA8]">
                              {inst.address}
                            </div>
                          </div>
                          {!inst.isTestnet && (
                            <span className="rounded bg-[#1B1B1F] border border-[#2C2C32] px-2 py-0.5 font-mono text-[11px] text-[#E4E4E7]">
                              {Number(formatEther(bal)).toFixed(4)} ETH
                            </span>
                          )}
                        </div>

                        {!inst.isTestnet && (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={rawEthInputs[inst.id] ?? "0.1"}
                              onChange={(e) =>
                                setRawEthInputs((p) => ({
                                  ...p,
                                  [inst.id]: e.target.value,
                                }))
                              }
                              aria-label="Raw ETH amount"
                              className="w-20 rounded border border-[#2C2C32] bg-[#1B1B1F] px-2 py-1 text-[11px] font-mono text-[#E4E4E7]"
                            />
                            <button
                              type="button"
                              onClick={() => handleSendRawEth(inst)}
                              className="inline-flex items-center gap-1 rounded border border-[#F6C343]/40 bg-[#F6C343]/10 px-2 py-1 text-[11px] font-medium text-[#F6C343] hover:bg-[#F6C343]/20"
                            >
                              <Send className="h-3 w-3" />
                              Send Raw ETH (receive/fallback)
                            </button>
                          </div>
                        )}

                        <div className="space-y-2">
                          {fns.map((fn, idx) => {
                            const isRead =
                              fn.stateMutability === "view" ||
                              fn.stateMutability === "pure";
                            const isPayable = fn.stateMutability === "payable";
                            const fnKey = `${inst.id}:${fn.name}:${idx}`;
                            return (
                              <div
                                key={fnKey}
                                className="rounded border border-[#2C2C32] bg-[#1B1B1F] p-2 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleCallFunction(inst, fn, fnKey)}
                                    data-testid={`fn-btn-${fn.name}`}
                                    className={`rounded px-2.5 py-1 text-xs font-mono font-semibold transition ${
                                      isRead
                                        ? "bg-[#627EEA]/20 text-[#8EA4FF] border border-[#627EEA]/45 hover:bg-[#627EEA]/30"
                                        : isPayable
                                        ? "bg-[#B83232]/25 text-[#FCA5A5] border border-[#EB5757]/45 hover:bg-[#B83232]/35"
                                        : "bg-[#F6C343]/15 text-[#F6C343] border border-[#F6C343]/45 hover:bg-[#F6C343]/25"
                                    }`}
                                  >
                                    {fn.name}
                                  </button>
                                  <span className="text-[10px] uppercase tracking-wider text-[#9E9EA8]">
                                    {fn.stateMutability ?? "nonpayable"}
                                  </span>
                                </div>

                                {(fn.inputs?.length ?? 0) > 0 && (
                                  <div className="grid grid-cols-1 gap-1 pt-1">
                                    {fn.inputs!.map((inp, argIdx) => (
                                      <input
                                        key={argIdx}
                                        type="text"
                                        value={fnArgs[`${fnKey}:${argIdx}`] ?? ""}
                                        onChange={(e) =>
                                          setFnArgs((prev) => ({
                                            ...prev,
                                            [`${fnKey}:${argIdx}`]: e.target.value,
                                          }))
                                        }
                                        placeholder={`${inp.name || `arg${argIdx}`} (${inp.type}) e.g. ${placeholderForType(inp.type)}`}
                                        className="w-full rounded border border-[#2C2C32] bg-[#141416] px-2 py-1 text-[11px] font-mono text-[#E4E4E7] placeholder:text-[#666670]"
                                      />
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Compact inline latest output preview */}
              {consoleEntries.length > 0 && (
                <div className="rounded-md border border-[#2C2C32] bg-[#111113] p-2">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#9E9EA8] mb-1">
                    <span>Latest Output</span>
                    <button
                      type="button"
                      onClick={() => setRightTab("console")}
                      className="text-[#8EA4FF] hover:underline"
                    >
                      Open Full Console
                    </button>
                  </div>
                  <div
                    data-testid="sandbox-latest-log"
                    className={`font-mono text-[11px] whitespace-pre-wrap ${
                      consoleEntries[0].kind === "error"
                        ? "text-[#FCA5A5]"
                        : consoleEntries[0].kind === "success"
                        ? "text-[#4FD1C5]"
                        : "text-[#E4E4E7]"
                    }`}
                  >
                    {consoleEntries[0].title}
                    {consoleEntries[0].details ? `\n${consoleEntries[0].details}` : ""}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="workbench-scroll flex-1 overflow-y-auto p-3 space-y-2" data-testid="sandbox-console">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setConsoleEntries([])}
                  className="text-[11px] text-[#9E9EA8] hover:text-[#E4E4E7]"
                >
                  Clear Console
                </button>
              </div>
              {consoleEntries.map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-md border p-2 font-mono text-[11px] ${
                    entry.kind === "error"
                      ? "border-[#EB5757]/35 bg-[#B83232]/20 text-[#FECACA]"
                      : entry.kind === "success"
                      ? "border-[#29B6AF]/35 bg-[#17827C]/20 text-[#99F6E4]"
                      : entry.kind === "warn"
                      ? "border-[#F6C343]/35 bg-[#A86D10]/20 text-[#FDE68A]"
                      : "border-[#2C2C32] bg-[#141416] text-[#E4E4E7]"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] opacity-70 mb-0.5">
                    <span>{entry.kind.toUpperCase()}</span>
                    <span>{entry.time}</span>
                  </div>
                  <div className="font-semibold">{entry.title}</div>
                  {entry.details && (
                    <pre className="mt-1 whitespace-pre-wrap text-[11px] opacity-90">
                      {entry.details}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

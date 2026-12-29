"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  KeyRound,
  Rocket,
  ShieldAlert,
  Square,
  Terminal,
} from "lucide-react";
import { SandboxWorkspace } from "@/components/sandbox/SandboxWorkspace";
import { usePlatform } from "@/context/PlatformContext";

const MAINNET_CHECKLIST = [
  {
    id: "burner-keystore",
    title: "Encrypted Keystore (`cast wallet import`), zero raw private keys in `.env` or Git",
    detail: "Never store mainnet deployer private keys in plaintext files.",
  },
  {
    id: "fork-dry-run",
    title: "Anvil Mainnet Fork Dry-Run (`anvil --fork-url`)",
    detail: "Simulate deployment, constructor args, and initial protocol txs against live mainnet state.",
  },
  {
    id: "fuzz-invariants",
    title: "100% Unit + Fuzz + Invariant Test Suites Passing",
    detail: "Run `forge test --fuzz-runs 10000` and verify all economic & solvency invariants.",
  },
  {
    id: "static-analysis",
    title: "Static Analysis (Slither / Aderyn) & External Peer/Audit Review",
    detail: "Resolve all High/Medium/Low findings and document accepted informational items.",
  },
  {
    id: "multisig-timelock",
    title: "Transfer Admin / Owner Roles to Safe Multisig + Timelock",
    detail: "Never leave upgrade/pause/mint keys on a single EOA in production.",
  },
  {
    id: "verify-monitoring",
    title: "Verify Source on Etherscan + Sourcify & Configure On-Chain Alerting",
    detail: "Monitor critical events (`Paused`, `OwnershipTransferred`, large outflows) with Tenderly/Forta.",
  },
];

const PLAYBOOK_CONTRACT = {
  "SimpleRegistry.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract SimpleRegistry {
    address public immutable deployer;
    mapping(address => string) public profiles;

    event ProfileUpdated(address indexed user, string handle);

    constructor() {
        deployer = msg.sender;
    }

    function setHandle(string calldata handle) external {
        require(bytes(handle).length > 0 && bytes(handle).length <= 32, "Invalid handle");
        profiles[msg.sender] = handle;
        emit ProfileUpdated(msg.sender, handle);
    }
}
`,
};

export default function DeploymentPlaybookPage() {
  const {
    profile,
    recordSession,
    toggleMainnetChecklistItem,
    recordSandboxDeploy,
  } = usePlatform();

  const [activeTab, setActiveTab] = useState<
    "testnet" | "deploy-live" | "cli" | "mainnet"
  >("testnet");

  useEffect(() => {
    recordSession({
      route: "/learn/build/deployment-playbook",
      stream: "build",
      title: "Level 7: Testnet & Mainnet Deployment Playbook",
      lessonId: "deployment-playbook",
    });
  }, [recordSession]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/learn/build"
          className="inline-flex items-center gap-1.5 text-xs text-[#48484F] hover:text-[#1A1A1D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Builder Levels
        </Link>
        <div className="flex items-center gap-2">
          {profile.completedBuildLevels.includes("deployment-playbook") && (
            <span className="inline-flex items-center gap-1 rounded-sm border border-[#17827C]/30 bg-[#E6F5F4] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#11635E]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Level 7 Completed
            </span>
          )}
          <span className="rounded-sm border border-[#A86D10]/30 bg-[#FDF5E6] px-3 py-1 font-mono text-[11px] font-semibold text-[#A86D10]">
            LVL 7 · Production Playbook
          </span>
        </div>
      </div>

      <div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1A1A1D]">
          Testnet &amp; Mainnet Production Playbook
        </h1>
        <p className="mt-1 text-sm text-[#48484F]">
          Everything required to move safely from an in-browser prototype to
          Sepolia testnet, Etherscan verification, and hardened Ethereum Mainnet
          operations.
        </p>
      </div>

      {/* Playbook Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#DCD8CC] pb-3">
        {[
          { id: "testnet", label: "1. Wallet, Keys & Faucets", icon: KeyRound },
          { id: "deploy-live", label: "2. Live Sepolia Deploy (Sandbox)", icon: Rocket },
          { id: "cli", label: "3. Foundry CLI & Verification", icon: Terminal },
          {
            id: "mainnet",
            label: `4. Mainnet Checklist (${profile.mainnetChecklist.length}/${MAINNET_CHECKLIST.length})`,
            icon: ShieldAlert,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setActiveTab(
                  tab.id as "testnet" | "deploy-live" | "cli" | "mainnet"
                )
              }
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                activeTab === tab.id
                  ? "border-[#1A1A1D] bg-[#1A1A1D] text-[#FAF9F5]"
                  : "border-[#DCD8CC] bg-[#FFFFFF] text-[#48484F] hover:border-[#C2BCB0] hover:text-[#1A1A1D]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "testnet" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 space-y-3">
            <h2 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
              Step A — Dedicated Burner Wallet &amp; Key Hygiene
            </h2>
            <p className="text-xs text-[#48484F] leading-relaxed">
              Create a fresh wallet profile strictly for development and testnet
              deployments. Never paste your mainnet seed phrase into{" "}
              <code className="font-mono text-[#3F56BA]">.env</code> files
              or CI tools. For CLI deployments, use Foundry&apos;s encrypted keystore:
            </p>
            <pre className="rounded-md border border-[#2C2C32] bg-[#141416] p-3 font-mono text-xs text-[#4FD1C5] overflow-x-auto">
{`cast wallet import sepolia-deployer --interactive
cast wallet list`}
            </pre>
          </div>

          <div className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 space-y-3">
            <h2 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
              Step B — RPC Endpoints &amp; Sepolia / Base Sepolia Faucets
            </h2>
            <p className="text-xs text-[#48484F] leading-relaxed">
              Switch MetaMask to <strong className="text-[#1A1A1D]">Sepolia (Chain ID 11155111)</strong> or{" "}
              <strong className="text-[#1A1A1D]">Base Sepolia (Chain ID 84532)</strong> and claim free test
              ETH for gas:
            </p>
            <ul className="space-y-2 text-xs text-[#3F56BA]">
              <li>
                <a
                  href="https://cloud.google.com/application/web3/faucet/ethereum/sepolia"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  Google Cloud Web3 Sepolia Faucet <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.alchemy.com/faucets/ethereum-sepolia"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  Alchemy Sepolia Faucet <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a
                  href="https://sepolia.etherscan.io"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  Sepolia Etherscan Explorer <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            </ul>
          </div>

          <div className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 space-y-3 md:col-span-2">
            <h2 className="font-editorial text-lg font-semibold text-[#1A1A1D]">
              Step C — How to Read Your Deployed Transaction on Etherscan
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3 space-y-1">
                <div className="font-semibold text-[#3F56BA]">1. Status &amp; Block</div>
                <p className="text-[#48484F]">
                  Wait for green <strong className="text-[#1A1A1D]">Success</strong> and 2–3 confirmations. If red <strong className="text-[#1A1A1D]">Fail</strong>, inspect the revert string or custom error selector.
                </p>
              </div>
              <div className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3 space-y-1">
                <div className="font-semibold text-[#17827C]">2. Created Contract</div>
                <p className="text-[#48484F]">
                  Deployment txs leave <code>To</code> empty and show <code>[Contract 0x... Created]</code>. Save this address for Etherscan verification.
                </p>
              </div>
              <div className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3 space-y-1">
                <div className="font-semibold text-[#A86D10]">3. Gas Used &amp; Fee</div>
                <p className="text-[#48484F]">
                  Typical ERC-20 deploy uses ~700k–1.2M gas. Multiply by Mainnet base fee before launching to budget ETH safely.
                </p>
              </div>
              <div className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-3 space-y-1">
                <div className="font-semibold text-[#1A1A1D]">4. Logs &amp; Internal Txns</div>
                <p className="text-[#48484F]">
                  Check <strong className="text-[#1A1A1D]">Logs</strong> for <code>OwnershipTransferred</code> events and <strong className="text-[#1A1A1D]">Internal Txns</strong> for contract ETH transfers.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "deploy-live" && (
        <div className="space-y-3">
          <div className="rounded-md border border-[#17827C]/30 bg-[#E6F5F4] p-4 text-xs text-[#11635E]">
            <strong>Hands-On Testnet Deployment:</strong> Click{" "}
            <strong>Compile (0.8.28)</strong>, switch{" "}
            <em>Execution Environment</em> to{" "}
            <strong>Injected Wallet — Sepolia Testnet</strong> (or Base Sepolia),
            and click Deploy. Confirming a live testnet deployment unlocks the{" "}
            <strong>Testnet Pioneer</strong> badge (+300 XP)!
          </div>
          <div className="h-[600px]">
            <SandboxWorkspace
              initialFiles={PLAYBOOK_CONTRACT}
              initialActiveFile="SimpleRegistry.sol"
              showTemplates={false}
              onDeploySuccess={(instance, res) => {
                if (instance.isTestnet) {
                  recordSandboxDeploy(true, {
                    contractName: instance.contractName,
                    address: instance.address,
                    chainName: instance.chainName ?? "Testnet",
                    txHash: res.txHash ?? "",
                    timestamp: Date.now(),
                  });
                }
              }}
            />
          </div>
        </div>
      )}

      {activeTab === "cli" && (
        <div className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 space-y-4">
          <h2 className="font-editorial text-xl font-semibold text-[#1A1A1D]">
            Reproducible Foundry Script + Etherscan &amp; Sourcify Verification
          </h2>
          <p className="text-xs text-[#48484F]">
            Use the <strong className="text-[#1A1A1D]">Export Foundry</strong> button inside any Sandbox to
            download a ready-to-run Foundry repository, then execute:
          </p>
          <pre className="rounded-md border border-[#2C2C32] bg-[#141416] p-4 font-mono text-xs text-[#E4E4E7] overflow-x-auto">
{`# 1. Simulate deployment on a local Mainnet/Sepolia fork first
forge script script/Deploy.s.sol --rpc-url $SEPOLIA_RPC_URL --account sepolia-deployer

# 2. Broadcast live & auto-verify source on Etherscan
forge script script/Deploy.s.sol \\
  --rpc-url $SEPOLIA_RPC_URL \\
  --account sepolia-deployer \\
  --broadcast \\
  --verify \\
  --verifier etherscan \\
  --etherscan-api-key $ETHERSCAN_API_KEY

# 3. Also verify on decentralized Sourcify
forge verify-contract <DEPLOYED_ADDRESS> src/SimpleRegistry.sol:SimpleRegistry \\
  --chain sepolia --verifier sourcify

# 4. Production Ownership Handoff (Transfer Admin from Deployer EOA -> Safe Multisig / Timelock)
cast send <DEPLOYED_ADDRESS> "transferOwnership(address)" <SAFE_MULTISIG_ADDRESS> \\
  --rpc-url $MAINNET_RPC_URL --account mainnet-deployer`}
          </pre>
          <div className="rounded-md border border-[#A86D10]/35 bg-[#FDF5E6] p-4 text-xs text-[#7C4F08] space-y-1">
            <strong>Mainnet Gas &amp; Ownership Rule of Thumb:</strong>
            <p className="text-[#48484F]">
              Always run `anvil --fork-url $MAINNET_RPC_URL` locally first to measure exact deployment gas (`~1.2M gas @ 20 Gwei ≈ 0.024 ETH`), then immediately hand over `owner` / `DEFAULT_ADMIN_ROLE` to a 3-of-5 Safe Multisig + TimelockController right after verifying the contract on Etherscan.
            </p>
          </div>
        </div>
      )}

      {activeTab === "mainnet" && (
        <div className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E6E2D6] pb-3">
            <h2 className="font-editorial text-xl font-semibold text-[#1A1A1D]">
              Mainnet Production Readiness Checklist
            </h2>
            <span className="font-mono text-xs font-semibold text-[#17827C]">
              {profile.mainnetChecklist.length} / {MAINNET_CHECKLIST.length} Checked
            </span>
          </div>

          <div className="space-y-2.5">
            {MAINNET_CHECKLIST.map((item) => {
              const checked = profile.mainnetChecklist.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleMainnetChecklistItem(item.id)}
                  className={`w-full flex items-start gap-3 rounded-md border p-3.5 text-left transition ${
                    checked
                      ? "border-[#17827C]/45 bg-[#E6F5F4]/70"
                      : "border-[#DCD8CC] bg-[#FAF9F5] hover:border-[#C2BCB0]"
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#17827C]" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#76767E]" />
                  )}
                  <div>
                    <div className="text-xs font-semibold text-[#1A1A1D]">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-xs text-[#48484F]">
                      {item.detail}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {profile.testnetDeployments.length > 0 && (
            <div className="pt-3 border-t border-[#DCD8CC] space-y-2">
              <div className="text-xs font-semibold text-[#17827C] flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Your Recorded Testnet Deployments
              </div>
              {profile.testnetDeployments.map((d, i) => (
                <div
                  key={i}
                  className="rounded-md border border-[#DCD8CC] bg-[#F2F0E8] px-3 py-2 font-mono text-[11px] text-[#1A1A1D]"
                >
                  {d.contractName} on {d.chainName}: {d.address}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

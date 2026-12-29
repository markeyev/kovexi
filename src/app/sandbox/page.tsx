"use client";

import React, { useEffect, useState } from "react";
import { Cpu } from "lucide-react";
import { SandboxWorkspace } from "@/components/sandbox/SandboxWorkspace";
import { usePlatform } from "@/context/PlatformContext";
import { SANDBOX_TEMPLATES } from "@/lib/sandbox/templates";

const SANDBOX_SUBMISSION_ID = "sandbox-main";
export const SANDBOX_HANDOFF_KEY = "kovexi:sandbox-handoff";

export default function SandboxPage() {
  const {
    loadSubmission,
    saveSubmission,
    recordSession,
    recordSandboxCompile,
    recordSandboxDeploy,
  } = usePlatform();

  const [initialFiles, setInitialFiles] = useState<Record<string, string> | undefined>(
    undefined
  );
  const [initialActiveFile, setInitialActiveFile] = useState<string | undefined>(
    undefined
  );
  const [handoffTitle, setHandoffTitle] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function init() {
      // Check if user launched a snippet/fork from Theory or Deconstruct
      if (typeof window !== "undefined") {
        const rawHandoff = window.localStorage.getItem(SANDBOX_HANDOFF_KEY);
        if (rawHandoff) {
          window.localStorage.removeItem(SANDBOX_HANDOFF_KEY);
          try {
            const parsed = JSON.parse(rawHandoff) as {
              title?: string;
              activeFile: string;
              files: Record<string, string>;
            };
            if (mounted && parsed.files) {
              setInitialFiles(parsed.files);
              setInitialActiveFile(parsed.activeFile);
              setHandoffTitle(parsed.title ?? "Forked Contract");
              setReady(true);
              recordSession({
                route: "/sandbox",
                stream: "sandbox",
                title: `Sandbox — ${parsed.title ?? "Forked Contract"}`,
                activeFile: parsed.activeFile,
              });
              return;
            }
          } catch {
            // fallback to saved workspace
          }
        }
      }

      const saved = await loadSubmission(SANDBOX_SUBMISSION_ID);
      if (mounted) {
        if (saved && Object.keys(saved.files).length > 0) {
          setInitialFiles(saved.files);
          setInitialActiveFile(saved.activeFile);
        } else {
          setInitialFiles(SANDBOX_TEMPLATES[0].files);
          setInitialActiveFile(SANDBOX_TEMPLATES[0].activeFile);
        }
        setReady(true);
        recordSession({
          route: "/sandbox",
          stream: "sandbox",
          title: "Interactive Solidity Sandbox",
          activeFile: saved?.activeFile ?? SANDBOX_TEMPLATES[0].activeFile,
        });
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, [loadSubmission, recordSession]);

  return (
    <div className="mx-auto flex max-w-7xl flex-col px-4 py-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#17827C]/30 bg-[#E6F5F4] text-[#17827C]">
            <Cpu className="h-4 w-4" />
          </div>
          <div>
            <h1 className="font-editorial text-xl font-semibold text-[#1A1A1D]">
              Interactive Smart Contract Sandbox
              {handoffTitle && (
                <span className="ml-2 rounded-sm border border-[#627EEA]/35 bg-[#EEF1FD] px-2 py-0.5 font-mono text-[11px] font-medium text-[#3F56BA]">
                  Loaded: {handoffTitle}
                </span>
              )}
            </h1>
            <p className="text-xs text-[#48484F]">
              Solidity 0.8.28 WASM compiler + @openzeppelin/contracts + Cancun EVM + Testnet Deploy. Edits auto-save continuously.
            </p>
          </div>
        </div>
      </div>

      {ready ? (
        <div className="h-[calc(100vh-190px)] min-h-[640px]">
          <SandboxWorkspace
            initialFiles={initialFiles}
            initialActiveFile={initialActiveFile}
            onFilesChange={(files, activeFile) => {
              saveSubmission({
                lessonId: SANDBOX_SUBMISSION_ID,
                files,
                activeFile,
                stepIndex: 0,
                passedTests: [],
                updatedAt: Date.now(),
              });
            }}
            onCompileSuccess={() => recordSandboxCompile()}
            onDeploySuccess={(instance, txRes) => {
              recordSandboxDeploy(
                Boolean(instance.isTestnet),
                instance.isTestnet
                  ? {
                      contractName: instance.contractName,
                      address: instance.address,
                      chainName: instance.chainName ?? "Testnet",
                      txHash: txRes.txHash ?? "",
                      timestamp: Date.now(),
                    }
                  : undefined
              );
            }}
          />
        </div>
      ) : (
        <div className="flex h-[540px] items-center justify-center rounded-lg border border-[#2C2C32] bg-[#141416] text-sm text-[#9E9EA8]">
          Restoring your saved Sandbox workspace...
        </div>
      )}
    </div>
  );
}

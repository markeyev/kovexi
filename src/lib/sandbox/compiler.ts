import {
  buildStandardJsonInput,
  parseSolcOutput,
  type StandardJsonOptions,
} from "./import-resolver";
import type { CompileResult } from "./types";

interface PendingJob {
  resolve: (output: string) => void;
  reject: (err: Error) => void;
}

let workerInstance: Worker | null = null;
let nextJobId = 1;
const pendingJobs = new Map<number, PendingJob>();

function getSolcWorker(): Worker {
  if (workerInstance) return workerInstance;
  const worker = new Worker("/workers/solc-worker.js");
  worker.onmessage = (event: MessageEvent<{ id: number; ok: boolean; output?: string; error?: string }>) => {
    const { id, ok, output, error } = event.data;
    const job = pendingJobs.get(id);
    if (!job) return;
    pendingJobs.delete(id);
    if (ok && output !== undefined) {
      job.resolve(output);
    } else {
      job.reject(new Error(error ?? "Solidity worker compilation error"));
    }
  };
  worker.onerror = (err) => {
    const message = err.message || "Solidity compiler worker crashed";
    for (const [, job] of pendingJobs) {
      job.reject(new Error(message));
    }
    pendingJobs.clear();
    workerInstance = null;
  };
  workerInstance = worker;
  return worker;
}

function compileViaWorker(standardJson: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const id = nextJobId++;
    pendingJobs.set(id, { resolve, reject });
    try {
      const worker = getSolcWorker();
      worker.postMessage({ id, standardJson });
    } catch (err) {
      pendingJobs.delete(id);
      reject(err instanceof Error ? err : new Error(String(err)));
    }
  });
}

let cachedNodeCompile: ((input: string) => string) | null = null;

async function compileViaNode(standardJson: string): Promise<string> {
  if (!cachedNodeCompile) {
    // Variable module specifier prevents Turbopack/Webpack from bundling node-only solc into browser chunks
    const pkg = "sol" + "c";
    const solcMod = await import(/* @vite-ignore */ /* webpackIgnore: true */ pkg);
    const solc = (solcMod.default ?? solcMod) as {
      compile: (input: string) => string;
    };
    cachedNodeCompile = (input: string) => solc.compile(input);
  }
  return cachedNodeCompile(standardJson);
}

/**
 * Compiles one or more Solidity files using Solidity 0.8.28.
 * Uses a Web Worker in the browser and Node's solc package in Vitest/SSR.
 */
export async function compileSolidity(
  userFiles: Record<string, string>,
  options?: StandardJsonOptions
): Promise<CompileResult> {
  const start = typeof performance !== "undefined" ? performance.now() : Date.now();
  const standardJson = buildStandardJsonInput(userFiles, options);

  let outputStr: string;
  if (typeof window !== "undefined" && typeof Worker !== "undefined") {
    outputStr = await compileViaWorker(standardJson);
  } else {
    outputStr = await compileViaNode(standardJson);
  }

  const end = typeof performance !== "undefined" ? performance.now() : Date.now();
  return parseSolcOutput(outputStr, userFiles, Math.round(end - start));
}

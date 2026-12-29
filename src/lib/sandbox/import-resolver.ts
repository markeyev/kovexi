import { OZ_VFS } from "./oz-vfs";
import type {
  AbiItem,
  CompiledContract,
  CompileResult,
  SolidityDiagnostic,
} from "./types";

const IMPORT_RE =
  /^\s*import\s+(?:(?:"([^"]+)"|'([^']+)')|(?:[^"']*from\s+(?:"([^"]+)"|'([^']+)')))\s*;/gm;

function normalizeVirtualPath(fromFile: string, importPath: string): string {
  if (!importPath.startsWith(".")) {
    return importPath;
  }
  const dirParts = fromFile.split("/").slice(0, -1);
  const relParts = importPath.split("/");
  const combined = [...dirParts];
  for (const part of relParts) {
    if (part === "." || part === "") continue;
    if (part === "..") {
      combined.pop();
    } else {
      combined.push(part);
    }
  }
  return combined.join("/");
}

/**
 * Recursively collects user Solidity files and resolves any @openzeppelin/ or relative
 * imports into a flat Solidity Standard JSON `sources` dictionary.
 */
export function resolveSources(
  userFiles: Record<string, string>
): Record<string, { content: string }> {
  const resolved: Record<string, { content: string }> = {};
  const queue = Object.keys(userFiles);
  const visited = new Set<string>();

  const lookupContent = (filePath: string): string | undefined => {
    if (filePath in userFiles) return userFiles[filePath];
    if (filePath in OZ_VFS) return OZ_VFS[filePath];
    return undefined;
  };

  while (queue.length > 0) {
    const file = queue.shift()!;
    if (visited.has(file)) continue;
    visited.add(file);

    const content = lookupContent(file);
    if (content === undefined) continue;
    resolved[file] = { content };

    IMPORT_RE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = IMPORT_RE.exec(content)) !== null) {
      const rawImport = match[1] ?? match[2] ?? match[3] ?? match[4];
      if (!rawImport) continue;
      const normalized = normalizeVirtualPath(file, rawImport);
      if (!visited.has(normalized) && lookupContent(normalized) !== undefined) {
        queue.push(normalized);
      }
    }
  }

  return resolved;
}

export interface StandardJsonOptions {
  optimizerEnabled?: boolean;
  optimizerRuns?: number;
  evmVersion?: string;
}

export function buildStandardJsonInput(
  userFiles: Record<string, string>,
  options?: StandardJsonOptions
): string {
  const sources = resolveSources(userFiles);
  return JSON.stringify({
    language: "Solidity",
    sources,
    settings: {
      evmVersion: options?.evmVersion ?? "cancun",
      optimizer: {
        enabled: options?.optimizerEnabled ?? true,
        runs: options?.optimizerRuns ?? 200,
      },
      outputSelection: {
        "*": {
          "*": [
            "abi",
            "evm.bytecode.object",
            "evm.deployedBytecode.object",
            "evm.gasEstimates",
          ],
        },
      },
    },
  });
}

interface RawSolcError {
  severity?: "error" | "warning" | "info";
  message?: string;
  formattedMessage?: string;
  sourceLocation?: {
    file?: string;
    start?: number;
    end?: number;
  };
}

function offsetToLineCol(
  content: string | undefined,
  offset: number | undefined
): { line: number; column: number } {
  if (!content || offset === undefined || offset < 0) {
    return { line: 1, column: 1 };
  }
  const slice = content.slice(0, offset);
  const lines = slice.split("\n");
  return {
    line: lines.length,
    column: (lines[lines.length - 1]?.length ?? 0) + 1,
  };
}

export function parseSolcOutput(
  outputJsonStr: string,
  userFiles: Record<string, string>,
  compileTimeMs: number
): CompileResult {
  const parsed = JSON.parse(outputJsonStr) as {
    errors?: RawSolcError[];
    contracts?: Record<
      string,
      Record<
        string,
        {
          abi?: AbiItem[];
          evm?: {
            bytecode?: { object?: string };
            deployedBytecode?: { object?: string };
            gasEstimates?: {
              creation?: Record<string, string>;
              external?: Record<string, string>;
            };
          };
        }
      >
    >;
  };

  const allSources = { ...OZ_VFS, ...userFiles };
  const errors: SolidityDiagnostic[] = [];
  const warnings: SolidityDiagnostic[] = [];

  for (const err of parsed.errors ?? []) {
    const file = err.sourceLocation?.file ?? Object.keys(userFiles)[0] ?? "Contract.sol";
    const startPos = offsetToLineCol(allSources[file], err.sourceLocation?.start);
    const endPos =
      err.sourceLocation?.end !== undefined
        ? offsetToLineCol(allSources[file], err.sourceLocation.end)
        : undefined;

    const diag: SolidityDiagnostic = {
      severity: err.severity ?? "error",
      message: err.message ?? "Compilation error",
      formattedMessage: err.formattedMessage ?? err.message ?? "Compilation error",
      file,
      line: startPos.line,
      column: startPos.column,
      endLine: endPos?.line,
      endColumn: endPos?.column,
    };

    if (diag.severity === "error") {
      errors.push(diag);
    } else {
      warnings.push(diag);
    }
  }

  const contracts: CompiledContract[] = [];
  for (const [file, fileContracts] of Object.entries(parsed.contracts ?? {})) {
    // Only surface user-authored contracts (or contracts explicitly in userFiles)
    if (!(file in userFiles)) continue;
    for (const [name, artifact] of Object.entries(fileContracts)) {
      const bytecodeHex = artifact.evm?.bytecode?.object ?? "";
      const deployedHex = artifact.evm?.deployedBytecode?.object ?? "";
      if (!bytecodeHex) continue;
      contracts.push({
        name,
        file,
        abi: artifact.abi ?? [],
        bytecode: `0x${bytecodeHex}`,
        deployedBytecode: `0x${deployedHex}`,
        bytecodeSizeBytes: deployedHex.length / 2,
        gasEstimates: artifact.evm?.gasEstimates,
      });
    }
  }

  return {
    success: errors.length === 0,
    errors,
    warnings,
    contracts,
    compileTimeMs,
  };
}

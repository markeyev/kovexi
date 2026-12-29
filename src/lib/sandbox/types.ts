export type AbiItem = Record<string, unknown>;

export interface SolidityDiagnostic {
  severity: "error" | "warning" | "info";
  message: string;
  formattedMessage: string;
  file: string;
  line: number;
  column: number;
  endLine?: number;
  endColumn?: number;
}

export interface CompiledContract {
  name: string;
  file: string;
  abi: AbiItem[];
  bytecode: `0x${string}`;
  deployedBytecode: `0x${string}`;
  bytecodeSizeBytes: number;
  gasEstimates?: {
    creation?: Record<string, string>;
    external?: Record<string, string>;
  };
}

export interface CompileResult {
  success: boolean;
  errors: SolidityDiagnostic[];
  warnings: SolidityDiagnostic[];
  contracts: CompiledContract[];
  compileTimeMs: number;
}

export interface EvmAccount {
  index: number;
  label: string;
  address: `0x${string}`;
  privateKey: `0x${string}`;
  balanceWei: bigint;
}

export interface DecodedLog {
  address: `0x${string}`;
  eventName: string;
  args: Record<string, unknown>;
  topics: `0x${string}`[];
  data: `0x${string}`;
}

export interface TxExecutionResult {
  success: boolean;
  txHash?: `0x${string}`;
  contractAddress?: `0x${string}`;
  returnValue?: unknown;
  rawReturnData: `0x${string}`;
  gasUsed: bigint;
  logs: DecodedLog[];
  error?: string;
  revertReason?: string;
}

export interface DeployedInstance {
  id: string;
  contractName: string;
  address: `0x${string}`;
  abi: AbiItem[];
  deployedAtBlock: bigint;
  deployer: `0x${string}`;
  isTestnet?: boolean;
  chainName?: string;
  txHash?: `0x${string}`;
}

export interface TestAssertionResult {
  id: string;
  name: string;
  passed: boolean;
  message?: string;
  gasUsed?: bigint;
}

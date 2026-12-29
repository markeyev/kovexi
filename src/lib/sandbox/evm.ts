import { createBlock, type Block } from "@ethereumjs/block";
import { Common, Hardfork, Mainnet } from "@ethereumjs/common";
import { createLegacyTx } from "@ethereumjs/tx";
import {
  bytesToHex,
  createAccount,
  createAddressFromString,
  hexToBytes,
} from "@ethereumjs/util";
import { createVM, runTx, type VM } from "@ethereumjs/vm";
import {
  decodeErrorResult,
  decodeEventLog,
  decodeFunctionResult,
  encodeDeployData,
  encodeFunctionData,
  parseEther,
  type Abi,
} from "viem";
import type { AbiItem, DecodedLog, EvmAccount, TxExecutionResult } from "./types";

// Deterministic local sandbox accounts (NEVER use on mainnet/testnet!)
export const SANDBOX_ACCOUNTS: Omit<EvmAccount, "balanceWei">[] = [
  {
    index: 0,
    label: "Account 0 (Deployer)",
    address: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
    privateKey:
      "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
  },
  {
    index: 1,
    label: "Account 1 (Alice)",
    address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    privateKey:
      "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
  },
  {
    index: 2,
    label: "Account 2 (Bob)",
    address: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
    privateKey:
      "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a",
  },
  {
    index: 3,
    label: "Account 3 (Charlie)",
    address: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
    privateKey:
      "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6",
  },
  {
    index: 4,
    label: "Account 4 (Eve)",
    address: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65",
    privateKey:
      "0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a",
  },
];

const INITIAL_BALANCE_WEI = parseEther("100");
const DEFAULT_GAS_PRICE = 1_000_000_000n; // 1 gwei
const DEFAULT_GAS_LIMIT = 12_000_000n;

function decodeRevertReason(
  returnValueBytes: Uint8Array,
  knownAbis: Abi[]
): string {
  const hex = bytesToHex(returnValueBytes) as `0x${string}`;
  if (!hex || hex === "0x") {
    return "Transaction reverted without reason data";
  }

  for (const abi of knownAbis) {
    try {
      const decoded = decodeErrorResult({ abi, data: hex });
      const argsStr = decoded.args?.length
        ? `(${decoded.args.map((a) => String(a)).join(", ")})`
        : "()";
      return `${decoded.errorName}${argsStr}`;
    } catch {
      // Try next ABI or built-in Error/Panic
    }
  }

  try {
    const decoded = decodeErrorResult({ abi: [], data: hex });
    const argsStr = decoded.args?.length
      ? `(${decoded.args.map((a) => String(a)).join(", ")})`
      : "";
    return `${decoded.errorName}${argsStr}`;
  } catch {
    return `Reverted with raw data: ${hex}`;
  }
}

export class SandboxEVM {
  private vm!: VM;
  private common!: Common;
  private blockTimestamp: bigint;
  private blockNumber: bigint;
  private knownAbis: Abi[] = [];
  private initialized = false;

  constructor() {
    this.blockTimestamp = BigInt(Math.floor(Date.now() / 1000));
    this.blockNumber = 1n;
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    this.common = new Common({ chain: Mainnet, hardfork: Hardfork.Cancun });
    this.vm = await createVM({ common: this.common });

    for (const acc of SANDBOX_ACCOUNTS) {
      const addr = createAddressFromString(acc.address);
      await this.vm.stateManager.putAccount(
        addr,
        createAccount({ balance: INITIAL_BALANCE_WEI, nonce: 0n })
      );
    }
    this.initialized = true;
  }

  async reset(): Promise<void> {
    this.initialized = false;
    this.knownAbis = [];
    this.blockTimestamp = BigInt(Math.floor(Date.now() / 1000));
    this.blockNumber = 1n;
    await this.init();
  }

  registerAbi(abi: AbiItem[]): void {
    this.knownAbis.push(abi as unknown as Abi);
  }

  getBlockInfo(): { timestamp: bigint; number: bigint } {
    return { timestamp: this.blockTimestamp, number: this.blockNumber };
  }

  advanceTime(seconds: number | bigint): { timestamp: bigint; number: bigint } {
    const delta = BigInt(seconds);
    this.blockTimestamp += delta;
    this.blockNumber += 1n;
    return this.getBlockInfo();
  }

  mineBlocks(count: number | bigint, secondsPerBlock = 12n): { timestamp: bigint; number: bigint } {
    const n = BigInt(count);
    this.blockNumber += n;
    this.blockTimestamp += n * BigInt(secondsPerBlock);
    return this.getBlockInfo();
  }

  private currentBlock(): Block {
    return createBlock(
      {
        header: {
          number: this.blockNumber,
          timestamp: this.blockTimestamp,
          gasLimit: 30_000_000n,
          baseFeePerGas: 1_000_000_000n,
        },
      },
      { common: this.common }
    );
  }

  async getBalance(address: `0x${string}`): Promise<bigint> {
    await this.init();
    const account = await this.vm.stateManager.getAccount(
      createAddressFromString(address)
    );
    return account?.balance ?? 0n;
  }

  async getAccounts(): Promise<EvmAccount[]> {
    await this.init();
    const results: EvmAccount[] = [];
    for (const acc of SANDBOX_ACCOUNTS) {
      const balanceWei = await this.getBalance(acc.address);
      results.push({ ...acc, balanceWei });
    }
    return results;
  }

  private getPrivateKey(from: `0x${string}`): Uint8Array {
    const found = SANDBOX_ACCOUNTS.find(
      (a) => a.address.toLowerCase() === from.toLowerCase()
    );
    if (!found) {
      throw new Error(`Unknown sandbox sender address: ${from}`);
    }
    return hexToBytes(found.privateKey);
  }

  private decodeLogs(
    rawLogs: readonly [Uint8Array, Uint8Array[], Uint8Array][],
    primaryAbi?: Abi
  ): DecodedLog[] {
    const abisToTry = primaryAbi ? [primaryAbi, ...this.knownAbis] : this.knownAbis;
    return rawLogs.map(([addrBytes, topicBytesArr, dataBytes]) => {
      const address = bytesToHex(addrBytes) as `0x${string}`;
      const topics = topicBytesArr.map((t) => bytesToHex(t) as `0x${string}`);
      const data = bytesToHex(dataBytes) as `0x${string}`;

      for (const abi of abisToTry) {
        if (topics.length === 0) break;
        try {
          const decoded = decodeEventLog({
            abi,
            data,
            topics: topics as [`0x${string}`, ...`0x${string}`[]],
          });
          return {
            address,
            eventName: decoded.eventName ?? "Event",
            args: (decoded.args as unknown as Record<string, unknown>) ?? {},
            topics,
            data,
          };
        } catch {
          // Try next ABI
        }
      }

      return {
        address,
        eventName: "RawLog",
        args: {},
        topics,
        data,
      };
    });
  }

  async deploy(params: {
    abi: AbiItem[];
    bytecode: `0x${string}`;
    args?: unknown[];
    from?: `0x${string}`;
    valueWei?: bigint;
  }): Promise<TxExecutionResult> {
    await this.init();
    const from = params.from ?? SANDBOX_ACCOUNTS[0].address;
    const abi = params.abi as unknown as Abi;
    this.registerAbi(params.abi);

    let deployData: `0x${string}`;
    try {
      deployData = encodeDeployData({
        abi,
        bytecode: params.bytecode,
        args: params.args ?? [],
      });
    } catch (err) {
      return {
        success: false,
        rawReturnData: "0x",
        gasUsed: 0n,
        logs: [],
        error: err instanceof Error ? err.message : String(err),
      };
    }

    const fromAddr = createAddressFromString(from);
    const senderAcc = await this.vm.stateManager.getAccount(fromAddr);
    const nonce = senderAcc?.nonce ?? 0n;

    const tx = createLegacyTx(
      {
        nonce,
        gasPrice: DEFAULT_GAS_PRICE,
        gasLimit: DEFAULT_GAS_LIMIT,
        value: params.valueWei ?? 0n,
        data: hexToBytes(deployData),
      },
      { common: this.common }
    ).sign(this.getPrivateKey(from));

    const result = await runTx(this.vm, {
      tx,
      block: this.currentBlock(),
      skipHardForkValidation: true,
    });

    const execErr = result.execResult.exceptionError;
    const returnBytes = result.execResult.returnValue;
    const logs = this.decodeLogs(result.execResult.logs ?? [], abi);
    const txHash = bytesToHex(tx.hash()) as `0x${string}`;

    if (execErr) {
      const revertReason = decodeRevertReason(returnBytes, [abi, ...this.knownAbis]);
      return {
        success: false,
        txHash,
        rawReturnData: bytesToHex(returnBytes) as `0x${string}`,
        gasUsed: result.totalGasSpent,
        logs,
        error: revertReason,
        revertReason,
      };
    }

    const contractAddress = result.createdAddress
      ? (result.createdAddress.toString() as `0x${string}`)
      : undefined;

    return {
      success: true,
      txHash,
      contractAddress,
      rawReturnData: bytesToHex(returnBytes) as `0x${string}`,
      gasUsed: result.totalGasSpent,
      logs,
    };
  }

  async callView(params: {
    to: `0x${string}`;
    abi: AbiItem[];
    functionName: string;
    args?: unknown[];
    from?: `0x${string}`;
  }): Promise<TxExecutionResult> {
    await this.init();
    const from = params.from ?? SANDBOX_ACCOUNTS[0].address;
    const abi = params.abi as unknown as Abi;

    let data: `0x${string}`;
    try {
      data = encodeFunctionData({
        abi,
        functionName: params.functionName,
        args: params.args ?? [],
      });
    } catch (err) {
      return {
        success: false,
        rawReturnData: "0x",
        gasUsed: 0n,
        logs: [],
        error: err instanceof Error ? err.message : String(err),
      };
    }

    const res = await this.vm.evm.runCall({
      to: createAddressFromString(params.to),
      caller: createAddressFromString(from),
      origin: createAddressFromString(from),
      data: hexToBytes(data),
      gasLimit: DEFAULT_GAS_LIMIT,
      block: this.currentBlock(),
      isStatic: true,
    });

    const returnBytes = res.execResult.returnValue;
    const rawHex = bytesToHex(returnBytes) as `0x${string}`;

    if (res.execResult.exceptionError) {
      const revertReason = decodeRevertReason(returnBytes, [abi, ...this.knownAbis]);
      return {
        success: false,
        rawReturnData: rawHex,
        gasUsed: res.execResult.executionGasUsed,
        logs: [],
        error: revertReason,
        revertReason,
      };
    }

    let decoded: unknown = rawHex;
    try {
      decoded = decodeFunctionResult({
        abi,
        functionName: params.functionName,
        data: rawHex,
      });
    } catch {
      // Keep raw hex if void or non-standard return
    }

    return {
      success: true,
      returnValue: decoded,
      rawReturnData: rawHex,
      gasUsed: res.execResult.executionGasUsed,
      logs: [],
    };
  }

  async sendTx(params: {
    to: `0x${string}`;
    abi: AbiItem[];
    functionName: string;
    args?: unknown[];
    from?: `0x${string}`;
    valueWei?: bigint;
  }): Promise<TxExecutionResult> {
    await this.init();
    const from = params.from ?? SANDBOX_ACCOUNTS[0].address;
    const abi = params.abi as unknown as Abi;

    let data: `0x${string}`;
    try {
      data = encodeFunctionData({
        abi,
        functionName: params.functionName,
        args: params.args ?? [],
      });
    } catch (err) {
      return {
        success: false,
        rawReturnData: "0x",
        gasUsed: 0n,
        logs: [],
        error: err instanceof Error ? err.message : String(err),
      };
    }

    const fromAddr = createAddressFromString(from);
    const senderAcc = await this.vm.stateManager.getAccount(fromAddr);
    const nonce = senderAcc?.nonce ?? 0n;

    const tx = createLegacyTx(
      {
        nonce,
        gasPrice: DEFAULT_GAS_PRICE,
        gasLimit: DEFAULT_GAS_LIMIT,
        to: createAddressFromString(params.to),
        value: params.valueWei ?? 0n,
        data: hexToBytes(data),
      },
      { common: this.common }
    ).sign(this.getPrivateKey(from));

    const result = await runTx(this.vm, {
      tx,
      block: this.currentBlock(),
      skipHardForkValidation: true,
    });

    const returnBytes = result.execResult.returnValue;
    const rawHex = bytesToHex(returnBytes) as `0x${string}`;
    const logs = this.decodeLogs(result.execResult.logs ?? [], abi);
    const txHash = bytesToHex(tx.hash()) as `0x${string}`;

    if (result.execResult.exceptionError) {
      const revertReason = decodeRevertReason(returnBytes, [abi, ...this.knownAbis]);
      return {
        success: false,
        txHash,
        rawReturnData: rawHex,
        gasUsed: result.totalGasSpent,
        logs,
        error: revertReason,
        revertReason,
      };
    }

    let decoded: unknown = undefined;
    if (rawHex !== "0x") {
      try {
        decoded = decodeFunctionResult({
          abi,
          functionName: params.functionName,
          data: rawHex,
        });
      } catch {
        decoded = rawHex;
      }
    }

    return {
      success: true,
      txHash,
      returnValue: decoded,
      rawReturnData: rawHex,
      gasUsed: result.totalGasSpent,
      logs,
    };
  }

  async sendRawEth(params: {
    to: `0x${string}`;
    from?: `0x${string}`;
    valueWei: bigint;
    data?: `0x${string}`;
  }): Promise<TxExecutionResult> {
    await this.init();
    const from = params.from ?? SANDBOX_ACCOUNTS[0].address;
    const fromAddr = createAddressFromString(from);
    const senderAcc = await this.vm.stateManager.getAccount(fromAddr);
    const nonce = senderAcc?.nonce ?? 0n;

    const tx = createLegacyTx(
      {
        nonce,
        gasPrice: DEFAULT_GAS_PRICE,
        gasLimit: DEFAULT_GAS_LIMIT,
        to: createAddressFromString(params.to),
        value: params.valueWei,
        data: params.data ? hexToBytes(params.data) : new Uint8Array(),
      },
      { common: this.common }
    ).sign(this.getPrivateKey(from));

    const result = await runTx(this.vm, {
      tx,
      block: this.currentBlock(),
      skipHardForkValidation: true,
    });

    const returnBytes = result.execResult.returnValue;
    const rawHex = bytesToHex(returnBytes) as `0x${string}`;
    const logs = this.decodeLogs(result.execResult.logs ?? []);
    const txHash = bytesToHex(tx.hash()) as `0x${string}`;

    if (result.execResult.exceptionError) {
      const revertReason = decodeRevertReason(returnBytes, this.knownAbis);
      return {
        success: false,
        txHash,
        rawReturnData: rawHex,
        gasUsed: result.totalGasSpent,
        logs,
        error: revertReason,
        revertReason,
      };
    }

    return {
      success: true,
      txHash,
      rawReturnData: rawHex,
      gasUsed: result.totalGasSpent,
      logs,
    };
  }
}

import {
  decodeErrorResult,
  formatUnits,
  getCreate2Address,
  isAddress,
  isHex,
  keccak256,
  pad,
  parseAbi,
  parseUnits,
  toBytes,
  type Hex,
} from "viem";

export type KeccakMode = "signature" | "utf8" | "hex";
export type EthUnit =
  | "wei"
  | "kwei"
  | "mwei"
  | "gwei"
  | "szabo"
  | "finney"
  | "eth";

export const ETH_UNIT_DECIMALS: Record<EthUnit, number> = {
  wei: 0,
  kwei: 3,
  mwei: 6,
  gwei: 9,
  szabo: 12,
  finney: 15,
  eth: 18,
};

export const ETH_UNIT_LABELS: Record<EthUnit, string> = {
  wei: "Wei (1)",
  kwei: "Kwei / Babbage (10³)",
  mwei: "Mwei / Lovelace (10⁶)",
  gwei: "Gwei / Shannon (10⁹)",
  szabo: "Szabo (10¹²)",
  finney: "Finney (10¹⁵)",
  eth: "Ether / ETH (10¹⁸)",
};

export function normalizeCanonicalSignature(raw: string): string {
  return raw
    .trim()
    .replace(/^(function|event|error)\s+/i, "")
    .replace(/\s+/g, "");
}

export function computeKeccakAndSelector(
  input: string,
  mode: KeccakMode
):
  | {
      ok: true;
      normalized: string;
      fullHash: Hex;
      selector4Byte: string;
      byteLength: number;
    }
  | { ok: false; error: string } {
  if (mode === "signature") {
    const normalized = normalizeCanonicalSignature(input);
    if (!normalized) {
      return { ok: false, error: "Enter a Solidity signature (e.g. transfer(address,uint256))." };
    }
    const bytes = toBytes(normalized);
    const fullHash = keccak256(bytes);
    return {
      ok: true,
      normalized,
      fullHash,
      selector4Byte: fullHash.slice(0, 10),
      byteLength: bytes.length,
    };
  }

  if (mode === "utf8") {
    const bytes = toBytes(input);
    const fullHash = keccak256(bytes);
    return {
      ok: true,
      normalized: input,
      fullHash,
      selector4Byte: fullHash.slice(0, 10),
      byteLength: bytes.length,
    };
  }

  const trimmed = input.trim();
  const candidate = trimmed.startsWith("0x") || trimmed.startsWith("0X")
    ? trimmed
    : `0x${trimmed}`;
  if (!isHex(candidate) || (candidate.length - 2) % 2 !== 0) {
    return { ok: false, error: "Hex input must contain an even number of hexadecimal digits." };
  }
  const bytes = toBytes(candidate);
  const fullHash = keccak256(bytes);
  return {
    ok: true,
    normalized: candidate.toLowerCase(),
    fullHash,
    selector4Byte: fullHash.slice(0, 10),
    byteLength: bytes.length,
  };
}

export function computeCreate2(params: {
  deployer: string;
  salt: string;
  saltMode: "hex" | "text";
  code: string;
  codeMode: "hash" | "bytecode";
}):
  | {
      ok: true;
      address: `0x${string}`;
      saltBytes32: Hex;
      initCodeHash: Hex;
      preimage: string;
    }
  | { ok: false; error: string } {
  const deployer = params.deployer.trim();
  if (!isAddress(deployer)) {
    return { ok: false, error: "Deployer must be a valid 20-byte Ethereum address (0x...)." };
  }

  let saltBytes32: Hex;
  if (params.saltMode === "text") {
    saltBytes32 = keccak256(toBytes(params.salt));
  } else {
    const rawSalt = params.salt.trim() || "0x0";
    const hexSalt = rawSalt.startsWith("0x") || rawSalt.startsWith("0X")
      ? rawSalt
      : `0x${rawSalt}`;
    if (!isHex(hexSalt) || hexSalt.length > 66) {
      return { ok: false, error: "Hex salt must be valid hexadecimal up to 32 bytes (64 hex chars)." };
    }
    const evenSalt = ((hexSalt.length - 2) % 2 === 1
      ? `0x0${hexSalt.slice(2)}`
      : hexSalt) as Hex;
    saltBytes32 = pad(evenSalt, { size: 32, dir: "left" });
  }

  let initCodeHash: Hex;
  const rawCode = params.code.trim();
  const hexCode = rawCode.startsWith("0x") || rawCode.startsWith("0X")
    ? rawCode
    : `0x${rawCode}`;
  if (params.codeMode === "hash") {
    if (!isHex(hexCode) || hexCode.length !== 66) {
      return { ok: false, error: "Init code hash must be exactly 32 bytes (0x + 64 hex chars)." };
    }
    initCodeHash = hexCode.toLowerCase() as Hex;
  } else {
    if (!isHex(hexCode) || (hexCode.length - 2) % 2 !== 0) {
      return { ok: false, error: "Init bytecode must be valid even-length hexadecimal." };
    }
    initCodeHash = keccak256(toBytes(hexCode));
  }

  const address = getCreate2Address({
    from: deployer,
    salt: saltBytes32,
    bytecodeHash: initCodeHash,
  });

  const preimage = `0xff${deployer.slice(2).toLowerCase()}${saltBytes32.slice(2)}${initCodeHash.slice(2)}`;
  return { ok: true, address, saltBytes32, initCodeHash, preimage };
}

export function convertEthUnits(
  amount: string,
  unit: EthUnit
): { ok: true; wei: bigint; values: Record<EthUnit, string> } | { ok: false; error: string } {
  const cleaned = amount.trim();
  if (!cleaned) {
    return { ok: false, error: "Enter a numeric amount." };
  }
  if (!/^\d+(\.\d+)?$/.test(cleaned)) {
    return { ok: false, error: "Amount must be a non-negative decimal number." };
  }
  try {
    const wei = parseUnits(cleaned, ETH_UNIT_DECIMALS[unit]);
    const values = {} as Record<EthUnit, string>;
    for (const u of Object.keys(ETH_UNIT_DECIMALS) as EthUnit[]) {
      values[u] = formatUnits(wei, ETH_UNIT_DECIMALS[u]);
    }
    return { ok: true, wei, values };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid numeric precision for selected unit.",
    };
  }
}

export function estimateGasCost(
  gasUsed: string,
  gweiPrice: string
): { ok: true; wei: string; gwei: string; eth: string } | { ok: false; error: string } {
  const gasStr = gasUsed.trim();
  const priceStr = gweiPrice.trim();
  if (!/^\d+$/.test(gasStr)) {
    return { ok: false, error: "Gas used must be a non-negative integer." };
  }
  if (!/^\d+(\.\d+)?$/.test(priceStr)) {
    return { ok: false, error: "Gas price (Gwei) must be a non-negative decimal number." };
  }
  try {
    const gas = BigInt(gasStr);
    const priceWei = parseUnits(priceStr, 9);
    const totalWei = gas * priceWei;
    return {
      ok: true,
      wei: totalWei.toString(),
      gwei: formatUnits(totalWei, 9),
      eth: formatUnits(totalWei, 18),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid gas parameters.",
    };
  }
}

export const SOLIDITY_PANIC_CODES: Record<string, string> = {
  "0x00": "Generic compiler-inserted panic.",
  "0x01": "assert() condition evaluated to false.",
  "0x11": "Arithmetic operation resulted in underflow or overflow outside unchecked block.",
  "0x12": "Division or modulo by zero.",
  "0x21": "Converted a value that is too big or negative into an enum type.",
  "0x22": "Accessed a storage byte array that is incorrectly encoded.",
  "0x31": "Called .pop() on an empty array.",
  "0x32": "Array, bytesN, or slice index access is out of bounds.",
  "0x41": "Allocated too much memory or created an array that is too large.",
  "0x51": "Called a zero-initialized variable of internal function type.",
};

function formatDecodedValue(val: unknown): string {
  if (typeof val === "bigint") return val.toString();
  if (Array.isArray(val)) return `[${val.map(formatDecodedValue).join(", ")}]`;
  if (val && typeof val === "object") {
    try {
      return JSON.stringify(val, (_, v) =>
        typeof v === "bigint" ? v.toString() : v
      );
    } catch {
      return String(val);
    }
  }
  return String(val);
}

export function decodeRevertPayload(
  dataHex: string,
  customErrorSig = ""
):
  | {
      ok: true;
      selector: string;
      kind: "Error(string)" | "Panic(uint256)" | "Custom Error";
      errorName: string;
      summary: string;
      args: { label: string; value: string }[];
    }
  | { ok: false; selector?: string; error: string } {
  const trimmed = dataHex.trim();
  const hex = trimmed.startsWith("0x") || trimmed.startsWith("0X")
    ? trimmed
    : `0x${trimmed}`;

  if (!isHex(hex) || hex.length < 10 || (hex.length - 2) % 2 !== 0) {
    return {
      ok: false,
      error: "Revert data must be even-length hexadecimal starting with a 4-byte selector (≥ 10 chars).",
    };
  }

  const normalizedHex = hex.toLowerCase() as Hex;
  const selector = normalizedHex.slice(0, 10);

  if (selector === "0x08c379a0" || selector === "0x4e487b71") {
    try {
      const decoded = decodeErrorResult({ data: normalizedHex });
      if (selector === "0x08c379a0") {
        const message = formatDecodedValue(decoded.args?.[0] ?? "");
        return {
          ok: true,
          selector,
          kind: "Error(string)",
          errorName: "Error",
          summary: message,
          args: [{ label: "reason (string)", value: message }],
        };
      }
      const codeBig = BigInt(String(decoded.args?.[0] ?? 0));
      const codeHex = `0x${codeBig.toString(16).padStart(2, "0")}`;
      const explanation =
        SOLIDITY_PANIC_CODES[codeHex] ?? "Unrecognized Solidity panic code.";
      return {
        ok: true,
        selector,
        kind: "Panic(uint256)",
        errorName: "Panic",
        summary: `Code ${codeHex} — ${explanation}`,
        args: [
          { label: "code (uint256)", value: `${codeBig.toString()} (${codeHex})` },
          { label: "meaning", value: explanation },
        ],
      };
    } catch (err) {
      return {
        ok: false,
        selector,
        error: err instanceof Error ? err.message : "Failed to decode standard revert payload.",
      };
    }
  }

  const trimmedSig = customErrorSig.trim();
  if (!trimmedSig) {
    return {
      ok: false,
      selector,
      error: `Unknown custom error selector ${selector}. Paste the Solidity error signature below (e.g. error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)).`,
    };
  }

  const abiSig = trimmedSig.startsWith("error ")
    ? trimmedSig
    : `error ${trimmedSig.replace(/^(function|event)\s+/i, "")}`;
  try {
    const abi = parseAbi([abiSig]);
    const decoded = decodeErrorResult({ abi, data: normalizedHex });
    const rawArgs = Array.isArray(decoded.args) ? decoded.args : [];
    const args = rawArgs.map((arg, idx) => ({
      label: `arg[${idx}]`,
      value: formatDecodedValue(arg),
    }));
    return {
      ok: true,
      selector,
      kind: "Custom Error",
      errorName: decoded.errorName,
      summary: `${decoded.errorName}(${args.map((a) => a.value).join(", ")})`,
      args,
    };
  } catch (err) {
    return {
      ok: false,
      selector,
      error: err instanceof Error ? err.message : "Selector or arguments did not match the custom error signature.",
    };
  }
}

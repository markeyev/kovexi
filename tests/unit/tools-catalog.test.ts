import { describe, expect, it } from "vitest";
import { encodeErrorResult, parseAbi } from "viem";
import { BUILD_LEVELS } from "@/data/build/levels";
import { PROTOCOL_DECONSTRUCTIONS } from "@/data/deconstruct/protocols";
import { THEORY_MODULES } from "@/data/theory/modules";
import { EVM_TOOLS } from "@/data/tools/catalog";
import {
  computeCreate2,
  computeKeccakAndSelector,
  convertEthUnits,
  decodeRevertPayload,
  estimateGasCost,
} from "@/lib/tools/evmCalculators";
import { parseToolParams, serializeToolParams } from "@/lib/tools/urlState";

describe("Standalone EVM Tools SEO Catalog", () => {
  it("exposes 13 unique tools with optimal SEO snippet lengths", () => {
    expect(EVM_TOOLS).toHaveLength(13);
    const ids = new Set(EVM_TOOLS.map((t) => t.id));
    expect(ids.size).toBe(EVM_TOOLS.length);

    for (const tool of EVM_TOOLS) {
      expect(tool.description.length).toBeGreaterThanOrEqual(80);
      expect(tool.description.length).toBeLessThanOrEqual(160);
      expect(tool.ogDescription.length).toBeLessThanOrEqual(125);
      expect(tool.keywords.length).toBeGreaterThanOrEqual(3);
      expect(tool.highlights.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("links every tool to valid Theory, Build, and Deconstruct entities", () => {
    const theoryIds = new Set(THEORY_MODULES.map((m) => m.id));
    const buildIds = new Set(BUILD_LEVELS.map((l) => l.id));
    const protocolIds = new Set(PROTOCOL_DECONSTRUCTIONS.map((p) => p.id));

    for (const tool of EVM_TOOLS) {
      expect(theoryIds.has(tool.relatedTheoryId)).toBe(true);
      expect(buildIds.has(tool.relatedBuildId)).toBe(true);
      expect(protocolIds.has(tool.relatedProtocolId)).toBe(true);
    }
  });
});

describe("URL State Helpers", () => {
  it("round-trips non-default query parameters and omits defaults", () => {
    const defaults = { mode: "signature", input: "transfer(address,uint256)" };
    expect(serializeToolParams(defaults, defaults)).toBe("");

    const qs = serializeToolParams(
      { mode: "utf8", input: "hello ethereum" },
      defaults
    );
    expect(qs).toBe("?mode=utf8&input=hello+ethereum");
    expect(parseToolParams(qs, defaults)).toEqual({
      mode: "utf8",
      input: "hello ethereum",
    });
    expect(parseToolParams("?unknown=1&mode=hex", defaults)).toEqual({
      mode: "hex",
      input: "transfer(address,uint256)",
    });
  });
});

describe("EVM Calculator Utilities", () => {
  it("computes canonical Keccak-256 hashes and 4-byte selectors", () => {
    const transfer = computeKeccakAndSelector(
      "function transfer(address, uint256)",
      "signature"
    );
    expect(transfer.ok).toBe(true);
    if (transfer.ok) {
      expect(transfer.normalized).toBe("transfer(address,uint256)");
      expect(transfer.selector4Byte).toBe("0xa9059cbb");
    }

    const approve = computeKeccakAndSelector("approve(address,uint256)", "signature");
    expect(approve.ok).toBe(true);
    if (approve.ok) {
      expect(approve.selector4Byte).toBe("0x095ea7b3");
    }
  });

  it("computes deterministic CREATE2 addresses", () => {
    const res = computeCreate2({
      deployer: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
      salt: "0x01",
      saltMode: "hex",
      code: "0x60006000fd",
      codeMode: "bytecode",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.address).toMatch(/^0x[a-fA-F0-9]{40}$/);
      expect(res.saltBytes32).toHaveLength(66);
      expect(res.initCodeHash).toHaveLength(66);
    }

    const bad = computeCreate2({
      deployer: "not-an-address",
      salt: "0x01",
      saltMode: "hex",
      code: "0x",
      codeMode: "bytecode",
    });
    expect(bad.ok).toBe(false);
  });

  it("converts ETH denominations exactly and estimates gas cost", () => {
    const conv = convertEthUnits("1.5", "eth");
    expect(conv.ok).toBe(true);
    if (conv.ok) {
      expect(conv.values.wei).toBe("1500000000000000000");
      expect(conv.values.gwei).toBe("1500000000");
      expect(conv.values.finney).toBe("1500");
    }

    const gas = estimateGasCost("21000", "20");
    expect(gas.ok).toBe(true);
    if (gas.ok) {
      expect(gas.gwei).toBe("420000");
      expect(gas.eth).toBe("0.00042");
    }
  });

  it("decodes Error(string), Panic(uint256), and custom Solidity errors", () => {
    const errHex = encodeErrorResult({
      abi: parseAbi(["error Error(string message)"]),
      errorName: "Error",
      args: ["Denied"],
    });
    const decodedErr = decodeRevertPayload(errHex);
    expect(decodedErr.ok).toBe(true);
    if (decodedErr.ok) {
      expect(decodedErr.kind).toBe("Error(string)");
      expect(decodedErr.summary).toBe("Denied");
    }

    const panicHex = encodeErrorResult({
      abi: parseAbi(["error Panic(uint256 code)"]),
      errorName: "Panic",
      args: [BigInt(0x11)],
    });
    const decodedPanic = decodeRevertPayload(panicHex);
    expect(decodedPanic.ok).toBe(true);
    if (decodedPanic.ok) {
      expect(decodedPanic.kind).toBe("Panic(uint256)");
      expect(decodedPanic.summary).toContain("0x11");
    }

    const customAbi = parseAbi([
      "error OwnableUnauthorizedAccount(address account)",
    ]);
    const customHex = encodeErrorResult({
      abi: customAbi,
      errorName: "OwnableUnauthorizedAccount",
      args: ["0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"],
    });
    const decodedCustom = decodeRevertPayload(
      customHex,
      "OwnableUnauthorizedAccount(address)"
    );
    expect(decodedCustom.ok).toBe(true);
    if (decodedCustom.ok) {
      expect(decodedCustom.kind).toBe("Custom Error");
      expect(decodedCustom.errorName).toBe("OwnableUnauthorizedAccount");
    }
  });
});

import { describe, expect, it } from "vitest";
import { PROTOCOL_DECONSTRUCTIONS } from "@/data/deconstruct/protocols";
import { compileSolidity } from "@/lib/sandbox/compiler";
import { SandboxEVM } from "@/lib/sandbox/evm";

describe("Stream 3 Real-World Protocol Sandbox Forks", () => {
  for (const protocol of PROTOCOL_DECONSTRUCTIONS) {
    it(`${protocol.id}: compiles cleanly with solc 0.8.28 and deploys in SandboxEVM`, async () => {
      const compiled = await compileSolidity(protocol.sandboxFork.files);
      expect(compiled.errors).toEqual([]);
      expect(compiled.success).toBe(true);
      expect(compiled.contracts.length).toBeGreaterThan(0);

      // Deploy zero-arg contracts directly to verify runtime init bytecode
      const evm = new SandboxEVM();
      for (const c of compiled.contracts) {
        const ctor = c.abi.find((item) => item.type === "constructor") as
          | { inputs?: unknown[] }
          | undefined;
        if (!ctor || !ctor.inputs || ctor.inputs.length === 0) {
          const dep = await evm.deploy({ abi: c.abi, bytecode: c.bytecode });
          expect(dep.success, `Failed deploying ${c.name}: ${dep.error}`).toBe(
            true
          );
          expect(dep.contractAddress).toBeDefined();
        }
      }
    });
  }
});

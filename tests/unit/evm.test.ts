import { describe, expect, it } from "vitest";
import { parseEther } from "viem";
import { compileSolidity } from "@/lib/sandbox/compiler";
import { SANDBOX_ACCOUNTS, SandboxEVM } from "@/lib/sandbox/evm";

describe("In-Browser SandboxEVM (Cancun Hardfork)", () => {
  it("deploys a contract, executes state/view calls, decodes events & custom errors", async () => {
    const compiled = await compileSolidity({
      "Counter.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Counter {
    uint256 public count;
    error Underflow();
    event CountChanged(uint256 indexed newCount, address indexed actor);

    constructor(uint256 initial) {
        count = initial;
    }

    function inc() external {
        count += 1;
        emit CountChanged(count, msg.sender);
    }

    function dec() external {
        if (count == 0) revert Underflow();
        count -= 1;
        emit CountChanged(count, msg.sender);
    }
}`,
    });

    expect(compiled.success).toBe(true);
    const artifact = compiled.contracts[0];

    const evm = new SandboxEVM();
    const deployRes = await evm.deploy({
      abi: artifact.abi,
      bytecode: artifact.bytecode,
      args: [0n],
      from: SANDBOX_ACCOUNTS[0].address,
    });

    expect(deployRes.success).toBe(true);
    expect(deployRes.contractAddress).toBeDefined();
    const addr = deployRes.contractAddress!;

    // Trigger custom error Underflow()
    const failDec = await evm.sendTx({
      to: addr,
      abi: artifact.abi,
      functionName: "dec",
      from: SANDBOX_ACCOUNTS[1].address,
    });
    expect(failDec.success).toBe(false);
    expect(failDec.revertReason).toContain("Underflow");

    // Increment and verify event + view call
    const incRes = await evm.sendTx({
      to: addr,
      abi: artifact.abi,
      functionName: "inc",
      from: SANDBOX_ACCOUNTS[1].address,
    });
    expect(incRes.success).toBe(true);
    expect(incRes.gasUsed).toBeGreaterThan(21_000n);
    expect(incRes.logs).toHaveLength(1);
    expect(incRes.logs[0].eventName).toBe("CountChanged");
    expect(incRes.logs[0].args.newCount).toBe(1n);

    const viewRes = await evm.callView({
      to: addr,
      abi: artifact.abi,
      functionName: "count",
    });
    expect(viewRes.success).toBe(true);
    expect(viewRes.returnValue).toBe(1n);
  });

  it("supports payable ETH transfers, receive(), and block.timestamp time-warp", async () => {
    const compiled = await compileSolidity({
      "TimeVault.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract TimeVault {
    mapping(address => uint256) public balances;
    uint256 public unlockTime;

    constructor(uint256 lockDuration) {
        unlockTime = block.timestamp + lockDuration;
    }

    receive() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw() external {
        require(block.timestamp >= unlockTime, "Locked");
        uint256 amount = balances[msg.sender];
        require(amount > 0, "Zero");
        balances[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "Transfer failed");
    }
}`,
    });

    expect(compiled.success).toBe(true);
    const artifact = compiled.contracts[0];
    const evm = new SandboxEVM();

    const dep = await evm.deploy({
      abi: artifact.abi,
      bytecode: artifact.bytecode,
      args: [3600n],
    });
    expect(dep.success).toBe(true);
    const vaultAddr = dep.contractAddress!;

    // Send 1.5 ETH via receive()
    const depositRes = await evm.sendRawEth({
      to: vaultAddr,
      from: SANDBOX_ACCOUNTS[1].address,
      valueWei: parseEther("1.5"),
    });
    expect(depositRes.success).toBe(true);
    expect(await evm.getBalance(vaultAddr)).toBe(parseEther("1.5"));

    // Withdraw before unlock fails
    const earlyWithdraw = await evm.sendTx({
      to: vaultAddr,
      abi: artifact.abi,
      functionName: "withdraw",
      from: SANDBOX_ACCOUNTS[1].address,
    });
    expect(earlyWithdraw.success).toBe(false);
    expect(earlyWithdraw.revertReason).toContain("Locked");

    // Time-warp 3601 seconds and withdraw succeeds
    evm.advanceTime(3601);
    const okWithdraw = await evm.sendTx({
      to: vaultAddr,
      abi: artifact.abi,
      functionName: "withdraw",
      from: SANDBOX_ACCOUNTS[1].address,
    });
    expect(okWithdraw.success).toBe(true);
    expect(await evm.getBalance(vaultAddr)).toBe(0n);
  });

  it("supports Cancun transient storage opcodes (TSTORE / TLOAD)", async () => {
    const compiled = await compileSolidity({
      "TransientLock.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract TransientLock {
    uint256 public value;
    function ping() external returns (uint256 out) {
        assembly {
            tstore(0, 42)
            out := tload(0)
        }
        value = out;
    }
}`,
    });
    expect(compiled.success).toBe(true);
    const evm = new SandboxEVM();
    const dep = await evm.deploy({
      abi: compiled.contracts[0].abi,
      bytecode: compiled.contracts[0].bytecode,
    });
    expect(dep.success).toBe(true);
    const tx = await evm.sendTx({
      to: dep.contractAddress!,
      abi: compiled.contracts[0].abi,
      functionName: "ping",
    });
    expect(tx.success).toBe(true);
    expect(tx.returnValue).toBe(42n);
  });
});

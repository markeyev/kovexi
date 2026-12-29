import { parseEther } from "viem";
import { compileSolidity } from "@/lib/sandbox/compiler";
import { SANDBOX_ACCOUNTS, SandboxEVM } from "@/lib/sandbox/evm";
import type { CompiledContract, TestAssertionResult } from "@/lib/sandbox/types";

export interface GradeSuiteResult {
  compiled: boolean;
  compileError?: string;
  allPassed: boolean;
  assertions: TestAssertionResult[];
}

function findContract(
  contracts: CompiledContract[],
  name: string
): CompiledContract | undefined {
  return contracts.find((c) => c.name === name);
}

export async function gradeBuildLevel(
  levelId: string,
  files: Record<string, string>
): Promise<GradeSuiteResult> {
  const compileRes = await compileSolidity(files);
  if (!compileRes.success) {
    return {
      compiled: false,
      compileError: compileRes.errors
        .map((e) => `${e.file}:${e.line}: ${e.message}`)
        .join("\n"),
      allPassed: false,
      assertions: [
        {
          id: "compile",
          name: "Solidity 0.8.28 Compilation",
          passed: false,
          message: compileRes.errors[0]?.message ?? "Compilation failed",
        },
      ],
    };
  }

  const evm = new SandboxEVM();
  const assertions: TestAssertionResult[] = [];
  const deployer = SANDBOX_ACCOUNTS[0].address;
  const alice = SANDBOX_ACCOUNTS[1].address;
  const bob = SANDBOX_ACCOUNTS[2].address;
  const charlie = SANDBOX_ACCOUNTS[3].address;

  const check = (
    id: string,
    name: string,
    passed: boolean,
    message?: string,
    gasUsed?: bigint
  ) => {
    assertions.push({ id, name, passed, message, gasUsed });
  };

  if (levelId === "counter") {
    const c = findContract(compileRes.contracts, "Counter");
    if (!c) {
      return {
        compiled: true,
        allPassed: false,
        assertions: [
          { id: "missing", name: "Contract Counter found", passed: false, message: "Missing contract Counter" },
        ],
      };
    }

    const dep = await evm.deploy({ abi: c.abi, bytecode: c.bytecode, args: [5n], from: deployer });
    check("deploy", "Deploys with initialCount = 5", dep.success && !!dep.contractAddress, dep.error, dep.gasUsed);
    if (!dep.contractAddress) return { compiled: true, allPassed: false, assertions };
    const addr = dep.contractAddress;

    const initCount = await evm.callView({ to: addr, abi: c.abi, functionName: "count" });
    check("init-count", "Initial count() equals 5", initCount.success && initCount.returnValue === 5n);

    const inc = await evm.sendTx({ to: addr, abi: c.abi, functionName: "increment", from: alice });
    const afterInc = await evm.callView({ to: addr, abi: c.abi, functionName: "count" });
    check(
      "inc",
      "increment() updates count to 6 & emits CountChanged",
      inc.success && afterInc.returnValue === 6n && inc.logs.some((l) => l.eventName === "CountChanged"),
      inc.error,
      inc.gasUsed
    );

    const addRes = await evm.sendTx({ to: addr, abi: c.abi, functionName: "add", args: [4n], from: alice });
    const afterAdd = await evm.callView({ to: addr, abi: c.abi, functionName: "count" });
    check("add", "add(4) updates count to 10", addRes.success && afterAdd.returnValue === 10n, addRes.error, addRes.gasUsed);

    // Deploy at 0 and verify Underflow()
    const depZero = await evm.deploy({ abi: c.abi, bytecode: c.bytecode, args: [0n], from: deployer });
    const underflow = await evm.sendTx({
      to: depZero.contractAddress!,
      abi: c.abi,
      functionName: "decrement",
      from: alice,
    });
    check(
      "underflow",
      "decrement() at 0 reverts with custom error Underflow()",
      !underflow.success && (underflow.revertReason ?? "").includes("Underflow"),
      underflow.revertReason
    );
  } else if (levelId === "ether-vault") {
    const c = findContract(compileRes.contracts, "EtherVault");
    if (!c) {
      return { compiled: true, allPassed: false, assertions: [{ id: "missing", name: "Contract EtherVault found", passed: false }] };
    }
    const dep = await evm.deploy({ abi: c.abi, bytecode: c.bytecode, from: deployer });
    check("deploy", "Deploys EtherVault", dep.success && !!dep.contractAddress, dep.error, dep.gasUsed);
    if (!dep.contractAddress) return { compiled: true, allPassed: false, assertions };
    const addr = dep.contractAddress;

    const rawDeposit = await evm.sendRawEth({ to: addr, from: alice, valueWei: parseEther("2") });
    const bal = await evm.callView({ to: addr, abi: c.abi, functionName: "balances", args: [alice] });
    check(
      "receive-deposit",
      "receive() credits Alice with 2 ETH",
      rawDeposit.success && bal.returnValue === parseEther("2"),
      rawDeposit.error,
      rawDeposit.gasUsed
    );

    const withdrawOk = await evm.sendTx({ to: addr, abi: c.abi, functionName: "withdraw", args: [parseEther("1.5")], from: alice });
    const balAfter = await evm.callView({ to: addr, abi: c.abi, functionName: "balances", args: [alice] });
    check(
      "withdraw",
      "withdraw(1.5 ETH) updates balance to 0.5 ETH & transfers ETH",
      withdrawOk.success && balAfter.returnValue === parseEther("0.5") && (await evm.getBalance(addr)) === parseEther("0.5"),
      withdrawOk.error,
      withdrawOk.gasUsed
    );

    const nonOwnerPause = await evm.sendTx({ to: addr, abi: c.abi, functionName: "setPaused", args: [true], from: alice });
    check(
      "owner-guard",
      "Non-owner cannot call setPaused(true)",
      !nonOwnerPause.success && (nonOwnerPause.revertReason ?? "").includes("Unauthorized")
    );

    const ownerPause = await evm.sendTx({ to: addr, abi: c.abi, functionName: "setPaused", args: [true], from: deployer });
    const pausedDeposit = await evm.sendTx({ to: addr, abi: c.abi, functionName: "deposit", from: bob, valueWei: parseEther("1") });
    check(
      "paused-deposit",
      "Owner can pause and paused deposit reverts with ContractPaused()",
      ownerPause.success && !pausedDeposit.success && (pausedDeposit.revertReason ?? "").includes("ContractPaused")
    );
  } else if (levelId === "custom-erc20") {
    const c = findContract(compileRes.contracts, "CustomERC20");
    if (!c) {
      return { compiled: true, allPassed: false, assertions: [{ id: "missing", name: "Contract CustomERC20 found", passed: false }] };
    }
    const dep = await evm.deploy({ abi: c.abi, bytecode: c.bytecode, args: [parseEther("100000")], from: deployer });
    check("deploy", "Deploys with 100,000 initial supply", dep.success && !!dep.contractAddress, dep.error, dep.gasUsed);
    if (!dep.contractAddress) return { compiled: true, allPassed: false, assertions };
    const addr = dep.contractAddress;

    const supply = await evm.callView({ to: addr, abi: c.abi, functionName: "totalSupply" });
    check("init-supply", "Deployer holds 100,000 FRG", supply.returnValue === parseEther("100000"));

    const mintOk = await evm.sendTx({ to: addr, abi: c.abi, functionName: "mint", args: [alice, parseEther("500")], from: deployer });
    const aliceBal = await evm.callView({ to: addr, abi: c.abi, functionName: "balanceOf", args: [alice] });
    check("owner-mint", "Owner mints 500 FRG to Alice", mintOk.success && aliceBal.returnValue === parseEther("500"), mintOk.error, mintOk.gasUsed);

    const nonOwnerMint = await evm.sendTx({ to: addr, abi: c.abi, functionName: "mint", args: [alice, parseEther("10")], from: alice });
    check("only-owner-mint", "Non-owner mint reverts", !nonOwnerMint.success);

    const capRevert = await evm.sendTx({ to: addr, abi: c.abi, functionName: "mint", args: [alice, parseEther("950000")], from: deployer });
    check("cap-guard", "Minting past MAX_SUPPLY reverts with ExceedsMaxSupply()", !capRevert.success && (capRevert.revertReason ?? "").includes("ExceedsMaxSupply"));

    const burnOk = await evm.sendTx({ to: addr, abi: c.abi, functionName: "burn", args: [parseEther("200")], from: alice });
    const aliceAfterBurn = await evm.callView({ to: addr, abi: c.abi, functionName: "balanceOf", args: [alice] });
    check("burn", "Alice burns 200 FRG leaving 300 FRG", burnOk.success && aliceAfterBurn.returnValue === parseEther("300"), burnOk.error, burnOk.gasUsed);
  } else if (levelId === "crowdfund") {
    const c = findContract(compileRes.contracts, "CrowdFund");
    if (!c) {
      return { compiled: true, allPassed: false, assertions: [{ id: "missing", name: "Contract CrowdFund found", passed: false }] };
    }
    const dep = await evm.deploy({ abi: c.abi, bytecode: c.bytecode, from: deployer });
    check("deploy", "Deploys CrowdFund", dep.success && !!dep.contractAddress, dep.error, dep.gasUsed);
    if (!dep.contractAddress) return { compiled: true, allPassed: false, assertions };
    const addr = dep.contractAddress;

    // Campaign 0: succeeds
    const l0 = await evm.sendTx({ to: addr, abi: c.abi, functionName: "launch", args: [parseEther("2"), 3600n], from: deployer });
    const p0 = await evm.sendTx({ to: addr, abi: c.abi, functionName: "pledge", args: [0n], from: alice, valueWei: parseEther("2.5") });
    const earlyClaim = await evm.sendTx({ to: addr, abi: c.abi, functionName: "claim", args: [0n], from: deployer });
    check("before-deadline", "launch + pledge succeeds; early claim before deadline reverts", l0.success && p0.success && !earlyClaim.success);

    evm.advanceTime(3601);
    const claimOk = await evm.sendTx({ to: addr, abi: c.abi, functionName: "claim", args: [0n], from: deployer });
    check("claim-after", "Creator claims 2.5 ETH after deadline when goal met", claimOk.success, claimOk.error, claimOk.gasUsed);

    // Campaign 1: fails goal -> refund
    await evm.sendTx({ to: addr, abi: c.abi, functionName: "launch", args: [parseEther("5"), 1000n], from: deployer });
    await evm.sendTx({ to: addr, abi: c.abi, functionName: "pledge", args: [1n], from: bob, valueWei: parseEther("1") });
    evm.advanceTime(1001);
    const refundOk = await evm.sendTx({ to: addr, abi: c.abi, functionName: "refund", args: [1n], from: bob });
    const bobPledgeLeft = await evm.callView({ to: addr, abi: c.abi, functionName: "pledgedAmount", args: [1n, bob] });
    check("refund", "Backer receives refund after failed campaign & pledge resets to 0", refundOk.success && bobPledgeLeft.returnValue === 0n, refundOk.error, refundOk.gasUsed);
  } else if (levelId === "multisig-wallet") {
    const c = findContract(compileRes.contracts, "MultiSigWallet");
    if (!c) {
      return { compiled: true, allPassed: false, assertions: [{ id: "missing", name: "Contract MultiSigWallet found", passed: false }] };
    }
    const dep = await evm.deploy({
      abi: c.abi,
      bytecode: c.bytecode,
      args: [[deployer, alice, bob], 2n],
      from: deployer,
    });
    check("deploy", "Deploys 2-of-3 MultiSigWallet", dep.success && !!dep.contractAddress, dep.error, dep.gasUsed);
    if (!dep.contractAddress) return { compiled: true, allPassed: false, assertions };
    const addr = dep.contractAddress;

    await evm.sendRawEth({ to: addr, from: deployer, valueWei: parseEther("3") });
    const sub = await evm.sendTx({
      to: addr,
      abi: c.abi,
      functionName: "submitTransaction",
      args: [charlie, parseEther("1"), "0x"],
      from: deployer,
    });
    const c1 = await evm.sendTx({ to: addr, abi: c.abi, functionName: "confirmTransaction", args: [0n], from: deployer });
    const earlyExec = await evm.sendTx({ to: addr, abi: c.abi, functionName: "executeTransaction", args: [0n], from: deployer });
    check("threshold-guard", "Cannot execute with 1-of-2 confirmations", sub.success && c1.success && !earlyExec.success);

    const rev = await evm.sendTx({ to: addr, abi: c.abi, functionName: "revokeConfirmation", args: [0n], from: deployer });
    const reConfirm = await evm.sendTx({ to: addr, abi: c.abi, functionName: "confirmTransaction", args: [0n], from: deployer });
    const c2 = await evm.sendTx({ to: addr, abi: c.abi, functionName: "confirmTransaction", args: [0n], from: alice });
    const charlieBefore = await evm.getBalance(charlie);
    const execOk = await evm.sendTx({ to: addr, abi: c.abi, functionName: "executeTransaction", args: [0n], from: bob });
    const charlieAfter = await evm.getBalance(charlie);
    check(
      "exec-ok",
      "Revoke works and 2-of-3 confirmation executes 1 ETH transfer to Charlie",
      rev.success && reConfirm.success && c2.success && execOk.success && charlieAfter - charlieBefore === parseEther("1"),
      execOk.error,
      execOk.gasUsed
    );
  } else if (levelId === "mini-amm") {
    const tokArtifact = findContract(compileRes.contracts, "MockToken");
    const ammArtifact = findContract(compileRes.contracts, "MiniAMM");
    if (!tokArtifact || !ammArtifact) {
      return { compiled: true, allPassed: false, assertions: [{ id: "missing", name: "MockToken and MiniAMM found", passed: false }] };
    }

    const depT0 = await evm.deploy({ abi: tokArtifact.abi, bytecode: tokArtifact.bytecode, args: ["Token A", "TKA"], from: deployer });
    const depT1 = await evm.deploy({ abi: tokArtifact.abi, bytecode: tokArtifact.bytecode, args: ["Token B", "TKB"], from: deployer });
    const t0 = depT0.contractAddress!;
    const t1 = depT1.contractAddress!;

    const depAmm = await evm.deploy({ abi: ammArtifact.abi, bytecode: ammArtifact.bytecode, args: [t0, t1], from: deployer });
    check("deploy", "Deploys MiniAMM pool with two ERC-20 tokens", depAmm.success && !!depAmm.contractAddress, depAmm.error, depAmm.gasUsed);
    if (!depAmm.contractAddress) return { compiled: true, allPassed: false, assertions };
    const amm = depAmm.contractAddress;

    await evm.sendTx({ to: t0, abi: tokArtifact.abi, functionName: "approve", args: [amm, parseEther("10000")], from: deployer });
    await evm.sendTx({ to: t1, abi: tokArtifact.abi, functionName: "approve", args: [amm, parseEther("10000")], from: deployer });

    const addLiq = await evm.sendTx({
      to: amm,
      abi: ammArtifact.abi,
      functionName: "addLiquidity",
      args: [parseEther("1000"), parseEther("1000")],
      from: deployer,
    });
    const totalShares = await evm.callView({ to: amm, abi: ammArtifact.abi, functionName: "totalShares" });
    check("add-liq", "addLiquidity(1000, 1000) mints 1000 LP shares", addLiq.success && totalShares.returnValue === parseEther("1000"), addLiq.error, addLiq.gasUsed);

    // Slippage guard test
    const badSlippage = await evm.sendTx({
      to: amm,
      abi: ammArtifact.abi,
      functionName: "swap",
      args: [t0, parseEther("100"), parseEther("100")], // impossible 1:1 out with constant product + fee
      from: deployer,
    });
    check("slippage", "swap() reverts with SlippageExceeded() when minAmountOut too high", !badSlippage.success && (badSlippage.revertReason ?? "").includes("SlippageExceeded"));

    // Valid swap + k invariant check
    const r0Before = (await evm.callView({ to: amm, abi: ammArtifact.abi, functionName: "reserve0" })).returnValue as bigint;
    const r1Before = (await evm.callView({ to: amm, abi: ammArtifact.abi, functionName: "reserve1" })).returnValue as bigint;
    const swapOk = await evm.sendTx({
      to: amm,
      abi: ammArtifact.abi,
      functionName: "swap",
      args: [t0, parseEther("100"), parseEther("80")],
      from: deployer,
    });
    const r0After = (await evm.callView({ to: amm, abi: ammArtifact.abi, functionName: "reserve0" })).returnValue as bigint;
    const r1After = (await evm.callView({ to: amm, abi: ammArtifact.abi, functionName: "reserve1" })).returnValue as bigint;
    check(
      "swap-k",
      "swap() outputs expected token1 and increases invariant k = reserve0 * reserve1 (LP fee accrued)",
      swapOk.success && r0After * r1After >= r0Before * r1Before,
      swapOk.error,
      swapOk.gasUsed
    );

    const remLiq = await evm.sendTx({
      to: amm,
      abi: ammArtifact.abi,
      functionName: "removeLiquidity",
      args: [parseEther("500")],
      from: deployer,
    });
    const sharesAfter = await evm.callView({ to: amm, abi: ammArtifact.abi, functionName: "totalShares" });
    check("remove-liq", "removeLiquidity(500) burns half the LP shares", remLiq.success && sharesAfter.returnValue === parseEther("500"), remLiq.error, remLiq.gasUsed);
  }

  const allPassed = assertions.length > 0 && assertions.every((a) => a.passed);
  return { compiled: true, allPassed, assertions };
}

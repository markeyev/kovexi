import { describe, expect, it } from "vitest";
import { compileSolidity } from "@/lib/sandbox/compiler";

describe("Solidity Compiler (0.8.28 + OZ VFS)", () => {
  it("compiles a basic contract with events and custom errors", async () => {
    const result = await compileSolidity({
      "Counter.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Counter {
    uint256 public count;
    error Underflow();
    event CountChanged(uint256 indexed newCount);

    function inc() external {
        count += 1;
        emit CountChanged(count);
    }

    function dec() external {
        if (count == 0) revert Underflow();
        count -= 1;
        emit CountChanged(count);
    }
}`,
    });

    expect(result.success).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.contracts).toHaveLength(1);
    expect(result.contracts[0].name).toBe("Counter");
    expect(result.contracts[0].bytecode.startsWith("0x")).toBe(true);
    expect(result.contracts[0].bytecodeSizeBytes).toBeGreaterThan(50);
  });

  it("resolves pre-bundled @openzeppelin/contracts ERC20 and Ownable imports", async () => {
    const result = await compileSolidity({
      "MyToken.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract MyToken is ERC20, Ownable {
    constructor() ERC20("ForgeToken", "FRG") Ownable(msg.sender) {
        _mint(msg.sender, 1_000 ether);
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}`,
    });

    expect(result.success).toBe(true);
    expect(result.errors).toHaveLength(0);
    const token = result.contracts.find((c) => c.name === "MyToken");
    expect(token).toBeDefined();
    expect(token!.abi.length).toBeGreaterThan(5);
  });

  it("resolves ERC4626 and ReentrancyGuard imports", async () => {
    const result = await compileSolidity({
      "MyVault.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract MyVault is ERC4626, ReentrancyGuard {
    constructor(IERC20 asset_) ERC20("Vault Share", "vSHR") ERC4626(asset_) {}
}`,
    });

    expect(result.success).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.contracts.some((c) => c.name === "MyVault")).toBe(true);
  });

  it("reports line-accurate diagnostics on syntax errors", async () => {
    const result = await compileSolidity({
      "Broken.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Broken {
    uint256 public x = "wrong";
}`,
    });

    expect(result.success).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].file).toBe("Broken.sol");
    expect(result.errors[0].line).toBe(5);
  });
});

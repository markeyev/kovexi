import type { TheoryModule } from "./types";

export const MODULE_4_ARCHITECTURE: TheoryModule = {
  id: "architecture-upgradeability",
  number: 4,
  title: "Architecture & Upgradeability",
  subtitle:
    "How Transparent, UUPS, and Beacon proxies upgrade immutable bytecode safely—plus storage collisions, ERC-7201, and CREATE2.",
  difficulty: "Intermediate",
  lessons: [
    {
      id: "proxy-patterns",
      title: "Proxy Patterns: Transparent, UUPS & Storage Safety",
      readTimeMin: 8,
      visualizer: "proxy-collision",
      summary:
        "Separate permanent address & storage (Proxy) from swappable business logic (Implementation) without bricking storage slots.",
      analogy: {
        title: "Permanent Storefront + Swappable Brain",
        story:
          "Deployed Ethereum bytecode is **immutable**—you can never edit it in place. To fix bugs or add features without forcing users to migrate funds to a new address, protocols deploy two contracts: a tiny **Proxy** (the permanent storefront address holding all ETH, tokens, and `storage`) and an **Implementation** (the logic manual). Whenever a user calls the Proxy, its `fallback()` uses **`delegatecall`** to run the Implementation's code *inside the Proxy's storage*. Upgrading simply points the Proxy at `ImplementationV2`!",
      },
      glossary: [
        {
          term: "EIP-1967 Storage Slot",
          definition:
            "A pseudo-random slot (`bytes32(uint256(keccak256('eip1967.proxy.implementation')) - 1)`) where the Proxy stores the Implementation address so it never collides with Slot 0, 1, 2... of your contract.",
        },
        {
          term: "`initializer` Modifier",
          definition:
            "Replaces `constructor()` in upgradeable contracts so setup runs via an external call *through the Proxy*, writing initial values into Proxy storage.",
        },
      ],
      sections: [
        {
          heading: "1. Comparing Proxy Architectures",
          paragraphs: [
            "Three battle-tested proxy standards solve different protocol needs:",
          ],
          table: {
            headers: ["Pattern", "Where Upgrade Logic Lives", "Deployment Gas", "Best For & Trade-off"],
            rows: [
              ["**Transparent Proxy**", "Inside the Proxy (`ProxyAdmin`)", "Higher", "Simple mental model; Proxy checks `msg.sender == admin` on every call"],
              ["**UUPS Proxy**", "Inside the Implementation (`_authorizeUpgrade`)", "Cheaper Proxy", "Industry default (OZ v5); warning: if V2 forgets upgrade code, upgrades brick forever!"],
              ["**Beacon Proxy**", "Shared `UpgradeableBeacon` contract", "Cheap clones", "Factories deploying 1,000 vaults upgraded together in 1 tx"],
            ],
          },
        },
        {
          heading: "2. Constructor Bug & Storage Layout Collisions",
          paragraphs: [
            "Two subtle rules can silently destroy an upgradeable contract:",
            "**Rule 1 (Never initialize state in `constructor()`):** When you deploy `ImplV1`, its constructor runs during deployment and writes to `ImplV1`'s own storage—the Proxy never sees it! Always move setup into `initialize()` and call `_disableInitializers()` inside the implementation constructor so attackers can't take over the raw implementation.",
            "**Rule 2 (Append-Only Storage in V2):** Because `delegatecall` maps state variables by slot number (`Slot 0`, `Slot 1`), inserting a new variable *above* existing variables shifts every slot down and corrupts live balances!",
          ],
          codeComparison: {
            title: "Safe V1 → V2 Storage Upgrade",
            badLabel: "Corrupts Storage (Inserted at Top!)",
            badCode: `// V1 had: Slot 0 = owner, Slot 1 = totalAssets
contract VaultV2 {
    bool public paused;     // OVERWRITES Slot 0 (owner)!
    address public owner;   // Shifted to Slot 1!
    uint256 public totalAssets;
}`,
            goodLabel: "Safe V2 (Append Only at Bottom)",
            goodCode: `// Preserves exact slot positions from V1
contract VaultV2 {
    address public owner;       // Still Slot 0
    uint256 public totalAssets; // Still Slot 1
    bool public paused;         // Safely appended to Slot 2
}`,
            explanation:
              "Never delete, reorder, or change the type size of existing storage variables between upgrades. Always append new variables at the end (or use ERC-7201 namespaced storage structs).",
          },
        },
      ],
      quickCheck: {
        question:
          "You upgrade a UUPS proxy from `VaultV1` to `VaultV2`, and forget to inherit `UUPSUpgradeable` in `VaultV2`. What happens next?",
        options: [
          "The ProxyAdmin overrides it automatically.",
          "`VaultV2` works normally, but the proxy can NEVER be upgraded to `VaultV3` again because the upgrade function no longer exists in the implementation.",
          "All user funds are burned.",
          "The proxy reverts back to `VaultV1`.",
        ],
        correctIndex: 1,
        explanation:
          "In UUPS, `upgradeToAndCall` lives inside the implementation. Upgrading to code without it permanently freezes upgrades (sometimes desired intentionally to ossify a protocol!).",
      },
      deepDive: {
        subtitle:
          "Inspect the exact EIP-1967 implementation slot, Transparent proxy selector clashing, and why `_disableInitializers()` saves UUPS implementations.",
        sections: [
          {
            heading: "Transparent Proxy Selector Clashing",
            paragraphs: [
              "What if the implementation has a function whose **4-byte selector** happens to match `upgradeTo(address)` or `admin()` on the proxy? With a naive proxy, normal users accidentally trigger admin logic or admins get routed incorrectly. **Transparent Proxies** solve this by routing strictly on `msg.sender`: calls from `ProxyAdmin` execute proxy management, while all other callers are *always* forwarded via `delegatecall`.",
            ],
          },
          {
            heading: "UUPS Constructor Defense (`_disableInitializers()`)",
            paragraphs: [
              "Even though users only talk to the proxy, the **implementation contract itself** is deployed on-chain and can be called directly. Without `_disableInitializers()` in the implementation's `constructor()`, an attacker can call `initialize()` on the *implementation*, become its owner, and attempt malicious upgrades or self-destruct logic (pre-Cancun).",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Proxy `fallback()` `DELEGATECALL` Trace",
          steps: [
            { op: "SLOAD(EIP1967_SLOT)", stackOrState: "impl = 0x5FbDB...aa3", gas: "2,100 (cold)", note: "Reads `bytes32(uint256(keccak256('eip1967.proxy.implementation')) - 1)`." },
            { op: "CALLDATACOPY(0, 0, cds)", stackOrState: "mem[0..cds] = calldata", gas: "3 + 3*w", note: "Copies incoming selector and ABI arguments." },
            { op: "DELEGATECALL(impl)", stackOrState: "runs impl on Proxy storage", gas: "2,600 + 63/64", note: "Preserves `msg.sender` & `msg.value`." },
            { op: "RETURN / REVERT", stackOrState: "bubbles exact returndata", gas: "0", note: "Forwards success payload or revert reason unchanged." },
          ],
        },
        productionIncident: {
          title: "Uninitialized UUPS Implementation ($10M Whitehat Bounty)",
          protocol: "Wormhole Bridge Proxy Implementation (2022)",
          rootCause:
            "A live UUPS implementation contract was deployed without calling `_disableInitializers()` inside its constructor, allowing an external caller to initialize the bare implementation directly and gain privileged upgrade control over the logic contract.",
          fix:
            "Always put `constructor() { _disableInitializers(); }` in every upgradeable implementation contract and run static checks via OpenZeppelin Upgrades plugins.",
        },
        handsOnChallenge: {
          title: "Verify the EIP-1967 Implementation Slot Constant & `sload`",
          goal: "Deploy `Eip1967SlotLab` and call `verifySlotConstant()` to confirm the hardcoded EIP-1967 slot matches `bytes32(uint256(keccak256('eip1967.proxy.implementation')) - 1)`.",
          fileName: "Eip1967SlotLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Eip1967SlotLab {
    bytes32 public constant IMPL_SLOT =
        0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc;

    function verifySlotConstant() external pure returns (bytes32 computed, bool matches) {
        computed = bytes32(uint256(keccak256("eip1967.proxy.implementation")) - 1);
        matches = (computed == IMPL_SLOT);
    }

    function setImplementation(address impl) external {
        assembly {
            sstore(IMPL_SLOT, impl)
        }
    }

    function readImplementation() external view returns (address impl) {
        assembly {
            impl := sload(IMPL_SLOT)
        }
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "EIP-1967 Standard Proxy Storage Slots",
          url: "https://eips.ethereum.org/EIPS/eip-1967",
          note: "Canonical slot constants for implementation, beacon, and admin.",
        },
      ],
    },
    {
      id: "create2-and-clones",
      title: "CREATE2 Deterministic Addresses, ERC-7201 & Minimal Clones",
      readTimeMin: 6,
      summary:
        "Predict exact contract addresses before deployment, isolate storage with ERC-7201 namespaces, and deploy 45-byte EIP-1167 proxies.",
      analogy: {
        title: "Counterfactual Locker Numbers",
        story:
          "Standard `CREATE` assigns your contract an address based on your wallet's ever-changing `nonce`—like taking the next ticket at a deli counter. **`CREATE2`** derives the address strictly from `(deployer, salt, initCodeHash)`. That means anyone can compute the exact address of a Uniswap pair or smart wallet **before it is even deployed**, and send funds there ahead of time!",
      },
      glossary: [
        {
          term: "`CREATE2`",
          definition:
            "EVM opcode (`new Contract{salt: s}(...)` in Solidity) deriving deterministic addresses independent of nonce: `keccak256(0xff ++ sender ++ salt ++ keccak256(initCode))[12:]`.",
        },
        {
          term: "EIP-1167 Minimal Proxy (Clone)",
          definition:
            "A tiny ~45-byte bytecode proxy that `delegatecall`s all calls to a single shared implementation—cutting factory deployment gas by ~90%.",
        },
      ],
      sections: [
        {
          heading: "1. Why Factories Love `CREATE2` & ERC-7201",
          paragraphs: [
            "**Deterministic multi-chain addresses:** Protocols like Safe and Uniswap deploy factories at identical addresses across Ethereum, Base, Arbitrum, and Optimism so `predictAddress(tokenA, tokenB)` yields the same pool address without a registry lookup.",
            "**ERC-7201 Namespaced Storage:** Instead of trusting sequential Slot 0, 1, 2 across complex inheritance chains, ERC-7201 stores a module's entire `struct` at a dedicated hashed slot (`@custom:storage-location erc7201:forge.vault`), eliminating slot collisions completely.",
          ],
          keyTakeaway:
            "Keep `initCode` (bytecode + constructor args) identical if you want identical `CREATE2` addresses across chains—constructor args are hashed as part of `initCode`!",
        },
      ],
      quickCheck: {
        question:
          "Uniswap's Factory computes a Pair's address using `CREATE2` from `(factory, keccak256(token0, token1), pairInitCodeHash)`. Why doesn't it need an on-chain mapping lookup inside the Router?",
        options: [
          "Because `CREATE2` makes the address mathematically derivable off-chain and on-chain via pure hashing (saving a cold `SLOAD`).",
          "Because Uniswap pairs have no storage.",
          "Because `CREATE2` deploys contracts for 0 gas.",
          "Because Ethereum stores all pairs at address(1).",
        ],
        correctIndex: 0,
        explanation:
          "Pure `keccak256` derivation in memory costs ~36 gas instead of a 2,100-gas cold `SLOAD` from a factory mapping!",
      },
      sandboxSnippet: {
        title: "CREATE2 Address Predictor",
        fileName: "Create2Lab.sol",
        code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Child {
    uint256 public immutable value;
    constructor(uint256 v) { value = v; }
}

contract Factory {
    event Deployed(address addr);

    function predict(bytes32 salt, uint256 v) public view returns (address) {
        bytes memory initCode = abi.encodePacked(type(Child).creationCode, abi.encode(v));
        bytes32 hash = keccak256(
            abi.encodePacked(bytes1(0xff), address(this), salt, keccak256(initCode))
        );
        return address(uint160(uint256(hash)));
    }

    function deploy(bytes32 salt, uint256 v) external returns (address addr) {
        Child c = new Child{salt: salt}(v);
        addr = address(c);
        emit Deployed(addr);
    }
}
`,
      },
      deepDive: {
        subtitle:
          "Dissect the 45-byte EIP-1167 minimal clone runtime bytecode, ERC-7201 namespaced slot hashing, and EIP-6780 `SELFDESTRUCT` changes.",
        sections: [
          {
            heading: "EIP-1167 Minimal Clone Bytecode (45 Bytes Total)",
            paragraphs: [
              "Instead of redeploying 12 KB of contract bytecode for every user vault, EIP-1167 deploys a tiny **45-byte forwarder** with your 20-byte implementation address embedded directly inside the runtime opcodes: `363d3d373d3d3d363d73 <20-byte impl> 5af43d82803e903d91602b57fd5bf3`.",
              "Every call copies calldata, executes `DELEGATECALL` to the embedded address, and returns or reverts the exact output bytes—cutting factory deployment cost by ~90%.",
            ],
          },
          {
            heading: "ERC-7201 Namespaced Storage Formula",
            paragraphs: [
              "Complex upgradeable contracts compute `keccak256(abi.encode(uint256(keccak256(id)) - 1)) & ~bytes32(uint256(0xff))`. Clearing the lowest byte guarantees 256 contiguous aligned slots for a module struct with zero chance of colliding with parent or child contracts.",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Trace: EIP-1167 Minimal Clone Dispatch",
          steps: [
            { op: "CALLDATACOPY", stackOrState: "copies all calldata to mem[0]", gas: "3 + 3*w", note: "Prepares selector + args for forwarding." },
            { op: "PUSH20 <impl>", stackOrState: "target impl on stack", gas: "3", note: "Hardcoded directly inside runtime bytecode (0 SLOADs!)." },
            { op: "DELEGATECALL", stackOrState: "runs impl on clone storage", gas: "2,600 cold", note: "Executes shared logic against clone's own state." },
            { op: "RETURN / REVERT", stackOrState: "forwards returndata", gas: "0", note: "Mirrors success or revert verbatim." },
          ],
        },
        productionIncident: {
          title: "Metamorphic `CREATE2` + `SELFDESTRUCT` Code Swaps (Pre-Cancun)",
          protocol: "Audit Trust Assumptions (Resolved in Cancun via EIP-6780)",
          rootCause:
            "Before the Cancun upgrade, a contract deployed via `CREATE2` could `SELFDESTRUCT`, wipe its code, and later be **redeployed at the exact same address with completely different bytecode** using the same salt—turning audited vaults into rugs.",
          fix:
            "Cancun's EIP-6780 restricts `SELFDESTRUCT` code deletion strictly to the same transaction in which the contract was created. Even so, verify the full `initCodeHash` and factory provenance before trusting any `CREATE2` address.",
        },
        handsOnChallenge: {
          title: "Compute an ERC-7201 Namespaced Storage Slot in Solidity",
          goal: "Deploy `NamespaceSlotLab` and call `erc7201Slot(\"kovexi.vault.v1\")` to verify the lowest byte is masked to `0x00`.",
          fileName: "NamespaceSlotLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract NamespaceSlotLab {
    function erc7201Slot(string calldata namespaceId) external pure returns (bytes32 slot, bool aligned) {
        uint256 inner = uint256(keccak256(bytes(namespaceId))) - 1;
        slot = keccak256(abi.encode(inner)) & ~bytes32(uint256(0xff));
        aligned = (uint256(slot) & 0xff) == 0;
    }

    function predictCreate2(address deployer, bytes32 salt, bytes32 initCodeHash)
        external
        pure
        returns (address)
    {
        return address(
            uint160(uint256(keccak256(abi.encodePacked(bytes1(0xff), deployer, salt, initCodeHash))))
        );
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "EIP-1167 Minimal Proxy Contract",
          url: "https://eips.ethereum.org/EIPS/eip-1167",
          note: "Byte-by-byte explanation of the 45-byte clone forwarder.",
        },
        {
          label: "ERC-7201 Namespaced Storage Layout",
          url: "https://eips.ethereum.org/EIPS/eip-7201",
          note: "Collision-free storage structs for upgradeable systems.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "m4-q1",
      question:
        "Why must upgradeable implementation contracts use an `initialize()` function instead of setting state inside `constructor()`?",
      options: [
        "Solidity forbids constructors in abstract contracts.",
        "Constructors only modify the implementation's own storage during deploy, never the Proxy's storage.",
        "Constructors cost more than 30M gas.",
        "Proxies automatically delete constructor bytecode.",
      ],
      correctIndex: 1,
      explanation:
        "State variables initialized in the implementation's constructor are invisible to the Proxy, which delegates calls into its own storage slots.",
    },
    {
      id: "m4-q2",
      question:
        "What happens if you push a new UUPS implementation contract that accidentally omits the upgrade function?",
      options: [
        "The proxy reverts the upgrade automatically.",
        "The proxy becomes permanently non-upgradeable (bricked for future upgrades).",
        "EIP-1967 rolls back after 24 hours.",
        "The admin can still upgrade via the proxy fallback.",
      ],
      correctIndex: 1,
      explanation:
        "Because UUPS places `upgradeToAndCall` inside the implementation, upgrading to an implementation without it removes the ability to upgrade again.",
    },
    {
      id: "m4-q3",
      question: "Which inputs determine a contract address created via `CREATE2`?",
      options: [
        "deployer address and deployer nonce",
        "0xff, deployer address, 32-byte salt, and keccak256(initCode)",
        "block.timestamp, sender, and gasPrice",
        "implementation address and chainId",
      ],
      correctIndex: 1,
      explanation:
        "`CREATE2` derives the address purely from `(0xff, deployer, salt, keccak256(initCode))`, independent of deployer nonce.",
    },
    {
      id: "m4-q4",
      question:
        "Why does EIP-1967 store the proxy implementation pointer at `bytes32(uint256(keccak256('eip1967.proxy.implementation')) - 1)`?",
      options: [
        "To save 20,000 gas on every call.",
        "To place it in a pseudo-random slot that will never collide with sequential slots 0, 1, 2... of the implementation.",
        "Because slot 0 is reserved by Solidity for msg.sender.",
        "To allow anyone to overwrite it.",
      ],
      correctIndex: 1,
      explanation:
        "Sequential state variables start at slot 0; hashing to a pseudo-random slot eliminates storage collision between proxy metadata and implementation state.",
    },
  ],
};

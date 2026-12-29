import type { TheoryModule } from "./types";

export const MODULE_2_SOLIDITY: TheoryModule = {
  id: "solidity-mastery",
  number: 2,
  title: "Solidity Language Mastery",
  subtitle:
    "Master storage vs. memory references, visibility & mutability, gas-efficient custom errors, indexed events, and low-level calls.",
  difficulty: "Beginner",
  lessons: [
    {
      id: "types-and-visibility",
      title: "Storage Pointers vs. Memory Copies & Visibility",
      readTimeMin: 7,
      visualizer: "data-locations",
      summary:
        "Avoid the classic silent bug where updating a `memory` struct copy fails to save on-chain, and choose the right visibility modifier.",
      analogy: {
        title: "Live Google Doc vs. Printed Photocopy",
        story:
          "When you load a `struct` from a mapping inside a Solidity function, you choose either `storage` or `memory`. Declaring `Campaign storage c = campaigns[id];` opens the **live Google Doc**—every edit immediately updates the blockchain. Declaring `Campaign memory c = campaigns[id];` prints a **paper photocopy**—scribbling on it changes the paper in your hand, and the moment the function returns, the paper goes in the shredder while on-chain state remains untouched!",
      },
      glossary: [
        {
          term: "`storage` Reference",
          definition:
            "A direct pointer to persistent on-chain state slots. Modifying fields writes directly to blockchain storage.",
        },
        {
          term: "`memory` Copy",
          definition:
            "A temporary copy created for the duration of the function call. Mutations never persist on-chain unless explicitly assigned back.",
        },
        {
          term: "`immutable` vs `constant`",
          definition:
            "`constant` is hardcoded at compile time; `immutable` is set once in `constructor()`. Both embed directly into bytecode (0 SLOAD gas!).",
        },
      ],
      sections: [
        {
          heading: "1. The Silent `memory` Bug vs. `storage` Pointer",
          paragraphs: [
            "Solidity requires you to explicitly pick `storage` or `memory` whenever referencing a `struct`, `array`, or `string` inside a function. Choosing `memory` when you meant `storage` still compiles cleanly—making it a notoriously sneaky beginner bug.",
          ],
          codeComparison: {
            title: "Updating a Struct in a Mapping",
            badLabel: "Silent Bug (`memory` copy thrown away)",
            badCode: `function claim(uint256 id) external {
    Campaign memory c = campaigns[id];
    require(!c.claimed, "Already claimed");
    c.claimed = true; // ONLY mutates temporary RAM!
    // Next caller can claim AGAIN!
}`,
            goodLabel: "Correct (`storage` pointer persists)",
            goodCode: `function claim(uint256 id) external {
    Campaign storage c = campaigns[id];
    require(!c.claimed, "Already claimed");
    c.claimed = true; // Writes directly to Slot!
}`,
            explanation:
              "Use `storage` whenever you need to mutate state (or save gas when reading only 1–2 fields of a huge struct). Use `memory` only if you intentionally want a temporary scratch copy.",
          },
        },
        {
          heading: "2. Function Visibility & State Mutability",
          paragraphs: [
            "Every function declares **who can call it** (visibility) and **whether it touches blockchain state** (mutability):",
          ],
          table: {
            headers: ["Keyword", "Who Can Call?", "Gas / State Rule"],
            rows: [
              ["`external`", "Outside callers (`tx` or `this.fn()`)", "Cheapest for arrays because params stay in `calldata`"],
              ["`public`", "Both outside callers AND internal functions", "Slightly higher cost for array params (copied to `memory`)"],
              ["`internal`", "This contract & child contracts (`is Parent`)", "Invisible in ABI; called via cheap internal jump"],
              ["`private`", "Only this exact contract", "Hidden from child contracts too (still readable on-chain!)"],
              ["`view` / `pure`", "Free off-chain RPC `eth_call` (0 gas)", "`view` reads state; `pure` cannot even read state"],
            ],
          },
          keyTakeaway:
            "`private` only stops OTHER contracts from calling a function or reading a variable via an auto-getter—anyone on Earth can still inspect `private` storage slots via `eth_getStorageAt`!",
        },
      ],
      quickCheck: {
        question:
          "You declare `uint256 private secretPin = 1234;` in a mainnet contract. Can anyone discover `secretPin`?",
        options: [
          "No, `private` encrypts the storage slot on Ethereum.",
          "Yes, all Ethereum storage slots are public to anyone running `eth_getStorageAt` on a node.",
          "Only if `secretPin` is emitted in an event.",
          "Only the contract deployer can read it.",
        ],
        correctIndex: 1,
        explanation:
          "Blockchains have no secret state. `private` only controls Solidity compile-time inheritance visibility—never store unencrypted secrets on-chain.",
      },
      deepDive: {
        subtitle:
          "Trace EVM quadratic memory expansion, scratch space (`0x00..0x3f`), the free memory pointer (`0x40`), and silent memory-copy bugs.",
        sections: [
          {
            heading: "Solidity's Reserved Memory Map",
            paragraphs: [
              "Unlike C or Rust, the EVM has **no `free()` opcode**. Memory is a linear byte array that grows strictly upward from offset `0x00`, and Solidity reserves the first `128 bytes` (`0x00..0x7f`) for internal compiler work:",
            ],
            table: {
              headers: ["Byte Range", "Purpose", "Gotcha"],
              rows: [
                ["`0x00 – 0x3f` (64B)", "Hashing scratch space", "Safe for temporary `keccak256` inputs inside inline assembly"],
                ["`0x40 – 0x5f` (32B)", "Free memory pointer (`mload(0x40)`)", "Always initialized to `0x80`; corrupting it breaks every subsequent allocation"],
                ["`0x60 – 0x7f` (32B)", "Zero slot", "Always `0x00`; backs empty dynamic memory arrays"],
                ["`0x80+`", "Dynamic allocations", "Allocated sequentially; never reclaimed until frame exits"],
              ],
            },
          },
          {
            heading: "Why Huge Memory Arrays Cause Out-of-Gas",
            paragraphs: [
              "Expanding memory to `w` 32-byte words costs `3 * w + floor(w^2 / 512)` gas. Because of the quadratic `w^2 / 512` term, touching a 1 MB buffer costs roughly **2 million gas** even before doing any real math—which is why `calldata` slices and bounded pagination are mandatory for production arrays.",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Memory Allocation Trace: Copying a Struct Into `memory` vs. `storage`",
          steps: [
            { op: "MLOAD(0x40)", stackOrState: "ptr = 0x80", gas: "3", note: "Reads free memory pointer." },
            { op: "SLOAD(slot)", stackOrState: "field0 loaded from storage", gas: "2,100 (cold)", note: "Reads persistent struct word." },
            { op: "MSTORE(0x80, val)", stackOrState: "mem[0x80..0x9f] = field0", gas: "3 + mem expansion", note: "Writes detached copy into memory." },
            { op: "MSTORE(0x40, 0xc0)", stackOrState: "ptr updated to 0xc0", gas: "3", note: "Bumps free memory pointer past the new struct." },
          ],
        },
        productionIncident: {
          title: "Silent State Loss From `Struct memory` Instead of `Struct storage`",
          protocol: "Staking & Vesting Pools (Recurring Audit Finding)",
          rootCause:
            "A developer wrote `Stake memory s = stakes[msg.sender]; s.claimed = true;` expecting the mapping entry to update. Because `memory` creates a detached copy, `claimed` never changed on-chain, letting users claim the same reward repeatedly until the pool drained.",
          fix:
            "Use `Stake storage s = stakes[msg.sender];` when mutating state in place, and cover every state-changing branch with unit tests asserting post-call reads.",
        },
        handsOnChallenge: {
          title: "Inspect the `0x40` Free Memory Pointer & Prove Storage vs. Memory",
          goal: "Call `buggyMemoryUpdate()` vs `fixedStorageUpdate()`, then inspect `freeMemPointerDelta()` to see memory advance in real bytes.",
          fileName: "MemoryPointerLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract MemoryPointerLab {
    struct Position {
        uint128 amount;
        bool claimed;
    }

    mapping(address => Position) public positions;

    function open(uint128 amount) external {
        positions[msg.sender] = Position(amount, false);
    }

    function buggyMemoryUpdate() external {
        Position memory p = positions[msg.sender];
        p.claimed = true; // Only edits temporary copy!
    }

    function fixedStorageUpdate() external {
        Position storage p = positions[msg.sender];
        p.claimed = true; // Persists directly to storage!
    }

    function freeMemPointerDelta() external pure returns (uint256 beforePtr, uint256 afterPtr) {
        assembly {
            beforePtr := mload(0x40)
        }
        bytes memory buf = new bytes(96);
        buf[0] = 0x01;
        assembly {
            afterPtr := mload(0x40)
        }
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "Solidity Layout in Memory",
          url: "https://docs.soliditylang.org/en/latest/internals/layout_in_memory.html",
          note: "Official layout of scratch space, 0x40 pointer, and zero slot.",
        },
      ],
    },
    {
      id: "errors-and-events",
      title: "Custom Errors, Revert Bubbling & Indexed Events",
      readTimeMin: 7,
      summary:
        "Replace expensive string errors with typed Custom Errors and understand how indexed event topics let indexers query logs.",
      analogy: {
        title: "Error Codes vs. Printed Essays, & Receipt Filing Cabinets",
        story:
          "Using `require(cond, \"User does not have enough balance to withdraw\")` stores an entire English sentence inside your deployed contract bytecode forever. A Solidity **Custom Error** (`error InsufficientBalance(uint256 have, uint256 want);`) is like returning a compact 4-byte error code plus two numbers—shrinking deployment cost and making reverts machine-readable. Meanwhile, **Events** (`emit Transfer(...)`) are like printed store receipts: contracts on-chain can't read old receipts, so they cost 50x less than storage—while off-chain apps (wallets, Etherscan, The Graph) filter them instantly using `indexed` tags.",
      },
      glossary: [
        {
          term: "Custom Error",
          definition:
            "Typed revert defined with `error Name(args);` and thrown via `revert Name(args);`. Encodes as a 4-byte selector + ABI args instead of ASCII text.",
        },
        {
          term: "`indexed` Event Topic",
          definition:
            "Up to 3 event parameters marked `indexed` are stored in Ethereum's searchable Log Topics (Bloom filter) instead of raw unsearchable log data.",
        },
      ],
      sections: [
        {
          heading: "1. Custom Errors vs. `require(cond, string)`",
          paragraphs: [
            "Every time a contract reverts, **all state changes in the current call roll back cleanly** as if the transaction never mutated storage—except the gas already spent up to the revert point is consumed.",
            "Switching from string `require` messages to Custom Errors shrinks contract bytecode (helping stay under the 24 KB EIP-170 limit) and gives frontends structured data to display helpful UI error messages.",
          ],
          codeComparison: {
            title: "Error Handling Upgrade",
            badLabel: "Legacy String Require (Larger Bytecode)",
            badCode: `require(
    balances[msg.sender] >= amount,
    "Insufficient vault balance for withdrawal"
);`,
            goodLabel: "Modern Custom Error (0.8.4+)",
            goodCode: `error InsufficientBalance(uint256 available, uint256 requested);

if (balances[msg.sender] < amount) {
    revert InsufficientBalance(balances[msg.sender], amount);
}`,
            explanation:
              "Since Solidity `0.8.26`, you can even write `require(cond, CustomError(...))` directly if you enable `via-ir` or stay with the clean `if (!cond) revert CustomError(...)` pattern.",
          },
        },
        {
          heading: "2. How Events & Topics Power Off-Chain Apps",
          paragraphs: [
            "An EVM `LOG` opcode stores up to **4 Topics** (32 bytes each) plus an arbitrary byte array (`data`). **Topic 0** is always `keccak256(\"EventName(type1,type2,...)\")`, leaving at most **3 `indexed` parameters** for Topics 1–3.",
          ],
          bullets: [
            "Index addresses, IDs, and enums you want to filter by (e.g., `event Transfer(address indexed from, address indexed to, uint256 value)` lets a wallet fetch all transfers *to* `alice` across 20 million blocks in milliseconds).",
            "Do NOT index `string` or `bytes` if you need to read the original text back—indexed dynamic types only store their `keccak256` hash in the topic!",
          ],
        },
      ],
      quickCheck: {
        question:
          "Why does ERC-20 mark `from` and `to` as `indexed` in `Transfer(address indexed from, address indexed to, uint256 value)`, but leave `value` unindexed?",
        options: [
          "`uint256` cannot be indexed in Solidity.",
          "Wallets filter transfers by sender/recipient addresses (Topics), while `value` goes cheaply in log `data` since nobody queries for an exact arbitrary wei amount.",
          "Indexed parameters cannot be read in JavaScript.",
          "Marking all 3 indexed would exceed the 2-topic limit.",
        ],
        correctIndex: 1,
        explanation:
          "You could index 3 parameters, but wallets filter by `from`/`to` addresses, and keeping `value` unindexed avoids extra topic gas while returning the raw amount in `data`.",
      },
      sandboxSnippet: {
        title: "Custom Errors & Events Lab",
        fileName: "CallLab.sol",
        code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract CallLab {
    error Unauthorized(address caller);
    event Pinged(address indexed caller, uint256 value);

    address public immutable admin;

    constructor() {
        admin = msg.sender;
    }

    function adminOnly() external {
        if (msg.sender != admin) revert Unauthorized(msg.sender);
        emit Pinged(msg.sender, block.timestamp);
    }

    receive() external payable {
        emit Pinged(msg.sender, msg.value);
    }
}
`,
      },
      deepDive: {
        subtitle:
          "Decode `Error(string)`, `Panic(uint256)` (`0x4e487b71`), custom error selectors, and `LOG0..LOG4` topic hashing.",
        sections: [
          {
            heading: "The Three Revert Formats in Solidity 0.8+",
            paragraphs: [
              "When any external call reverts, the callee places ABI-encoded bytes into the `returndata` buffer. Wallets, block explorers, and `try/catch` blocks inspect the first 4 bytes to know what went wrong:",
            ],
            table: {
              headers: ["Error Kind", "4-Byte Selector", "ABI Payload"],
              rows: [
                ["`Error(string)`", "`0x08c379a0`", "Legacy `require(cond, \"msg\")` / `revert(\"msg\")`"],
                ["`Panic(uint256)`", "`0x4e487b71`", "Runtime faults: `0x11` overflow, `0x12` div-by-zero, `0x32` OOB index"],
                ["Custom Error", "`keccak256(\"Err(types)\")[0:4]`", "Compact typed arguments (smallest bytecode & gas)"],
              ],
            },
          },
          {
            heading: "Indexed Dynamic Types Are One-Way Hashed",
            paragraphs: [
              "Because each log topic is strictly **32 bytes**, marking a `string`, `bytes`, or array as `indexed` forces Solidity to emit `keccak256(value)` into the topic instead of the actual text. Off-chain indexers can check equality against a known string, but can **never** recover the original text from the topic alone.",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Revert Trace: Catching a Custom Error Selector via Low-Level `call`",
          steps: [
            { op: "MSTORE(0x00, sel)", stackOrState: "4B error selector + args", gas: "3", note: "Callee encodes `Unauthorized(address)`." },
            { op: "REVERT(0x00, 0x24)", stackOrState: "ok = false, ret = 36 bytes", gas: "0 (rest refunded)", note: "Reverts callee state writes; keeps remaining gas." },
            { op: "RETURNDATASIZE", stackOrState: "size = 36", gas: "2", note: "Caller checks how many bytes came back." },
            { op: "RETURNDATACOPY", stackOrState: "mem[ptr..ptr+36] = ret", gas: "3 + 3*2", note: "Caller copies selector (`bytes4(ret)`) to inspect." },
          ],
        },
        productionIncident: {
          title: "Silent `try/catch` Swallowing Out-of-Gas & Mis-Decoded Indexed Logs",
          protocol: "Cross-Protocol Routers & Subgraph Indexers (Audit Pattern)",
          rootCause:
            "A router wrapped an external call in `try target.exec() {} catch {}` ignoring *which* error occurred; attackers deliberately sent barely enough gas for the outer frame while starving the inner call (EIP-150 63/64), forcing the inner action to silently skip without reverting the parent tx.",
          fix:
            "Inspect the revert selector (`bytes4(reason)`), propagate panics/unexpected failures, and emit unindexed dynamic strings when indexers need the readable text.",
        },
        handsOnChallenge: {
          title: "Catch & Inspect Custom Error Selectors Live",
          goal: "Call `probeUnauthorized()` and verify the returned 4-byte `selector` matches `StrictTarget.Unauthorized.selector`.",
          fileName: "ErrorSelectorLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract StrictTarget {
    error Unauthorized(address caller);

    function restricted() external view {
        revert Unauthorized(msg.sender);
    }
}

contract ErrorSelectorLab {
    StrictTarget public immutable target = new StrictTarget();

    function probeUnauthorized()
        external
        view
        returns (bool ok, bytes4 returnedSelector, bytes4 expectedSelector, bool matched)
    {
        (ok, ) = address(target).staticcall(abi.encodeCall(StrictTarget.restricted, ()));
        expectedSelector = StrictTarget.Unauthorized.selector;
        bytes memory ret;
        assembly {
            let size := returndatasize()
            ret := mload(0x40)
            mstore(0x40, add(ret, and(add(add(size, 0x20), 0x1f), not(0x1f))))
            mstore(ret, size)
            returndatacopy(add(ret, 0x20), 0, size)
        }
        if (ret.length >= 4) {
            returnedSelector = bytes4(ret);
        }
        matched = (!ok && returnedSelector == expectedSelector);
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "Solidity Custom Errors & Panic Codes",
          url: "https://docs.soliditylang.org/en/latest/control-structures.html#panic-via-assert-and-error-via-require",
          note: "Full table of Panic(uint256) hex codes.",
        },
      ],
    },
    {
      id: "low-level-calls",
      title: "call, delegatecall, staticcall & ETH Transfer Safety",
      readTimeMin: 8,
      summary:
        "Master how execution context shifts across contract boundaries, why `.transfer()` breaks multisigs, and how `receive()` differs from `fallback()`.",
      analogy: {
        title: "Calling a Contractor vs. Borrowing Their Playbook",
        story:
          "Suppose **Contract A** wants **Contract B** to run some logic. With a normal **`call`**, A walks over to B's office and asks B to do the work using B's own filing cabinets (`storage`), and inside B's office `msg.sender` is **A**. With **`delegatecall`**, A borrows B's instruction manual and executes those steps inside **A's own office**, editing **A's filing cabinets** while keeping the original customer as `msg.sender`! Meanwhile, **`staticcall`** is like touring a museum behind velvet ropes—you can look (`view`), but any attempt to touch state (`SSTORE`, `LOG`, `ETH` transfer) immediately reverts.",
      },
      glossary: [
        {
          term: "`call`",
          definition:
            "Standard external call. Runs target code in target's storage; `msg.sender` becomes the calling contract.",
        },
        {
          term: "`delegatecall`",
          definition:
            "Runs target bytecode inside the **caller's** storage context, preserving `msg.sender` and `msg.value`. Powers proxies and libraries.",
        },
        {
          term: "`staticcall`",
          definition:
            "Read-only external call enforced by the EVM (`STATICCALL` opcode). Reverts if the callee modifies state, emits logs, or sends ETH.",
        },
      ],
      sections: [
        {
          heading: "1. Context Comparison: `call` vs `delegatecall` vs `staticcall`",
          paragraphs: [
            "Suppose EOA **Alice** calls **Contract A**, which invokes **Contract B**. Compare what `Contract B`'s code sees in each mode:",
          ],
          table: {
            headers: ["Opcode", "Storage Modified", "`msg.sender` in B", "`msg.value` in B", "Allows State Writes?"],
            rows: [
              ["`B.call(...)`", "Contract B's storage", "Contract A", "Forwarded ETH", "Yes"],
              ["`B.delegatecall(...)`", "Contract A's storage!", "Alice (preserved!)", "Alice's `msg.value`", "Yes (on A!)"],
              ["`B.staticcall(...)`", "None", "Contract A", "0", "No (reverts on write)"],
            ],
          },
        },
        {
          heading: "2. Why `.transfer()` and `.send()` Are Deprecated in Practice",
          paragraphs: [
            "Old tutorials often teach `payable(user).transfer(amount)`. Never use it in production:",
          ],
          bullets: [
            "`.transfer()` and `.send()` hardcode a **2,300 gas stipend**—barely enough to emit one log, and **not enough** for smart contract wallets (like Safe Multisig or Argent) or EIP-1967 proxies whose `receive()` reads storage (`SLOAD` alone costs 2,100 gas cold!).",
            "Always use `(bool ok, ) = to.call{value: amount}(\"\"); require(ok, \"ETH transfer failed\");` **after** updating internal state (Checks-Effects-Interactions) or inside a `nonReentrant` function.",
          ],
        },
        {
          heading: "3. `receive()` vs. `fallback()` Routing",
          paragraphs: [
            "When an external caller sends a transaction to your contract and either sends empty data or calls an unknown function selector, Solidity routes it using this exact rule:",
          ],
          table: {
            headers: ["Incoming `msg.data`", "`receive()` exists?", "Executed Function"],
            rows: [
              ["Empty (`msg.data.length == 0`)", "Yes", "`receive()`"],
              ["Empty (`msg.data.length == 0`)", "No", "`fallback()` (or reverts if missing)"],
              ["Non-empty, unknown selector", "Ignored", "`fallback()` (or reverts if missing)"],
            ],
          },
        },
      ],
      quickCheck: {
        question:
          "Alice calls Proxy P (`msg.sender = Alice`), and Proxy P calls `Impl.delegatecall(...)` to execute `owner = msg.sender`. Which contract's storage is modified, and who becomes `owner`?",
        options: [
          "Impl's storage is modified; Proxy P becomes owner.",
          "Proxy P's storage is modified; Alice becomes owner.",
          "Proxy P's storage is modified; Proxy P becomes owner.",
          "It reverts because delegatecall is read-only.",
        ],
        correctIndex: 1,
        explanation:
          "`delegatecall` runs Impl's code against Proxy P's storage while preserving the outer `msg.sender` (Alice).",
      },
      deepDive: {
        subtitle:
          "Defend against Returnbomb OOG attacks, inspect `CALL`/`DELEGATECALL`/`STATICCALL` frames, and bound `returndatacopy` in assembly.",
        sections: [
          {
            heading: "The Returnbomb Attack (Unbounded `returndatacopy`)",
            paragraphs: [
              "When Solidity executes `(bool ok, bytes memory data) = target.call(payload);`, the compiler automatically copies **all** bytes returned by `target` into the caller's memory—even if you ignore `data`! A malicious target can execute `revert` or `return` with 1 MB of garbage bytes, triggering **quadratic memory expansion** inside the *caller* and draining its remaining gas.",
            ],
            codeComparison: {
              title: "Ignoring Return Data Safely (No Returnbomb)",
              badLabel: "Copies Unlimited Bytes (Vulnerable)",
              badCode: `(bool ok, bytes memory data) = target.call(payload);
// Even if 'data' is unused, Solidity copies it to memory!
require(ok, "failed");`,
              goodLabel: "Zero-Copy Assembly Call (Safe)",
              goodCode: `bool ok;
assembly {
    ok := call(gas(), target, 0, add(payload, 0x20), mload(payload), 0, 0)
}
require(ok, "failed");`,
              explanation:
                "Passing output offset `0` and size `0` tells the EVM not to copy any returndata into memory, completely neutralizing returnbomb griefing.",
            },
          },
        ],
        evmTrace: {
          title: "EVM Frame Isolation: `CALL` vs. `DELEGATECALL` vs. `STATICCALL`",
          steps: [
            { op: "CALL", stackOrState: "storage=B, caller=A, value=v", gas: "2,600 cold + 63/64", note: "Normal contract-to-contract execution." },
            { op: "DELEGATECALL", stackOrState: "storage=A, caller=EOA, value=orig", gas: "2,600 cold + 63/64", note: "Runs B's code directly on A's storage layout." },
            { op: "STATICCALL", stackOrState: "storage=read-only, value=0", gas: "2,600 cold + 63/64", note: "Any SSTORE, LOG, CREATE, or value send reverts frame." },
            { op: "RETURNDATACOPY", stackOrState: "bounded cap <= 64B", gas: "3 + 3*words", note: "Copying only a small prefix prevents OOG memory bombs." },
          ],
        },
        productionIncident: {
          title: "Unchecked `.call()` Return Values & Relayer Returnbombs",
          protocol: "Multi-Call Relayers & Batch Routers",
          rootCause:
            "Relayers iterating over user-supplied targets called `target.call(data)` capturing `(bool ok, bytes memory ret)`. A single attacker contract returned 200 KB of bytes, crashing the relayer's transaction with Out-of-Gas and blocking honest users' queued messages.",
          fix:
            "Use bounded `returndatacopy` (like `ExcessivelySafeCall`) when forwarding arbitrary external calls, and ALWAYS check the `bool ok` return value.",
        },
        handsOnChallenge: {
          title: "Bounded Zero-Copy Call vs. Returnbomb Guard",
          goal: "Deploy `ReturnbombLab` and invoke `safeCallNoCopy` vs `safeCallBounded` against the noisy responder contract to compare safe capped returndata handling.",
          fileName: "ReturnbombLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract NoisyCallee {
    function shout() external pure returns (bytes memory) {
        return new bytes(4096);
    }
}

contract ReturnbombLab {
    NoisyCallee public immutable callee = new NoisyCallee();

    function safeCallNoCopy() external view returns (bool ok, uint256 rawReturnSize) {
        bytes memory data = abi.encodeCall(NoisyCallee.shout, ());
        address target = address(callee);
        assembly {
            ok := staticcall(gas(), target, add(data, 0x20), mload(data), 0, 0)
            rawReturnSize := returndatasize()
        }
    }

    function safeCallBounded(uint256 maxBytes) external view returns (bool ok, bytes memory prefix) {
        bytes memory data = abi.encodeCall(NoisyCallee.shout, ());
        address target = address(callee);
        assembly {
            ok := staticcall(gas(), target, add(data, 0x20), mload(data), 0, 0)
            let toCopy := returndatasize()
            if gt(toCopy, maxBytes) { toCopy := maxBytes }
            prefix := mload(0x40)
            mstore(0x40, add(prefix, and(add(add(toCopy, 0x20), 0x1f), not(0x1f))))
            mstore(prefix, toCopy)
            returndatacopy(add(prefix, 0x20), 0, toCopy)
        }
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "EIP-214 STATICCALL Specification",
          url: "https://eips.ethereum.org/EIPS/eip-214",
          note: "Read-only call guarantees enforced by the EVM.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "m2-q1",
      question:
        "When Contract A executes `B.delegatecall(data)` on behalf of an EOA Alice, what is `msg.sender` inside B's code?",
      options: ["Contract A", "Alice (the EOA)", "Contract B", "address(0)"],
      correctIndex: 1,
      explanation:
        "`delegatecall` preserves the outer execution context (`msg.sender` and `msg.value`) and reads/writes Contract A's storage.",
    },
    {
      id: "m2-q2",
      question: "How many `indexed` parameters may a standard Solidity `event` declare?",
      options: ["At most 1", "At most 3", "At most 4", "Unlimited"],
      correctIndex: 1,
      explanation:
        "LOG4 supports 4 topics total: Topic 0 is the event signature hash, leaving up to 3 indexed parameters.",
    },
    {
      id: "m2-q3",
      question: "Why do modern Solidity contracts avoid `payable(addr).transfer(amount)`?",
      options: [
        "It is deprecated in Solidity 0.8 and refuses to compile.",
        "It forwards only 2300 gas, which breaks multisigs and smart contract wallets whose receive() uses SLOAD/SSTORE.",
        "It cannot send more than 1 ETH.",
        "It bypasses CEI automatically.",
      ],
      correctIndex: 1,
      explanation:
        "2300 gas is too small after EIP-2929 gas repricing for contract wallets (like Safe) or proxy receivers; use `.call{value: amount}(\"\")` with CEI.",
    },
    {
      id: "m2-q4",
      question: "When is `receive() external payable` invoked instead of `fallback()`?",
      options: [
        "Whenever msg.value > 0, even with calldata.",
        "Only when msg.data is completely empty (calldata length == 0) and ETH is sent.",
        "Only when called via delegatecall.",
        "Whenever a function selector is unknown.",
      ],
      correctIndex: 1,
      explanation:
        "`receive()` runs strictly on plain ETH transfers with empty calldata; any non-empty unknown calldata routes to `fallback()`.",
    },
  ],
};

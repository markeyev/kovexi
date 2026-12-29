import type { TheoryModule } from "./types";

export const MODULE_1_EVM: TheoryModule = {
  id: "evm-internals",
  number: 1,
  title: "Blockchain & EVM Internals",
  subtitle:
    "How Ethereum accounts, transactions, EIP-1559 gas, 32-byte storage slots, and ABI calldata actually work under the hood.",
  difficulty: "Beginner",
  lessons: [
    {
      id: "accounts-and-gas",
      title: "Accounts, Transactions & EIP-1559 Gas",
      readTimeMin: 8,
      summary:
        "Understand the two types of Ethereum accounts, trace what happens inside a transaction, and calculate EIP-1559 gas fees with real numbers.",
      analogy: {
        title: "Bank Account vs. Self-Service Vending Machine",
        story:
          "Think of Ethereum as a global computer with two kinds of citizens. An **Externally Owned Account (EOA)**—your MetaMask wallet—is like a **person holding a debit card**: you can sign requests and initiate actions, and you hold an ETH balance. A **Contract Account** is like a **programmable vending machine**: it has no private key and cannot wake up on its own. It sits idle until a human (an EOA) presses a button by sending a transaction. Once pressed, the vending machine deterministically runs its rules, updates its inventory, or triggers another vending machine.",
      },
      glossary: [
        {
          term: "EOA (Externally Owned Account)",
          definition:
            "A wallet controlled by a cryptographic private key (`secp256k1`). Only EOAs can sign and initiate transactions.",
        },
        {
          term: "Contract Account",
          definition:
            "An account controlled by immutable EVM bytecode deployed at an address. It only executes when called by an EOA or another contract.",
        },
        {
          term: "Nonce",
          definition:
            "A strictly increasing transaction counter on every EOA (`0, 1, 2...`). It prevents someone from copying and re-submitting your old signed transaction.",
        },
        {
          term: "Gas",
          definition:
            "A unit measuring computational work inside the EVM (e.g., `ADD` costs 3 gas; saving data to storage costs 20,000 gas). Prevents infinite loops.",
        },
      ],
      visualizer: "eip1559-gas",
      sections: [
        {
          heading: "1. EOA vs. Contract Accounts Side by Side",
          paragraphs: [
            "Every address on Ethereum (`0x` followed by 40 hex characters, i.e., 20 bytes) points to an entry in Ethereum's global state. Whether that address belongs to a human wallet or a Uniswap pool, it stores four fields: `nonce`, `balance` (in Wei), `storageRoot` (its private database), and `codeHash` (its program code).",
            "For an EOA, `codeHash` is empty—there is no program attached. For a smart contract, `codeHash` points to the compiled EVM bytecode that runs whenever someone calls that address.",
          ],
          table: {
            headers: ["Property", "EOA (Human Wallet)", "Contract Account"],
            rows: [
              ["Controlled by", "Private key (`secp256k1` signature)", "Immutable EVM bytecode"],
              ["Can initiate a tx?", "Yes — all transactions start at an EOA", "No — only reacts to incoming calls"],
              ["Creation cost", "Free (any random private key works)", "Costs gas to deploy bytecode"],
              ["Has persistent storage?", "No", "Yes (`2^256` 32-byte storage slots)"],
              ["Role of `nonce`", "Counts outgoing txs sent", "Counts child contracts deployed"],
            ],
          },
          keyTakeaway:
            "Every transaction increments the sender EOA's `nonce` by 1. Even if a transaction reverts mid-way, the nonce still increments and gas spent up to the revert is still paid.",
        },
        {
          heading: "2. What Is Actually Inside a Transaction?",
          paragraphs: [
            "When you click **Confirm** in MetaMask, your wallet packs a structured payload and signs it with your private key. Validators cannot forge or alter any field without invalidating your cryptographic signature.",
          ],
          bullets: [
            "`to`: Target address (`0x...`), or empty if deploying a brand-new smart contract.",
            "`value`: Native ETH to transfer, denominated in **Wei** (`1 ETH = 10^18 Wei`).",
            "`data` (Calldata): Hex bytes specifying *which function* to invoke and *what arguments* to pass (or contract creation bytecode when deploying).",
            "`gasLimit`: Maximum units of computation you allow. If execution exceeds this cap, it aborts with Out-of-Gas.",
            "`maxFeePerGas` & `maxPriorityFeePerGas`: Your EIP-1559 fee ceiling and validator tip.",
            "`nonce` & `chainId`: Replay protection ensuring the tx runs once and only on the intended chain (e.g., `1` for Mainnet, `8453` for Base).",
          ],
        },
        {
          heading: "3. EIP-1559 Gas Math — Step-by-Step",
          paragraphs: [
            "Ethereum blocks target **50% fullness** (15 million gas out of a 30 million gas limit). If the previous block was over 50% full, the protocol automatically raises the next block's `baseFeePerGas` (by up to 12.5%); if under 50%, it lowers it.",
            "Crucially, **nobody keeps the base fee—the protocol burns it forever**, reducing ETH supply during high demand. Validators only keep the `priorityFee` (tip) you offer to incentivize faster inclusion.",
          ],
          workedExample: {
            title: "Worked Example: Calling a Token Swap",
            steps: [
              "Suppose a swap uses `100,000` gas units.",
              "Current block `baseFeePerGas` = `20 Gwei` (`20 × 10^-9 ETH`).",
              "You set `maxPriorityFeePerGas` = `2 Gwei` and `maxFeePerGas` = `30 Gwei`.",
              "Effective gas price paid = `min(maxFee, baseFee + priorityFee)` = `20 + 2 = 22 Gwei`.",
              "Total fee deducted = `100,000 × 22 Gwei = 2,200,000 Gwei = 0.0022 ETH`.",
            ],
            result:
              "`0.0020 ETH` (base fee) is **burned**, and `0.0002 ETH` (priority tip) goes to the **validator**.",
          },
        },
      ],
      quickCheck: {
        question:
          "You submit a transaction with `maxFeePerGas = 50 Gwei` and `maxPriorityFeePerGas = 3 Gwei` in a block where `baseFeePerGas = 15 Gwei`. What is the actual gas price you pay per unit of gas?",
        options: [
          "50 Gwei (you always pay your full maxFee)",
          "18 Gwei (15 Gwei burned + 3 Gwei tip to validator)",
          "15 Gwei (the tip is ignored)",
          "53 Gwei (maxFee + priorityFee)",
        ],
        correctIndex: 1,
        explanation:
          "You only pay `baseFeePerGas + priorityFee` (capped at `maxFeePerGas`). Here `15 + 3 = 18 Gwei` is under `50 Gwei`, so the remaining 32 Gwei ceiling is never charged.",
      },
      deepDive: {
        subtitle:
          "Inspect EIP-2718 Type-2 envelopes, intrinsic calldata gas math, and the EIP-150 63/64 forwarding rule.",
        sections: [
          {
            heading: "EIP-2718 Envelopes & Intrinsic Gas Breakdown",
            paragraphs: [
              "Since EIP-2718 and EIP-1559, every modern wallet transaction starts with a type prefix byte (`0x02`) followed by RLP-encoded fields: `chainId`, `nonce`, `maxPriorityFeePerGas`, `maxFeePerGas`, `gasLimit`, `to`, `value`, `data`, `accessList`, `yParity`, `r`, and `s`. Before a single opcode runs, the EVM charges **intrinsic gas**.",
            ],
            table: {
              headers: ["Component", "Gas Cost", "Why It Exists"],
              rows: [
                ["Base tx overhead", "`21,000`", "Signature recovery (`ecrecover`), nonce update, balance debit"],
                ["Zero calldata byte (`0x00`)", "`4` gas / byte", "Compresses well inside rollup batches and P2P frames"],
                ["Non-zero calldata byte", "`16` gas / byte", "Higher bandwidth and L1 history cost (EIP-2028)"],
                ["Contract creation (`to = null`)", "`+32,000`", "Deploying runtime bytecode + initcode word cost (EIP-3860: `2` gas / 32B word)"],
                ["Access list entry (EIP-2930)", "`2,400` / addr, `1,900` / slot", "Pre-warms cold addresses/slots to beat `2,600` / `2,100` cold penalty"],
              ],
            },
            keyTakeaway:
              "Every `0x00` byte costs 4× less gas than any non-zero byte—which is why standard ABI left-padding makes zero-heavy calldata cheaper than naive packed blobs.",
          },
          {
            heading: "EIP-150: The 63/64 Gas Forwarding Rule",
            paragraphs: [
              "Whenever a contract performs an external `CALL`, it **cannot** forward 100% of its remaining gas. Under EIP-150, the EVM reserves at least `1/64` of available gas for the caller so the parent frame can always handle a revert, emit cleanup logs, or mark state safely even if the callee burns everything.",
              "This matters for meta-transaction relayers and Gnosis Safe executors: if a user requests `targetGas = 100,000`, the outer call needs at least `ceil(100,000 * 64 / 63) ≈ 101,588` gas left before invoking the child call.",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Frame Trace: Intrinsic Gas → Subcall Forwarding",
          steps: [
            { op: "TX_DECODE", stackOrState: "type=0x02, to=Router, data=68B", gas: "21,000 + 4*z + 16*nz", note: "Validates sig, nonce, and deducts maxFee * gasLimit upfront." },
            { op: "DISPATCH", stackOrState: "CALLDATALOAD(0) >> 224", gas: "6", note: "Matches 4-byte selector against contract jump table." },
            { op: "GAS", stackOrState: "avail = 128,000", gas: "2", note: "Caller inspects remaining gas before subcall." },
            { op: "CALL", stackOrState: "fwd = avail - floor(avail/64) = 126,000", gas: "2,600 (cold)", note: "EIP-150 holds back 2,000 gas inside the parent frame." },
            { op: "REFUND", stackOrState: "unused gas returned to origin", gas: "0", note: "Sender receives (gasLimit - gasUsed) * effectiveGasPrice." },
          ],
        },
        productionIncident: {
          title: "Hardcoded 2,300-Gas Stipends Breaking After EIP-1884",
          protocol: "Legacy `.transfer()` / `.send()` Contracts (Istanbul Upgrade, 2019)",
          rootCause:
            "Early Solidity contracts relied on `addr.transfer(eth)` assuming the `2,300` gas stipend could fund an event or basic `SLOAD`. EIP-1884 raised `SLOAD` from `200` to `800` gas (and later `2,100` cold under EIP-2929), permanently bricking withdrawals to smart-contract wallets like Gnosis Safe whose `receive()` touched storage.",
          fix:
            "Never hardcode gas stipends for arbitrary recipients. Use `.call{value: amount}(\"\")` paired with Checks-Effects-Interactions (CEI) or pull-payment withdrawal queues.",
        },
        handsOnChallenge: {
          title: "Measure Zero vs. Non-Zero Calldata & Execution Gas",
          goal: "Compile and run both functions in the Inline Lab to compare `gasleft()` deltas and inspect how storage vs. calldata bytes impact real EVM gas.",
          fileName: "GasProbe.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract GasProbe {
    uint256 public counter;

    function measureZeroHeavy(bytes calldata payload) external view returns (uint256 execGas, uint256 len) {
        uint256 start = gasleft();
        uint256 acc;
        for (uint256 i = 0; i < payload.length; i++) {
            acc += uint8(payload[i]);
        }
        execGas = start - gasleft();
        len = payload.length + (acc & 0);
    }

    function measureForwardableGas() external returns (uint256 beforeSubcall, uint256 forwardedLimit) {
        beforeSubcall = gasleft();
        // EIP-150 leaves 1/64 in caller frame; max forwarded is 63/64
        forwardedLimit = beforeSubcall - (beforeSubcall / 64);
        counter += 1;
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "EIP-1559 Fee Market Spec",
          url: "https://eips.ethereum.org/EIPS/eip-1559",
          note: "Official baseFee burn & priority tip specification.",
        },
        {
          label: "evm.codes Opcode Reference",
          url: "https://www.evm.codes/",
          note: "Interactive gas costs for Cancun opcodes.",
        },
        {
          label: "Mastering Ethereum (External Reference — Ch. 6)",
          url: "https://masteringethereum.xyz/",
          note: "External background reference on transaction structure.",
        },
      ],
    },
    {
      id: "storage-packing",
      title: "32-Byte Storage Slots & Struct Packing",
      readTimeMin: 9,
      summary:
        "Learn why reading/writing contract storage dominates gas costs and how reordering variables into 32-byte slots cuts gas by up to 66%.",
      analogy: {
        title: "32-Byte Storage Lockers",
        story:
          "Imagine a smart contract's permanent database as a giant wall of identical **32-byte lockers** numbered `Slot 0`, `Slot 1`, `Slot 2`, and so on. Every time you open a brand-new empty locker and put something inside (`cold SSTORE`), the EVM charges you a steep **20,000 gas** rental fee. If two small items (like a 20-byte `address` and an 8-byte `uint64`) together weigh 28 bytes, Solidity automatically packs them side-by-side into the **same locker**—saving an entire 20,000-gas write! Put a 32-byte `uint256` between them, however, and Solidity cannot reorder fields across it, forcing 3 separate lockers instead of 2.",
      },
      glossary: [
        {
          term: "Storage Slot (Word)",
          definition:
            "The EVM's native 256-bit (32-byte) persistent storage unit. State variables are assigned sequentially starting at Slot 0.",
        },
        {
          term: "Cold vs. Warm Access (EIP-2929)",
          definition:
            "Touching a storage slot for the first time in a transaction is **cold** (`2,100` gas read / `20,000` gas 0→non-zero write). Touching it again in the same tx is **warm** (`100` gas read).",
        },
        {
          term: "Transient Storage (EIP-1153)",
          definition:
            "Added in the Cancun upgrade (`TSTORE`/`TLOAD`). Behaves like storage across internal contract calls inside one transaction for just `100` gas, then wipes to zero automatically when the tx ends.",
        },
      ],
      visualizer: "storage-packing",
      sections: [
        {
          heading: "1. Where Data Lives in the EVM (4 Data Locations)",
          paragraphs: [
            "Every variable in Solidity lives in one of four places. Picking the cheapest location for each job is one of the biggest gas levers you control as a smart contract engineer.",
          ],
          table: {
            headers: ["Location", "Persists After Tx?", "Mutable?", "Relative Cost"],
            rows: [
              ["`storage`", "Yes (on-chain state)", "Yes", "Expensive (20,000 gas new write / 2,900 update)"],
              ["`transient`", "No (cleared at tx end)", "Yes", "Cheap (100 gas per `TSTORE`/`TLOAD`)"],
              ["`memory`", "No (cleared after call)", "Yes", "Very cheap (3 gas/word + quadratic expansion)"],
              ["`calldata`", "No (read from tx input)", "Read-only", "Cheapest (no memory allocation or copying)"],
            ],
          },
        },
        {
          heading: "2. Packing Rules & Exact Byte Math",
          paragraphs: [
            "Solidity lays out state variables and `struct` fields in declaration order, packing consecutive items into the current 32-byte slot as long as their byte sizes fit:",
          ],
          bullets: [
            "`bool` / `uint8` / `bytes1`: **1 byte**",
            "`uint32` / `bytes4`: **4 bytes**",
            "`uint64` (great for Unix timestamps until year 584 billion!): **8 bytes**",
            "`uint128`: **16 bytes** (two `uint128`s fit together into 1 slot = 32 bytes)",
            "`address`: **20 bytes** (fits alongside a `uint64` + `uint32` = `20 + 8 + 4 = 32` bytes exact!)",
            "`uint256` / `bytes32`: **32 bytes** (always occupies an entire slot on its own)",
          ],
          codeComparison: {
            title: "Struct Packing: 3 Slots vs. 2 Slots",
            badLabel: "Naive Order (3 Slots = ~60,000 gas)",
            badCode: `struct Order {
    uint128 amount;   // Slot 0 (16B used, 16B wasted)
    uint256 orderId;  // Slot 1 (32B — forces new slot!)
    uint64  createdAt;// Slot 2 (8B)
    address trader;   // Slot 2 (20B -> 28B total)
}`,
            goodLabel: "Packed Order (2 Slots = ~40,000 gas)",
            goodCode: `struct Order {
    uint256 orderId;  // Slot 0 (32B)
    uint64  createdAt;// Slot 1 (8B)
    address trader;   // Slot 1 (20B)
    uint32  nonce;    // Slot 1 (4B -> 32B exact!)
    // Or put uint128s together in their own slot
}`,
            explanation:
              "Grouping small types together prevents a 32-byte `uint256` from splitting them across separate slots. Bonus rule: if you never need smaller types packed with neighbors, `uint256` is slightly cheaper for arithmetic because the EVM doesn't have to mask bits.",
          },
        },
      ],
      quickCheck: {
        question:
          "How many 32-byte storage slots does `struct User { address wallet; uint64 joinedAt; uint32 tier; bool active; }` consume?",
        options: [
          "1 slot (all 4 fit into 32 bytes)",
          "2 slots (`20 + 8 + 4 = 32` bytes fills Slot 0, so `bool` spills into Slot 1)",
          "4 slots (every field gets its own slot)",
          "0 slots (structs are stored in memory)",
        ],
        correctIndex: 1,
        explanation:
          "`address` (20B) + `uint64` (8B) + `uint32` (4B) = 32 bytes, completely filling Slot 0. Adding `bool` (1B) pushes the total to 33 bytes, spilling into Slot 1!",
      },
      sandboxSnippet: {
        title: "Packed vs Unpacked Gas Demo",
        fileName: "StoragePacking.sol",
        code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract StoragePacking {
    // Unpacked: occupies 3 separate 32-byte slots
    struct Unpacked {
        uint128 a;
        uint256 b;
        uint128 c;
    }

    // Packed: a and c share Slot 0 (32 bytes), b takes Slot 1
    struct Packed {
        uint128 a;
        uint128 c;
        uint256 b;
    }

    Unpacked public unpacked;
    Packed public packed;

    function writeUnpacked(uint128 a, uint256 b, uint128 c) external {
        unpacked = Unpacked(a, b, c);
    }

    function writePacked(uint128 a, uint256 b, uint128 c) external {
        packed = Packed(a, c, b);
    }
}
`,
      },
      deepDive: {
        subtitle:
          "Compute exact keccak256 mapping slots, dynamic array layouts, EIP-3529 refund caps, and inline `sload` reads.",
        sections: [
          {
            heading: "How Mappings & Dynamic Arrays Never Collide",
            paragraphs: [
              "A contract has `2^256` storage slots—roughly the number of atoms in the observable universe. Solidity lays out fixed variables linearly starting at Slot `0`, while dynamically sized collections hash their base slot index `p` to scatter elements uniformly across the address space.",
            ],
            table: {
              headers: ["Type (declared at slot `p`)", "Slot Formula", "Notes"],
              rows: [
                ["Value type (`uint256`, `address`)", "`p`", "Sequential packing right-to-left inside the 32B word"],
                ["`mapping(K => V)`", "`keccak256(abi.encode(key, p))`", "Key is left-padded to 32B (`abi.encode`, NOT `encodePacked`)"],
                ["Nested `mapping(K1 => mapping(K2 => V))`", "`keccak256(abi.encode(k2, keccak256(abi.encode(k1, p))))`", "Each nesting level hashes again"],
                ["Dynamic array `T[]`", "Length at `p`; element `i` at `keccak256(abi.encode(p)) + i`", "Packed structs/smaller types share slots inside the array"],
              ],
            },
          },
          {
            heading: "EIP-3529: Refund Caps After London",
            paragraphs: [
              "Clearing a non-zero storage slot back to `0` still earns a gas refund (`4,800` gas under EIP-3529, down from `15,000`), but the total refund applied at the end of a transaction is capped at **`gasUsed / 5` (20%)**. Setting state to zero is still cleaner and cheaper for networks, but no longer subsidizes arbitrary computation.",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Storage Read Trace: `balances[alice]` at Mapping Slot `p = 2`",
          steps: [
            { op: "MSTORE(0x00, alice)", stackOrState: "mem[0x00..0x1f] = pad32(alice)", gas: "3", note: "Writes 32-byte mapping key into scratch space." },
            { op: "MSTORE(0x20, 2)", stackOrState: "mem[0x20..0x3f] = 0x00..02", gas: "3", note: "Writes mapping declaration slot `p = 2`." },
            { op: "KECCAK256(0x00, 0x40)", stackOrState: "slot = 0x9b4f...e102", gas: "30 + 6*2", note: "Hashes 64 bytes to obtain exact storage key." },
            { op: "SLOAD(slot)", stackOrState: "value = balances[alice]", gas: "2,100 (cold) / 100 (warm)", note: "Reads 256-bit word from Merkle Patricia trie state." },
          ],
        },
        productionIncident: {
          title: "Gas-Token Refund Collapse (CHI / GST2 Post-London)",
          protocol: "DeFi Arbitrage Bots & Refund Contracts (EIP-3529, 2021)",
          rootCause:
            "Arbitrageurs minted dummy storage slots during low gas prices and cleared them during spikes, relying on up to 50% `SSTORE` refund rebates. EIP-3529 slashed clearing refunds from `15,000` to `4,800` and capped rebates at `20%`, turning gas-token arbitrage unprofitable overnight.",
          fix:
            "Optimize storage writes directly via struct packing, immutables, and EIP-1153 transient storage (`tstore`/`tload`, 100 gas) rather than relying on refund mechanics.",
        },
        handsOnChallenge: {
          title: "Read a Mapping Slot Directly With Inline `sload`",
          goal: "Deposit into `balances[msg.sender]`, then verify that `rawReadMappingSlot(msg.sender)` computes the exact same slot Solidity uses under the hood.",
          fileName: "MappingSlotLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract MappingSlotLab {
    uint256 public header;                 // Slot 0
    mapping(address => uint256) public balances; // Slot 1

    function setBalance(uint256 amount) external {
        balances[msg.sender] = amount;
    }

    function computeSlot(address user) public pure returns (bytes32 slot) {
        slot = keccak256(abi.encode(user, uint256(1)));
    }

    function rawReadMappingSlot(address user) external view returns (uint256 val, bytes32 slot) {
        slot = computeSlot(user);
        assembly {
            val := sload(slot)
        }
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "Solidity Storage Layout Docs",
          url: "https://docs.soliditylang.org/en/latest/internals/layout_in_storage.html",
          note: "Canonical slot rules for structs, mappings, and arrays.",
        },
        {
          label: "EIP-2929 & EIP-3529 Gas Repricing",
          url: "https://eips.ethereum.org/EIPS/eip-3529",
          note: "Cold/warm access costs and 20% refund cap.",
        },
      ],
    },
    {
      id: "abi-encoding",
      title: "ABI Encoding & 4-Byte Function Selectors",
      readTimeMin: 7,
      summary:
        "See how Ethereum wallets turn human-readable function calls like `transfer(alice, 100)` into raw hex calldata bytes.",
      analogy: {
        title: "Routing Label + Fixed-Size Shipping Boxes",
        story:
          "At the EVM bytecode level, a contract has **no function names**—just one giant `switch` statement at the front door. Every incoming transaction carries a raw byte envelope (`calldata`). The first **4 bytes** act like a postal routing code telling the contract which function to jump to. Every argument after that is packed into standardized **32-byte shipping boxes** so the EVM always knows exact byte offsets without parsing JSON or delimiters.",
      },
      glossary: [
        {
          term: "ABI (Application Binary Interface)",
          definition:
            "The standard specification defining how function calls, events, and errors are encoded into raw hex bytes and decoded back into typed values.",
        },
        {
          term: "Function Selector",
          definition:
            "The first 4 bytes of `keccak256(\"fnName(canonicalType1,canonicalType2)\")`. Uniquely identifies a function in calldata.",
        },
      ],
      visualizer: "abi-encoder",
      sections: [
        {
          heading: "1. Dissecting Real Calldata Byte by Byte",
          paragraphs: [
            "Notice that canonical signatures **remove all parameter names and spaces**: `transfer(address to, uint256 amount)` becomes `transfer(address,uint256)`. Also note `uint` is an alias—the canonical ABI type is always `uint256`.",
          ],
          workedExample: {
            title: "Worked Example: `transfer(0x7099...79C8, 100)`",
            steps: [
              "Hash canonical signature: `keccak256(\"transfer(address,uint256)\")` = `0xa9059cbb2ab09eb2...`",
              "Take first 4 bytes (8 hex chars) → **Selector**: `0xa9059cbb` (bytes 0–3).",
              "Pad 20-byte `address` on the left with 12 zero-bytes → **Word 0** (bytes 4–35): `0x00000000000000000000000070997970c51812dc3a010c7d01b50e0d17dc79c8`.",
              "Encode `100` (`0x64` in hex) padded on the left to 32 bytes → **Word 1** (bytes 36–67): `0x000...00064`.",
            ],
            result: "Total calldata = `4 + 32 + 32 = 68 bytes`.",
          },
        },
        {
          heading: "2. Dynamic Types (`string`, `bytes`, `uint256[]`)",
          paragraphs: [
            "Fixed-size types (`uint256`, `address`, `bool`) sit directly inline in the 32-byte word sequence. Dynamic-length types (`string`, `bytes`, dynamic arrays) cannot fit inside a fixed 32-byte slot, so the ABI splits calldata into a **Head** and a **Tail**:",
          ],
          bullets: [
            "The **Head** slot stores a 32-byte **byte offset** (e.g., `0x40` = 64 bytes from start of arguments) pointing to where the data begins in the Tail.",
            "The **Tail** starts with a 32-byte **length** field (number of bytes or array elements), followed by the payload padded up to a multiple of 32 bytes.",
            "Why this matters for security: `abi.encodePacked(a, b)` concatenates dynamic args without lengths/padding—which can cause hash collisions if two dynamic strings/arrays are hashed together! Always use `abi.encode` when hashing multiple dynamic inputs.",
          ],
        },
      ],
      quickCheck: {
        question:
          "If a function takes `(address recipient, uint256 amount, bool isVip)`, how many bytes long is the encoded `calldata`?",
        options: [
          "53 bytes (exact sum of 20 + 32 + 1)",
          "100 bytes (4-byte selector + three 32-byte ABI words)",
          "68 bytes",
          "32 bytes",
        ],
        correctIndex: 1,
        explanation:
          "Every fixed ABI argument is padded to a full 32-byte word: `4 (selector) + 32 (address) + 32 (uint256) + 32 (bool) = 100 bytes`.",
      },
      deepDive: {
        subtitle:
          "Master dynamic head/tail offsets, calldata word slicing, and `abi.encodePacked` hash-collision exploits.",
        sections: [
          {
            heading: "Head/Tail Layout for Multiple Dynamic Arguments",
            paragraphs: [
              "When calling `foo(string a, uint256 x, string b)`, the ABI reserves 3 head words (96 bytes starting right after the 4-byte selector). Word 0 holds the byte offset of `a` (`0x60`), Word 1 holds `x` inline, and Word 2 holds the byte offset of `b` (measured from byte `4`, i.e., *after* the selector).",
            ],
            codeComparison: {
              title: "Why `abi.encodePacked` Enables Signature Hash Collisions",
              badLabel: "Collision Bug (`encodePacked`)",
              badCode: `// ("ab", "c") -> "abc"
// ("a", "bc") -> "abc"
bytes32 h = keccak256(abi.encodePacked(role, userTag));`,
              goodLabel: "Safe Canonical Hash (`abi.encode`)",
              goodCode: `// Includes 32-byte offsets & lengths per argument
bytes32 h = keccak256(abi.encode(role, userTag));`,
              explanation:
                "With `abi.encodePacked`, adjacent dynamic inputs (`string`, `bytes`, arrays) lose their length boundaries, letting attackers shift characters across fields while keeping the exact same hash.",
            },
          },
        ],
        evmTrace: {
          title: "EVM Selector Extraction: `transfer(address,uint256)`",
          steps: [
            { op: "CALLDATASIZE", stackOrState: "size = 68 bytes", gas: "2", note: "Checks enough bytes exist to contain a 4-byte selector." },
            { op: "CALLDATALOAD(0)", stackOrState: "0xa9059cbb000...79c8", gas: "3", note: "Loads first 32 bytes starting at byte offset 0." },
            { op: "SHR(224, word)", stackOrState: "0x000...a9059cbb", gas: "3", note: "Shifts right 28 bytes (224 bits) to isolate 4-byte selector." },
            { op: "CALLDATALOAD(4)", stackOrState: "0x000...7099...79c8", gas: "3", note: "Decodes first ABI word (padded recipient address)." },
          ],
        },
        productionIncident: {
          title: "Dynamic `encodePacked` Signature Replay / Collision",
          protocol: "Multi-String Whitelist & Merkle Proof Verifiers (Audit Pattern)",
          rootCause:
            "Contracts hashing `abi.encodePacked(stringA, stringB)` or `abi.encodePacked(address[] admins, address[] members)` allowed callers to slide boundary elements from one parameter to the other, matching an existing authorized signature or Merkle leaf.",
          fix:
            "Use `abi.encode(...)` whenever hashing more than one dynamic variable—or include explicit EIP-712 typed struct hashing.",
        },
        handsOnChallenge: {
          title: "Prove the `abi.encodePacked` Hash Collision Live",
          goal: "Deploy and call `checkCollision(\"ab\", \"c\", \"a\", \"bc\")` to observe `packedCollides == true` while `safeEncodeCollides == false`.",
          fileName: "AbiCollisionLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract AbiCollisionLab {
    function checkCollision(
        string calldata a1,
        string calldata b1,
        string calldata a2,
        string calldata b2
    ) external pure returns (bool packedCollides, bool safeEncodeCollides, bytes32 packedHash) {
        bytes32 p1 = keccak256(abi.encodePacked(a1, b1));
        bytes32 p2 = keccak256(abi.encodePacked(a2, b2));
        bytes32 s1 = keccak256(abi.encode(a1, b1));
        bytes32 s2 = keccak256(abi.encode(a2, b2));
        return (p1 == p2, s1 == s2, p1);
    }

    function extractSelector(bytes calldata data) external pure returns (bytes4 sel) {
        require(data.length >= 4, "short calldata");
        assembly {
            sel := calldataload(data.offset)
        }
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "Contract ABI Specification",
          url: "https://docs.soliditylang.org/en/latest/abi-spec.html",
          note: "Official head/tail encoding rules for static and dynamic types.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "m1-q1",
      question:
        "Which field ordering inside a Solidity struct fits into a SINGLE 32-byte storage slot?",
      options: [
        "uint128 a; uint256 b; uint128 c;",
        "address owner; uint64 createdAt; uint32 flags;",
        "address owner; uint128 amount; bool active;",
        "uint256 id; address owner;",
      ],
      correctIndex: 1,
      explanation:
        "`address` (20 bytes) + `uint64` (8 bytes) + `uint32` (4 bytes) = 32 bytes exact, fitting into 1 slot.",
    },
    {
      id: "m1-q2",
      question:
        "Under EIP-1559, what happens to the `baseFeePerGas` portion of a transaction fee?",
      options: [
        "It is paid to the block validator.",
        "It is refunded to msg.sender.",
        "It is burned by the protocol.",
        "It is locked inside the called contract.",
      ],
      correctIndex: 2,
      explanation:
        "EIP-1559 burns the entire `baseFeePerGas * gasUsed`, while only the priority tip goes to the block proposer.",
    },
    {
      id: "m1-q3",
      question:
        "Why is `calldata` preferred over `memory` for read-only array parameters in `external` functions?",
      options: [
        "Calldata is persistent across blocks.",
        "Calldata avoids copying data from transaction input into memory, saving gas.",
        "Calldata allows mutating elements in place.",
        "Calldata bypasses ABI decoding.",
      ],
      correctIndex: 1,
      explanation:
        "Declaring an external parameter as `calldata` reads directly from immutable transaction input bytes without allocating/copying into EVM memory.",
    },
    {
      id: "m1-q4",
      question: "How is a Solidity 4-byte function selector computed?",
      options: [
        "SHA-256 of the contract bytecode",
        "First 4 bytes of keccak256(\"fnName(type1,type2)\")",
        "Last 4 bytes of the ABI-encoded arguments",
        "RIPEMD-160 of the parameter names",
      ],
      correctIndex: 1,
      explanation:
        "Solidity computes `bytes4(keccak256(\"name(argType1,argType2)\"))` with canonical types and no spaces or param names.",
    },
  ],
};

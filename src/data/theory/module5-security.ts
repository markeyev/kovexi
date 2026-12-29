import type { TheoryModule } from "./types";

export const MODULE_5_SECURITY: TheoryModule = {
  id: "security-auditing",
  number: 5,
  title: "Smart Contract Security & Auditing",
  subtitle:
    "Prevent reentrancy, flash-loan oracle manipulation, access-control exploits, and build production fuzz & invariant test suites.",
  difficulty: "Advanced",
  lessons: [
    {
      id: "reentrancy-and-cei",
      title: "Reentrancy Attacks, CEI & Read-Only Reentrancy",
      readTimeMin: 9,
      summary:
        "Step through an actual reentrancy call stack and learn why Checks-Effects-Interactions + ReentrancyGuard stop all 3 reentrancy variants.",
      analogy: {
        title: "Dispensing Cash Before Updating the Account Ledger",
        story:
          "Imagine an ATM that checks your balance (`$100`), **hands you `$100` in cash first**, and only *after* you walk away writes `$100 - $100 = $0` in its ledger. On Ethereum, sending ETH via `.call{value: x}(\"\")` hands execution control to the recipient's `receive()` function—allowing a malicious contract to immediately press the ATM's `withdraw()` button *again* while the ledger still says `$100`!",
      },
      glossary: [
        {
          term: "CEI (Checks-Effects-Interactions)",
          definition:
            "The golden ordering rule: (1) Validate inputs/balances (**Checks**), (2) Update state variables (**Effects**), (3) Call external addresses or transfer ETH/tokens (**Interactions**).",
        },
        {
          term: "Read-Only Reentrancy",
          definition:
            "When a protocol is protected by `nonReentrant` on write functions, yet an external `view` function (e.g., `getPrice()`) called mid-ETH-callback returns stale, partially updated state to *another* lending protocol.",
        },
      ],
      visualizer: "reentrancy-sim",
      sections: [
        {
          heading: "1. Single-Function vs. Cross-Function vs. Read-Only Reentrancy",
          paragraphs: [
            "Reentrancy happens whenever your contract sends ETH or calls an untrusted external address *before* updating its own accounting state. Because receiving ETH runs code in the recipient's `receive()` hook, an attacker can jump right back into your contract mid-flight while `balances[msg.sender]` still holds their old balance.",
            "Step through the simulator below in both **Vulnerable Order** and **Safe CEI Pattern** modes to watch the call stack and balances evolve live across three real-world reentrancy flavors:",
          ],
          bullets: [
            "**Single-function reentrancy**: `receive()` calls `withdraw()` again before `balances[msg.sender] = 0` executes.",
            "**Cross-function reentrancy**: `withdraw()` updates nothing yet and calls attacker; attacker's `receive()` calls `transfer(accomplice, bal)` instead of `withdraw()`, sharing the stale `balances` mapping! (Solved by CEI + `nonReentrant` on *both* functions.)",
            "**Read-only reentrancy**: Famous in Curve/Balancer hacks—update ALL reserves and `totalSupply` BEFORE sending ETH, or expose a reentrancy lock check in view functions.",
          ],
          codeComparison: {
            title: "Fixing a Reentrant Withdraw Function",
            badLabel: "Vulnerable (Interaction Before Effect)",
            badCode: `function withdraw() external {
    uint256 bal = balances[msg.sender];
    require(bal > 0, "Zero");
    (bool ok, ) = msg.sender.call{value: bal}(""); // Attacker re-enters here!
    require(ok);
    balances[msg.sender] = 0; // Too late!
}`,
            goodLabel: "Safe (CEI + ReentrancyGuard)",
            goodCode: `function withdraw() external nonReentrant {
    uint256 bal = balances[msg.sender];
    require(bal > 0, "Zero");
    balances[msg.sender] = 0; // Effect BEFORE Interaction!
    (bool ok, ) = msg.sender.call{value: bal}("");
    require(ok);
}`,
            explanation:
              "Layering both CEI ordering AND OpenZeppelin's `nonReentrant` modifier protects against both single-function and cross-function reentrancy.",
          },
        },
      ],
      quickCheck: {
        question:
          "You add `nonReentrant` to `withdraw()`, but keep `balances[msg.sender] = 0` AFTER `.call{value: bal}`. Can an attacker still steal funds via `transferBalance(accomplice, bal)` if `transferBalance` does NOT have `nonReentrant`?",
        options: [
          "No, `nonReentrant` locks the whole contract automatically.",
          "Yes! That is Cross-Function Reentrancy—during the callback, `balances[attacker]` is still un-zeroed and `transferBalance` isn't locked.",
          "Only if `withdraw` is `view`.",
          "No, because Solidity forbids calling two functions in one tx.",
        ],
        correctIndex: 1,
        explanation:
          "`nonReentrant` only blocks functions that ALSO carry `nonReentrant`! Following CEI (`balances[msg.sender] = 0` BEFORE `.call`) eliminates the stale state window completely.",
      },
      sandboxSnippet: {
        title: "CEI + ReentrancyGuard Vault",
        fileName: "ReentrancyLab.sol",
        code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract SafeVault is ReentrancyGuard {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw() external nonReentrant {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "Nothing to withdraw");

        // Effect BEFORE Interaction
        balances[msg.sender] = 0;

        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "ETH transfer failed");
    }
}
`,
      },
      deepDive: {
        subtitle:
          "Compare cross-function & read-only reentrancy, and build an EIP-1153 transient storage (`tstore`/`tload`) lock for ~100 gas.",
        sections: [
          {
            heading: "Beyond Classic Single-Function Reentrancy",
            paragraphs: [
              "Even if `withdraw()` updates balances correctly, an attacker can re-enter a *different* function (**cross-function reentrancy**) or a third-party protocol can read a stale `view` ratio mid-withdrawal (**read-only reentrancy**). A per-contract lock that blocks all mutating AND sensitive pricing views closes that window.",
            ],
          },
          {
            heading: "EIP-1153 Transient Reentrancy Guard (Cancun)",
            paragraphs: [
              "Traditional OpenZeppelin `ReentrancyGuard` uses persistent `SSTORE` (`2,900`–`20,000` gas). With Cancun's `TSTORE` and `TLOAD` opcodes, a transient lock costs just **`100` gas** and is automatically wiped to `0` by the EVM at the end of the transaction!",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Trace: EIP-1153 Transient Reentrancy Lock",
          steps: [
            { op: "TLOAD(LOCK_SLOT)", stackOrState: "0 (unlocked)", gas: "100", note: "Cheap intra-tx read; zero Merkle trie overhead." },
            { op: "TSTORE(LOCK_SLOT, 1)", stackOrState: "1 (locked)", gas: "100", note: "Blocks re-entry across all protected functions in this tx." },
            { op: "CALL(attacker)", stackOrState: "re-enter -> TLOAD == 1 -> REVERT", gas: "2,600", note: "Recursive attempt reverts immediately." },
            { op: "TSTORE(LOCK_SLOT, 0)", stackOrState: "0 (unlocked)", gas: "100", note: "Even if omitted, EVM resets transient storage on tx exit." },
          ],
        },
        productionIncident: {
          title: "Curve Pool Read-Only Reentrancy & Vyper Lock Failure",
          protocol: "Curve / Vyper 0.2.15–0.3.0 Pools (2023)",
          rootCause:
            "A compiler bug allocated separate storage slots for `@nonreentrant` decorators on different functions, breaking cross-function locking and letting attackers re-enter mid-ETH transfer while virtual price state was temporarily skewed (~$70M drained).",
          fix:
            "Verify your compiler version against known CVEs, put Checks-Effects-Interactions first, share a single lock slot across functions (EIP-1153 `TSTORE` is ideal), and check reentrancy locks on external view pricing consumers.",
        },
        handsOnChallenge: {
          title: "Build an EIP-1153 Transient Reentrancy Guard (Cancun)",
          goal: "Compile and run `TransientLockVault` in the Cancun Sandbox EVM to test `tstore`/`tload` locking in action.",
          fileName: "TransientLockVault.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract TransientLockVault {
    error ReentrantCall();
    bytes32 private constant LOCK_SLOT = keccak256("kovexi.transient.lock");

    mapping(address => uint256) public balances;

    modifier transientLock() {
        bytes32 slot = LOCK_SLOT;
        bool locked;
        assembly {
            locked := tload(slot)
            if iszero(locked) {
                tstore(slot, 1)
            }
        }
        if (locked) revert ReentrantCall();
        _;
        assembly {
            tstore(slot, 0)
        }
    }

    function deposit() external payable transientLock {
        balances[msg.sender] += msg.value;
    }

    function withdraw() external transientLock {
        uint256 amt = balances[msg.sender];
        require(amt > 0, "empty");
        balances[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amt}("");
        require(ok, "send failed");
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "EIP-1153 Transient Storage Opcodes",
          url: "https://eips.ethereum.org/EIPS/eip-1153",
          note: "Official spec for `TLOAD` (0x5c) and `TSTORE` (0x5d).",
        },
      ],
    },
    {
      id: "oracles-and-flashloans",
      title: "Oracle Manipulation & Flash Loan Exploits",
      readTimeMin: 8,
      summary:
        "Trace with real numbers how a 0-collateral flash loan manipulates an AMM spot price inside a single transaction—and how Chainlink & TWAPs stop it.",
      analogy: {
        title: "Bribing One Scale for 12 Seconds",
        story:
          "Imagine a pawn shop that lends cash by checking the price of gold at the jewelry stall next door. An attacker takes a **$10M 1-minute loan**, walks into the tiny stall, buys every gold bar so the stall temporarily quotes gold at **10x its real price**, pledges 1 gold bar at the pawn shop for **$10M cash**, returns the gold, and repays the $10M loan—keeping the stolen cash. On Ethereum, a **Flash Loan** lets anyone borrow unlimited capital for *1 transaction* with zero collateral, making single-block AMM spot prices fatal oracles!",
      },
      glossary: [
        {
          term: "Flash Loan",
          definition:
            "An uncollateralized loan borrowed and repaid (plus a small fee like 0.05%) inside a single atomic transaction. If repayment fails, the entire tx reverts.",
        },
        {
          term: "TWAP (Time-Weighted Average Price)",
          definition:
            "An average price accumulated across multiple blocks/minutes (e.g., 30-min Uniswap TWAP), making 1-transaction manipulation astronomically expensive.",
        },
      ],
      sections: [
        {
          heading: "1. Anatomy of a Spot-Price Oracle Exploit",
          paragraphs: [
            "An **oracle** is how a smart contract discovers off-chain prices (like how many USDC one ETH is worth). Because anyone can borrow tens of millions of dollars for a few seconds inside a single **flash loan** transaction, reading an instant spot price from a single DEX pool is trivially manipulable.",
            "Suppose a naive lending pool prices collateral token `TKN` by calling `amm.reserveUSDC() / amm.reserveTKN()` in real time:",
          ],
          workedExample: {
            title: "Worked Exploit Trace",
            steps: [
              "1. Pool holds `1,000,000 USDC` and `1,000,000 TKN` (fair price = `$1.00 / TKN`).",
              "2. Attacker flash-borrows `3,000,000 USDC` and swaps it into the AMM for `750,000 TKN`. Pool now has `4,000,000 USDC` and `250,000 TKN` → spot ratio jumps to **`$16.00 / TKN`**!",
              "3. Attacker deposits `200,000 TKN` (worth $200k fairly) into the naive lending pool, which values it at `200,000 × $16 = $3,200,000` and lets Attacker borrow `$2,500,000 USDC`!",
              "4. Attacker swaps the remaining `TKN` back, repays the `3,000,000 USDC` flash loan + fee, and walks away with pure profit!",
            ],
            result:
              "**Fix**: Never use spot `reserve0 / reserve1` for pricing. Use **Chainlink Price Feeds** (checking `updatedAt` staleness, `answer > 0`, and L2 Sequencer Uptime) or multi-block TWAPs.",
          },
        },
      ],
      quickCheck: {
        question:
          "When integrating a Chainlink `latestRoundData()` feed on an L2 like Arbitrum or Base, what extra check should you always perform besides `answer > 0`?",
        options: [
          "Multiply `answer` by `block.number`.",
          "Check `block.timestamp - updatedAt <= MAX_STALENESS` AND check the L2 Sequencer Uptime Feed so stale prices during sequencer downtime aren't treated as fresh.",
          "Divide `answer` by `msg.value`.",
          "Ensure `roundId == 0`.",
        ],
        correctIndex: 1,
        explanation:
          "Checking staleness (`updatedAt`) catches frozen feeds during extreme gas spikes, and checking the L2 Sequencer Uptime Feed prevents unfair liquidations right as an L2 sequencer restarts.",
      },
      deepDive: {
        subtitle:
          "Validate Chainlink `updatedAt`, price bounds, L2 sequencer grace periods, and Uniswap V3 geometric TWAPs (`tickCumulative`).",
        sections: [
          {
            heading: "Chainlink Production Integration Checklist",
            paragraphs: [
              "Even a battle-tested Chainlink feed can revert, freeze during L1 congestion, or emit stale prices after an L2 sequencer outage. Always enforce four checks before trusting `latestRoundData()`:",
            ],
            bullets: [
              "`answer > 0` (guards against zero or negative circuit-breaker outputs).",
              "`block.timestamp - updatedAt <= heartbeat` (prevents using frozen prices).",
              "`answeredInRound >= roundId` (legacy sanity check for incomplete rounds).",
              "On L2s (Arbitrum/Optimism/Base), verify the **Sequencer Uptime Feed** is up and a grace period (e.g., 1 hour) has elapsed so users can repay before liquidations trigger.",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Flash-Loan Arbitrage Frame Check",
          steps: [
            { op: "LEND_FLASH", stackOrState: "balBefore = 1,000,000 USDC", gas: "2,600", note: "Protocol transfers liquidity optimistically before repayment." },
            { op: "CALLBACK", stackOrState: "attacker executes swaps / exploits", gas: "~180,000", note: "If lending protocol reads spot reserves here, price is skewed." },
            { op: "ASSERT_REPAID", stackOrState: "balAfter >= balBefore + fee", gas: "2,100", note: "Entire tx atomically reverts if invariant fails." },
          ],
        },
        productionIncident: {
          title: "Spot-Price Oracle & Donation-Skewed Collateral Exploits",
          protocol: "Harvest Finance / Euler-Era Lending Patterns",
          rootCause:
            "Protocols priced collateral using instantaneous pool reserves (`reserve0 / reserve1`) or manipulable balance ratios inside the same block that flash loans could freely skew.",
          fix:
            "Use decentralized Chainlink feeds with staleness/bounds checks, or multi-block geometric TWAPs paired with collateral caps and LTV safety buffers.",
        },
        handsOnChallenge: {
          title: "Stale-Price & Bounds-Checked Oracle Consumer",
          goal: "Deploy `SafeOracleConsumer` and test valid prices vs. expired `updatedAt` timestamps and negative answers.",
          fileName: "SafeOracleConsumer.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract SafeOracleConsumer {
    error InvalidPrice();
    error StalePrice(uint256 age, uint256 maxAge);
    error PriceOutOfBounds(int256 answer);

    uint256 public constant MAX_STALENESS = 1 hours;
    int256 public constant MIN_PRICE = 100e8;    // $100 floor (8 decimals)
    int256 public constant MAX_PRICE = 50_000e8; // $50k ceiling

    function validateRound(int256 answer, uint256 updatedAt) external view returns (uint256 price) {
        if (answer <= 0) revert InvalidPrice();
        if (answer < MIN_PRICE || answer > MAX_PRICE) revert PriceOutOfBounds(answer);
        if (updatedAt > block.timestamp) revert StalePrice(0, MAX_STALENESS);
        uint256 age = block.timestamp - updatedAt;
        if (age > MAX_STALENESS) revert StalePrice(age, MAX_STALENESS);
        price = uint256(answer);
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "Chainlink L2 Sequencer Uptime Feeds",
          url: "https://docs.chain.link/data-feeds/l2-sequencer-feeds",
          note: "Production grace-period patterns for Arbitrum, Base, and Optimism.",
        },
      ],
    },
    {
      id: "access-control-and-testing",
      title: "Access Control Bugs & The Auditing Testing Pyramid",
      readTimeMin: 7,
      summary:
        "Catch `tx.origin` phishing and missing initializers early, and learn why fuzz + invariant tests find bugs unit tests miss.",
      analogy: {
        title: "Testing One Happy Road vs. Stress-Testing Every Bridge",
        story:
          "Unit tests verify that `withdraw(1 ETH)` works when Alice tries `1 ETH`. **Fuzz tests** throw 10,000 weird numbers (`0`, `1`, `type(uint256).max`) at your function to see what cracks. **Invariant tests** act like chaos monkeys calling random functions across 5 accounts in random sequences for 50,000 steps—checking after every single step that `vault.totalAssets() >= sum(allDeposits)` never breaks!",
      },
      glossary: [
        {
          term: "`tx.origin` Phishing",
          definition:
            "`tx.origin` is always the original EOA that started the transaction, even across 5 contract hops. Using `require(tx.origin == owner)` lets a malicious contract trick `owner` into calling it and draining their wallet!",
        },
        {
          term: "Invariant Testing",
          definition:
            "Stateful property testing (`invariant_*` in Foundry) asserting global protocol truths hold across arbitrary multi-user transaction sequences.",
        },
      ],
      sections: [
        {
          heading: "1. The Production Security Testing Pyramid",
          paragraphs: [
            "Half of all real-world smart contract exploits are not exotic math bugs—they are simple **access control** mistakes like checking `tx.origin` instead of `msg.sender`, forgetting `onlyOwner`, or leaving a proxy's `initialize()` function public so an attacker becomes the owner first.",
            "Catching these flaws before mainnet requires layering four complementary verification techniques rather than relying solely on happy-path unit tests:",
          ],
          table: {
            headers: ["Layer", "Tooling Example", "What It Catches"],
            rows: [
              ["**Unit & Fork Tests**", "`forge test --fork-url`", "Expected flows, edge reverts, real mainnet Uniswap/Aave integration"],
              ["**Stateless Fuzzing**", "Foundry `testFuzz_*(uint256 x)`", "Integer truncation, overflows, precision dust, edge inputs"],
              ["**Stateful Invariants**", "Foundry `invariant_solvency()`", "Cross-function accounting leaks, multi-step state machine exploits"],
              ["**Static Analysis + Audit**", "Slither, Aderyn, Peer Review", "Unchecked return values, missing `onlyOwner`, `tx.origin`, storage gaps"],
            ],
          },
          keyTakeaway:
            "Never use `tx.origin` for authorization—always use `msg.sender` (or OpenZeppelin `Ownable` / `AccessControl`).",
        },
      ],
      quickCheck: {
        question:
          "Why is `require(tx.origin == owner)` dangerous for authenticating withdrawals?",
        options: [
          "It always reverts on L2s.",
          "If `owner` calls any malicious contract (e.g., claiming a fake airdrop), that contract can call `vault.withdraw()` and `tx.origin` will still equal `owner`!",
          "`tx.origin` returns `address(0)` inside constructors.",
          "It costs 50,000 extra gas.",
        ],
        correctIndex: 1,
        explanation:
          "`tx.origin` never changes across nested contract calls, allowing phishing intermediaries to impersonate the EOA.",
      },
      deepDive: {
        subtitle:
          "Enforce `Ownable2Step` transfers, timelocked governance delays, emergency pause breakers, and Foundry invariant fuzzing.",
        sections: [
          {
            heading: "Why Single-Step `transferOwnership` Is a Loaded Gun",
            paragraphs: [
              "One typo in `transferOwnership(0xdead...typo)` permanently locks admin control of your protocol with zero recovery path. **`Ownable2Step`** requires the new address to explicitly call `acceptOwnership()`, proving it actually controls the target private key or multisig.",
              "Combine `Ownable2Step` with a **Timelock** (24–72 hour execution delay on upgrades and parameter changes) so users can inspect queued transactions and exit before any malicious governance change takes effect.",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Context Trace: `tx.origin` Phishing vs. `msg.sender`",
          steps: [
            { op: "EOA_CALL", stackOrState: "Owner -> EvilAirdrop", gas: "21,000", note: "Owner clicks claim on a phishing site (`tx.origin = Owner`)." },
            { op: "SUBCALL", stackOrState: "EvilAirdrop -> Vault.withdraw()", gas: "2,600", note: "Inside Vault: `msg.sender = EvilAirdrop`, `tx.origin = Owner`!" },
            { op: "AUTH_CHECK", stackOrState: "msg.sender == owner -> FALSE (blocked)", gas: "3", note: "Checking `msg.sender` defeats phishing immediately." },
          ],
        },
        productionIncident: {
          title: "Cross-Chain Access Control & Zero-Root Initialization Bug",
          protocol: "Nomad Bridge ($190M Incident, 2022)",
          rootCause:
            "A routine upgrade initialized `acceptableRoot` to `0x00` (zero hash), which matched the default return value of uninitialized `messages[hash]` mappings—allowing anyone to copy-paste a single valid withdrawal calldata payload and drain funds.",
          fix:
            "Never treat `bytes32(0)` as a valid authorized value, enforce explicit initialization checks, use two-step role handoffs, and write stateful invariant tests checking protocol solvency after every call.",
        },
        handsOnChallenge: {
          title: "Two-Step Ownership + Emergency Pause Circuit Breaker",
          goal: "Deploy `GuardedAdminLab`, initiate a two-step ownership handoff, and verify `pendingOwner` must accept before admin powers transfer.",
          fileName: "GuardedAdminLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract GuardedAdminLab {
    error NotOwner();
    error NotPendingOwner();
    error ProtocolPaused();

    address public owner;
    address public pendingOwner;
    bool public paused;

    event OwnershipProposed(address indexed currentOwner, address indexed pending);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event PausedSet(bool isPaused);

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    function proposeOwner(address nextOwner) external onlyOwner {
        require(nextOwner != address(0), "zero addr");
        pendingOwner = nextOwner;
        emit OwnershipProposed(owner, nextOwner);
    }

    function acceptOwnership() external {
        if (msg.sender != pendingOwner) revert NotPendingOwner();
        emit OwnershipTransferred(owner, msg.sender);
        owner = msg.sender;
        pendingOwner = address(0);
    }

    function setPaused(bool value) external onlyOwner {
        paused = value;
        emit PausedSet(value);
    }

    function criticalAction() external view returns (string memory) {
        if (paused) revert ProtocolPaused();
        return "executed safely";
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "Mastering Ethereum (External Reference — Ch. 9)",
          url: "https://masteringethereum.xyz/",
          note: "External background reading on classic Solidity security pitfalls.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "m5-q1",
      question: "What is the correct execution order in the CEI pattern?",
      options: [
        "Interactions → Effects → Checks",
        "Checks → Interactions → Effects",
        "Checks → Effects → Interactions",
        "Effects → Interactions → Checks",
      ],
      correctIndex: 2,
      explanation:
        "Validate preconditions (Checks), update all contract state (Effects), and only then perform external calls (Interactions).",
    },
    {
      id: "m5-q2",
      question:
        "Why is reading a Uniswap spot pool ratio (`reserveA / reserveB`) unsafe as a lending collateral price oracle?",
      options: [
        "Because reserves are stored as strings.",
        "An attacker can use a flash loan to manipulate the spot reserves within a single transaction.",
        "Because spot prices always return 0.",
        "Because Uniswap V2 blocks view calls.",
      ],
      correctIndex: 1,
      explanation:
        "Spot reserves can be skewed arbitrarily inside a single atomic flash-loan transaction; use Chainlink oracles or time-weighted TWAPs.",
    },
    {
      id: "m5-q3",
      question:
        "What does an Invariant Test verify that a single Unit Test typically misses?",
      options: [
        "Syntax compilation errors.",
        "That protocol-wide accounting rules hold across arbitrary sequences of multi-user transactions.",
        "Gas price on Ethereum Mainnet.",
        "MetaMask UI styling.",
      ],
      correctIndex: 1,
      explanation:
        "Invariant testing executes stateful sequences of random calls across actors and asserts core invariants (like solvency) hold after every step.",
    },
    {
      id: "m5-q4",
      question:
        "In OpenZeppelin's `ReentrancyGuard`, why is `_status` initialized to `1` (`NOT_ENTERED`) and toggled to `2` (`ENTERED`) instead of `0` and `1`?",
      options: [
        "Because 0 is an invalid uint256.",
        "Modifying a non-zero storage slot (1 -> 2 -> 1) costs far less gas than transitioning from 0 -> 1 on every call.",
        "To enable delegatecall compatibility.",
        "To trigger EVM selfdestruct.",
      ],
      correctIndex: 1,
      explanation:
        "Writing 0 -> non-zero costs 20,000 gas, whereas modifying non-zero -> non-zero costs 2,900 gas (and warm reset to 1 is 100 gas).",
    },
  ],
};

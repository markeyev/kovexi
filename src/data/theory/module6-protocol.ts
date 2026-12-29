import type { TheoryModule } from "./types";

export const MODULE_6_PROTOCOL: TheoryModule = {
  id: "ethereum-protocol-stack",
  number: 6,
  title: "Ethereum Protocol Stack: Cryptography, Consensus & L2s",
  subtitle:
    "Original hands-on labs covering secp256k1 keys and signatures, transaction finality across Execution/Consensus clients, and EIP-4844 rollup scaling.",
  difficulty: "Intermediate",
  lessons: [
    {
      id: "keys-wallets-signatures",
      title: "Cryptography, HD Wallets & ECDSA Signatures",
      readTimeMin: 9,
      summary:
        "Trace the exact path from a 32-byte private key to an EIP-55 checksummed address, sign messages with EIP-191, and test tampering live.",
      analogy: {
        title: "One-Way Blender + Wax Seal",
        story:
          "Deriving an Ethereum address from a private key is like dropping ingredients into a **one-way cryptographic blender**: anyone can verify the smoothie came from your wax-sealed recipe (`ecrecover`), yet nobody can un-blend an address back into the 32-byte secret key. Even changing **one single character** in a signed message yields a completely unrelated wax seal—exposing tampering instantly.",
      },
      glossary: [
        {
          term: "secp256k1",
          definition:
            "The elliptic curve used by Ethereum and Bitcoin to turn a 256-bit secret scalar into a 64-byte public key point `(x, y)` and create compact ECDSA signatures.",
        },
        {
          term: "EIP-55 Checksum",
          definition:
            "Mixed-case hex encoding for Ethereum addresses that hashes the lowercase address with `keccak256` and uppercases letters where the matching hash nibble is `>= 8`.",
        },
        {
          term: "HD Wallet (BIP-32 / BIP-44)",
          definition:
            "Hierarchical Deterministic wallets derive infinite Ethereum addresses from a single 12/24-word BIP-39 mnemonic using derivation path `m/44'/60'/0'/0/index`.",
        },
      ],
      visualizer: "key-signature-lab",
      sections: [
        {
          heading: "1. Private Key → Public Key → Address (Exact Pipeline)",
          paragraphs: [
            "Every Ethereum Externally Owned Account (EOA) starts as 32 random bytes from a cryptographically secure generator. Notice there is **no on-chain registration step**—your address simply exists once you can produce valid signatures for it.",
          ],
          table: {
            headers: ["Step", "Transformation", "Output Size"],
            rows: [
              ["1. Secret scalar", "CSPRNG random integer in `[1, n-1]`", "`32 bytes` (64 hex chars)"],
              ["2. Public point", "Elliptic-curve multiplication `k × G` on `secp256k1` (drop `0x04` prefix)", "`64 bytes` (`X || Y`)"],
              ["3. Hash", "`keccak256(pubKey64)`", "`32 bytes`"],
              ["4. Address", "Take the **last 20 bytes** (rightmost 40 hex chars)", "`20 bytes` (`0x...`)"],
              ["5. Checksum (EIP-55)", "Uppercase hex letter `a–f` if matching hash nibble `>= 8`", "`42 chars` string"],
            ],
          },
          keyTakeaway:
            "Ethereum uses **Keccak-256** (original submission), NOT NIST `SHA3-256`—their padding bytes differ, so the hashes do not match!",
        },
        {
          heading: "2. Why `ecrecover` Never Reverts on Bad Signatures",
          paragraphs: [
            "Inside Solidity, the `ecrecover(digest, v, r, s)` precompile returns the **recovered 20-byte address** if the math succeeds, or `address(0)` if the signature parameters are malformed. Even worse, if someone flips 1 bit of the message, `ecrecover` happily returns a **random wrong address**—so you must always compare `recovered == expectedSigner` AND enforce `recovered != address(0)`.",
          ],
        },
      ],
      quickCheck: {
        question:
          "How is an Ethereum 20-byte address derived from an uncompressed 64-byte `secp256k1` public key?",
        options: [
          "First 20 bytes of `SHA-256(pubKey)`",
          "Last 20 bytes of `keccak256(pubKey64)` (after dropping the `0x04` prefix byte)",
          "RIPEMD-160 of the private key directly",
          "Base58Check encoding of the mnemonic phrase",
        ],
        correctIndex: 1,
        explanation:
          "Ethereum drops the `0x04` uncompressed marker, hashes the 64-byte `(X || Y)` coordinates with `keccak256`, and takes the rightmost 20 bytes.",
      },
      deepDive: {
        subtitle:
          "Understand BIP-39 → BIP-44 derivation paths, EIP-191 prefixing (`\\x19Ethereum Signed Message`), EIP-2 low-`s` malleability, and on-chain verification.",
        sections: [
          {
            heading: "Why Wallets Prefix Personal Messages (EIP-191)",
            paragraphs: [
              "Without a prefix, a phishing website could ask you to sign an arbitrary 32-byte hash that secretly equals a **valid raw Ethereum transaction hash**—stealing your ETH! EIP-191 prepends `\"\\x19Ethereum Signed Message:\\n\" + length` before hashing so a signed login message can never collide with an RLP transaction.",
            ],
          },
          {
            heading: "BIP-44 Standard Derivation Path for Ethereum",
            paragraphs: [
              "MetaMask, Ledger, and Foundry `cast` all derive accounts along `m/44'/60'/0'/0/i`, where `44'` denotes BIP-44, `60'` is Ethereum's coin type, and `i = 0, 1, 2...` yields your Account #1, Account #2, and so on from a single backup seed phrase.",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Trace: On-Chain EIP-191 Signature Verification",
          steps: [
            { op: "KECCAK256", stackOrState: "\"\\x19Ethereum Signed Message:\\n\" + len + msg", gas: "30 + 6*w", note: "Computes exact domain-separated digest." },
            { op: "STATICCALL(0x01)", stackOrState: "inputs: (digest, v, r, s)", gas: "3,000 fixed", note: "Calls native secp256k1 `ecrecover` precompile." },
            { op: "LOW_S_GUARD", stackOrState: "uint256(s) <= HALF_N", gas: "6", note: "Blocks malleable twin signature `(r, n-s, v^1)`." },
            { op: "EQ_SIGNER", stackOrState: "recovered != address(0) && recovered == signer", gas: "6", note: "Rejects invalid inputs and tampered messages." },
          ],
        },
        productionIncident: {
          title: "Signature Malleability & Nonce-Free Replay Bugs",
          protocol: "Early Off-Chain Voucher & Bridge Claimers (Audit Pattern)",
          rootCause:
            "Claim contracts marked `usedSignatures[keccak256(sig)] = true` instead of tracking a per-user nonce or digest. Attackers flipped `s` to `secp256k1.N - s` and toggled `v`, creating a *second* distinct signature byte string that recovered the exact same signer and drained voucher pools twice.",
          fix:
            "Enforce EIP-2 low-`s` canonicalization (e.g., OpenZeppelin `ECDSA.recover`), AND key replay protection off the **message digest / monotonic nonce**, never the raw signature bytes.",
        },
        handsOnChallenge: {
          title: "Canonical Low-`s` EIP-191 Signature Verifier",
          goal: "Deploy `CanonicalSigVerifier` and inspect how it validates `v`, rejects high-`s` malleability, and refuses `address(0)` returns from `ecrecover`.",
          fileName: "CanonicalSigVerifier.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract CanonicalSigVerifier {
    error InvalidV();
    error MalleableS();
    error ZeroSigner();

    // secp256k1 curve order n / 2 (EIP-2)
    uint256 private constant HALF_N =
        0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0;

    function verifyStrict(bytes32 ethSignedHash, uint8 v, bytes32 r, bytes32 s, address expected)
        external
        pure
        returns (bool valid, address recovered)
    {
        if (v != 27 && v != 28) revert InvalidV();
        if (uint256(s) > HALF_N) revert MalleableS();
        recovered = ecrecover(ethSignedHash, v, r, s);
        if (recovered == address(0)) revert ZeroSigner();
        valid = (recovered == expected);
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "EIP-55 Mixed-Case Address Checksum",
          url: "https://eips.ethereum.org/EIPS/eip-55",
          note: "Canonical checksum encoding algorithm.",
        },
        {
          label: "EIP-191 Signed Data Standard",
          url: "https://eips.ethereum.org/EIPS/eip-191",
          note: "Prevents signed messages from colliding with transactions.",
        },
        {
          label: "Mastering Ethereum (External Reference — Ch. 4–5)",
          url: "https://masteringethereum.xyz/",
          note: "Further background reading on cryptography & HD wallets.",
        },
      ],
    },
    {
      id: "tx-lifecycle-consensus",
      title: "Transaction Lifecycle, Mempool, Nodes & PoS Finality",
      readTimeMin: 8,
      summary:
        "Follow a signed transaction across Execution & Consensus clients, navigate MEV in the public mempool, and choose between `latest`, `safe`, and `finalized`.",
      analogy: {
        title: "Airport Security + Dual Pilot Cockpit",
        story:
          "Since **The Merge**, every full Ethereum node runs a **dual-pilot cockpit**: the **Execution Client** (Geth, Reth, Nethermind) flies the EVM and manages balances, while the **Consensus Client** (Lighthouse, Prysm, Teku) handles Proof-of-Stake voting and finality. They coordinate over a local authenticated pipe called the **Engine API**. A transaction goes from pending ticket (mempool) → seated on a plane (`latest`) → cleared the runway (`safe`) → cruising above any turnaround (`finalized`).",
      },
      glossary: [
        {
          term: "Engine API",
          definition:
            "Authenticated JSON-RPC interface (`localhost:8551` with JWT secret) connecting a node's Consensus Client to its Execution Client.",
        },
        {
          term: "Finality (Casper FFG)",
          definition:
            "Economic irreversibility after 2 epochs (~12.8 minutes). Reverting a finalized block would slash at least 1/3 of all staked ETH.",
        },
        {
          term: "MEV (Maximal Extractable Value)",
          definition:
            "Value block builders/searchers extract by reordering, inserting, or censoring transactions inside a block (e.g., arbitrage or sandwich attacks).",
        },
      ],
      visualizer: "tx-lifecycle-l2",
      sections: [
        {
          heading: "1. What Happens Between `eth_sendRawTransaction` and Finality",
          paragraphs: [
            "Clicking **Confirm** does not immediately update global state. Your transaction must traverse P2P gossip, survive mempool competition, win inclusion by a slot proposer, and accumulate validator attestations across two 32-slot epochs.",
          ],
          table: {
            headers: ["Block Tag", "Approximate Time", "Reorg Risk", "Use When"],
            rows: [
              ["`latest`", "`~12 sec` (1 slot)", "Moderate", "Showing instant UX feedback for low-risk actions"],
              ["`safe`", "`~6.4 min` (1 epoch)", "Low", "Medium-value indexing checkpoints"],
              ["`finalized`", "`~12.8 min` (2 epochs)", "Economically irreversible", "Exchange deposits, bridges, high-value settlements"],
            ],
          },
        },
      ],
      quickCheck: {
        question:
          "Which Ethereum RPC block tag should a bridge or exchange wait for before crediting a large irreversible deposit?",
        options: [
          "`pending`",
          "`latest` (first block inclusion)",
          "`finalized` (2 justified epochs under Casper FFG)",
          "`earliest`",
        ],
        correctIndex: 2,
        explanation:
          "Only `finalized` blocks carry full Casper FFG economic finality (~12.8 min), where reversing history requires slashing at least 1/3 of staked ETH.",
      },
      deepDive: {
        subtitle:
          "Inspect the slot/epoch math of Gasper (LMD-GHOST + Casper FFG), mempool replacement (`+10%` fee bump), and slippage/deadline guards against MEV.",
        sections: [
          {
            heading: "On-Chain Defenses Against Mempool Sandwich Attacks",
            paragraphs: [
              "Any DEX swap sitting in the public mempool reveals your exact trade size and slippage tolerance. Searchers buy right before your swap (**front-run**), push the pool price against you, and sell immediately after (**back-run**). Always enforce strict `amountOutMin` and a short `deadline` timestamp.",
            ],
            codeComparison: {
              title: "Slippage & Deadline Protection on Router Swaps",
              badLabel: "Open to 100% Sandwich Extraction",
              badCode: `router.swapExactTokensForTokens(
    amountIn,
    0,                 // Accepts 0 output!
    path,
    msg.sender,
    type(uint256).max  // Never expires!
);`,
              goodLabel: "Bounded Slippage + Tight Deadline",
              goodCode: `router.swapExactTokensForTokens(
    amountIn,
    minExpectedOut,        // e.g. 99.5% of quoted output
    path,
    msg.sender,
    block.timestamp + 300  // Expires in 5 minutes
);`,
              explanation:
                "Setting `amountOutMin = 0` lets MEV bots drain nearly 100% of your swap value in a single block; `type(uint256).max` lets pending txs sit unexecuted until market prices crash.",
            },
          },
        ],
        evmTrace: {
          title: "Protocol Trace: Nonce Replacement & Inclusion Priority",
          steps: [
            { op: "TX_A (nonce=5)", stackOrState: "tip=1 Gwei, maxFee=20 Gwei", gas: "mempool", note: "Stuck behind higher-tip pending transactions." },
            { op: "TX_B (nonce=5)", stackOrState: "tip=2 Gwei (+10%+ bump)", gas: "replaces TX_A", note: "Nodes require >=10% bump to evict same-nonce tx." },
            { op: "PROPOSE_SLOT", stackOrState: "Engine API forkchoiceUpdated", gas: "12s slot", note: "Builder packs highest-tip non-conflicting txs." },
            { op: "FINALIZE", stackOrState: "2 consecutive epochs >=2/3 attested", gas: "~12.8 min", note: "Checkpoint locked by Casper FFG." },
          ],
        },
        productionIncident: {
          title: "Stale `deadline` + Zero-Slippage Swaps Drained in Mempool",
          protocol: "Periphery Swap Routers & Vault Rebalancers (Ongoing MEV Risk)",
          rootCause:
            "Automated keepers submitted rebalances with `amountOutMin = 0` and `deadline = type(uint256).max` during congestion spikes; MEV searchers backran/sandwiched the trades for steep losses.",
          fix:
            "Compute `amountOutMin` from an independent TWAP/Chainlink quote (never the same spot pool!), set bounded deadlines, and consider private order-flow RPCs.",
        },
        handsOnChallenge: {
          title: "Build a Deadline & Slippage Guard Helper",
          goal: "Deploy `SwapGuardLab` and verify both expired deadlines and excessive slippage revert cleanly with typed custom errors.",
          fileName: "SwapGuardLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract SwapGuardLab {
    error TransactionExpired(uint256 deadline, uint256 currentTime);
    error SlippageExceeded(uint256 received, uint256 minRequired);

    function validateSwap(
        uint256 quotedOut,
        uint256 maxSlippageBps,
        uint256 actualOut,
        uint256 deadline
    ) external view returns (uint256 minOut) {
        if (block.timestamp > deadline) revert TransactionExpired(deadline, block.timestamp);
        minOut = (quotedOut * (10_000 - maxSlippageBps)) / 10_000;
        if (actualOut < minOut) revert SlippageExceeded(actualOut, minOut);
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "EIP-2718 Typed Transaction Envelope",
          url: "https://eips.ethereum.org/EIPS/eip-2718",
          note: "Standard format for legacy, EIP-2930, EIP-1559, and EIP-4844 txs.",
        },
        {
          label: "Mastering Ethereum (External Reference — Ch. 3, 6, 15)",
          url: "https://masteringethereum.xyz/",
          note: "Further background reading on nodes, transactions, and consensus.",
        },
      ],
    },
    {
      id: "scaling-rollups-blobs",
      title: "Scaling Ethereum: Optimistic vs. ZK Rollups & EIP-4844 Blobs",
      readTimeMin: 8,
      summary:
        "Compare Optimistic and ZK Rollups, understand how EIP-4844 blobs slashed L2 fees by ~90%, and learn the real cross-chain risks when deploying to L2s.",
      analogy: {
        title: "Filing Tax Receipts vs. Submitting a Certified Summary",
        story:
          "Running every coffee purchase directly on Ethereum L1 is like convening all 10,000 town judges to verify each receipt. **Rollups** execute thousands of transactions off-chain on a fast L2 and post compressed data back to L1. An **Optimistic Rollup** posts receipts saying *'Trust us unless someone challenges a mistake within 7 days.'* A **ZK-Rollup** attaches a **mathematical validity proof** so L1 judges verify all 10,000 transactions instantly in one glance!",
      },
      glossary: [
        {
          term: "EIP-4844 Blob (Type-3 Tx)",
          definition:
            "A temporary ~128 KB data sidecar attached to Ethereum blocks that is pruned after ~18 days—giving rollups cheap Data Availability (DA) without bloating L1 state forever.",
        },
        {
          term: "Fraud Proof vs. Validity Proof",
          definition:
            "Optimistic Rollups assume batches are valid unless disproven via a **fraud proof** during a ~7-day window. ZK-Rollups prove correctness upfront via a **validity proof** (SNARK/STARK).",
        },
      ],
      sections: [
        {
          heading: "1. Optimistic vs. ZK Rollups — Engineering Trade-Offs",
          paragraphs: [
            "Both rollup families inherit Ethereum L1 **data availability and settlement security**, meaning users can force-exit even if the L2 sequencer goes offline—provided the L2 stage actually enables permissionless escape hatches (check L2Beat!).",
          ],
          table: {
            headers: ["Dimension", "Optimistic Rollup (Arbitrum, Optimism, Base)", "ZK-Rollup (Starknet, zkSync, Scroll, Linea)"],
            rows: [
              ["Proof model", "Fraud / fault proof (interactive bisection)", "Cryptographic validity proof (SNARK / STARK)"],
              ["Canonical L1 withdrawal", "~7 days challenge window", "Minutes to hours (once proof settles on L1)"],
              ["EVM equivalence", "Near-identical (`PUSH0`, Cancun opcodes)", "High and improving (check opcode diffs!)"],
              ["Proving cost", "Cheap off-chain execution", "Higher prover GPU/ASIC compute cost"],
            ],
          },
        },
        {
          heading: "2. Three Gotchas When Porting a Solidity App to L2",
          paragraphs: [
            "Don't assume an L1 contract behaves identically on every rollup:",
          ],
          bullets: [
            "**`block.number` & `block.timestamp`:** L2 block times differ (e.g., `2s` on Base/Optimism, `~0.25s` on Arbitrum). Never hardcode `blocksPerDay = 7200`—always measure elapsed time using `block.timestamp`.",
            "**Sequencer downtime:** Pair Chainlink price feeds with the **L2 Sequencer Uptime Feed** so sudden price gaps after a restart don't cause unfair liquidations.",
            "**Cross-chain messaging finality:** Never assume an L1→L2 or L2→L1 message executes atomically; always design asynchronous retryable flows.",
          ],
        },
      ],
      quickCheck: {
        question:
          "Why did EIP-4844 (Proto-Danksharding) drastically reduce transaction fees on Ethereum Layer-2 rollups?",
        options: [
          "It raised the Ethereum L1 block gas limit by 100x.",
          "It introduced temporary, separately priced ~128 KB data blobs pruned after ~18 days—giving rollups cheap Data Availability without permanent L1 calldata bloat.",
          "It removed Proof-of-Stake validators.",
          "It eliminated smart contract storage costs on L1.",
        ],
        correctIndex: 1,
        explanation:
          "Blob transactions create a dedicated fee market for rollup batch data that nodes prune after ~18 days, slashing L2 posting fees dramatically.",
      },
      deepDive: {
        subtitle:
          "Calculate L2 L1-data-fee vs. execution fee components, understand L2Beat trust stages (Stage 0/1/2), and check `block.chainid` + `timestamp` safety in Solidity.",
        sections: [
          {
            heading: "How Blob Gas Pricing Mirrors EIP-1559",
            paragraphs: [
              "Type-3 blob transactions have their own **independent exponential fee market** (`blobBaseFee`) targeting `3` blobs per block (max `6` in Dencun). Unlike normal execution gas, blob data cannot be read inside the EVM—contracts can only verify its **KZG versioned hash** via the `BLOBHASH` opcode (`0x49`) and the point evaluation precompile (`0x0a`).",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Trace: L2 Batch Posting With EIP-4844 Blob Commitments",
          steps: [
            { op: "L2_BATCH", stackOrState: "compress ~500 txs -> ~120 KB", gas: "off-chain", note: "Sequencer compresses state diffs into 1 blob." },
            { op: "TYPE3_TX", stackOrState: "attach KZG commitment + versionedHash", gas: "blobGas * blobBaseFee", note: "L1 beacon nodes store blob for ~18 days." },
            { op: "BLOBHASH(0)", stackOrState: "0x01 || sha256(commitment)[1:]", gas: "3", note: "L1 Rollup Inbox reads commitment hash without loading 128 KB." },
            { op: "VERIFY_PROOF", stackOrState: "ZK validity OR 7-day fault window", gas: "~300k (ZK) / 0 (Opt happy)", note: "Finalizes new L2 state root on Ethereum L1." },
          ],
        },
        productionIncident: {
          title: "Hardcoded L1 Block Rate Breaking Reward Schedules on L2",
          protocol: "Staking & Vesting Forks Deployed to Arbitrum/Base (Common Pitfall)",
          rootCause:
            "Protocols copied L1 formulas like `REWARD_DURATION = 7200 * 30` (assuming Ethereum's 12s slot time) directly onto L2s with 0.25s–2s block cadences, exhausting an entire month's emissions in hours.",
          fix:
            "Always measure durations, lockups, and vesting cliffs in seconds using `block.timestamp`, and branch safely on `block.chainid` only for verified external addresses.",
        },
        handsOnChallenge: {
          title: "Chain-Aware Timestamp Vesting Guard (L1 & L2 Safe)",
          goal: "Deploy `CrossChainScheduleLab` and confirm `isMainnetOrBase()` distinguishes chain IDs while vesting progress relies strictly on `block.timestamp`.",
          fileName: "CrossChainScheduleLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract CrossChainScheduleLab {
    uint256 public immutable startTime;
    uint256 public immutable duration;
    uint256 public immutable totalAllocation;

    constructor(uint256 durationSeconds, uint256 allocation) {
        require(durationSeconds > 0, "zero duration");
        startTime = block.timestamp;
        duration = durationSeconds;
        totalAllocation = allocation;
    }

    // Safe across L1 (12s slots), Base/OP (2s blocks), and Arbitrum (~0.25s blocks)
    function vestedAmount(uint256 atTimestamp) public view returns (uint256) {
        if (atTimestamp <= startTime) return 0;
        uint256 elapsed = atTimestamp - startTime;
        if (elapsed >= duration) return totalAllocation;
        return (totalAllocation * elapsed) / duration;
    }

    function chainContext() external view returns (uint256 id, bool isKnownRollup) {
        id = block.chainid;
        isKnownRollup = (id == 8453 || id == 10 || id == 42161 || id == 324);
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "EIP-4844 Shard Blob Transactions",
          url: "https://eips.ethereum.org/EIPS/eip-4844",
          note: "Official Proto-Danksharding blob specification.",
        },
        {
          label: "L2Beat Rollup Risk Matrix",
          url: "https://l2beat.com/scaling/summary",
          note: "Live Stage 0/1/2 decentralization and proof status across rollups.",
        },
        {
          label: "Mastering Ethereum (External Reference — Ch. 16–17)",
          url: "https://masteringethereum.xyz/",
          note: "Further background reading on scaling and zero-knowledge proofs.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "m6-q1",
      question:
        "What does `ecrecover(digest, v, r, s)` return when given a malformed or tampered signature?",
      options: [
        "It always reverts the transaction.",
        "It returns `address(0)` for invalid inputs—or a random unrelated address for a tampered message.",
        "It returns `msg.sender`.",
        "It returns `tx.origin`.",
      ],
      correctIndex: 1,
      explanation:
        "Never assume `ecrecover` reverts: check `recovered != address(0)` AND `recovered == expectedSigner` (plus EIP-2 low-`s` canonicalization).",
    },
    {
      id: "m6-q2",
      question:
        "Why do EIP-191 personal signatures prepend `\"\\x19Ethereum Signed Message:\\n\" + length` before hashing?",
      options: [
        "To compress the signature from 65 bytes to 32 bytes.",
        "To ensure an off-chain login/message signature can never collide with a valid raw Ethereum transaction payload.",
        "To bypass gas costs on L1.",
        "To derive BIP-44 wallet addresses.",
      ],
      correctIndex: 1,
      explanation:
        "Domain prefixing prevents phishing apps from tricking users into blindly signing a digest that doubles as a raw transaction.",
    },
    {
      id: "m6-q3",
      question:
        "Under Proof-of-Stake (Gasper), which RPC block tag gives economic finality (~12.8 minutes)?",
      options: ["`pending`", "`latest`", "`safe`", "`finalized`"],
      correctIndex: 3,
      explanation:
        "A `finalized` checkpoint spans two consecutive justified epochs (~12.8 min), requiring at least 1/3 of staked ETH to be slashed to revert.",
    },
    {
      id: "m6-q4",
      question:
        "Which unit should smart contracts use for vesting cliffs and lockup durations so the same code works on Ethereum L1, Base, and Arbitrum?",
      options: [
        "`block.number` assuming 12s per block",
        "`block.timestamp` (seconds)",
        "`tx.gasprice`",
        "`msg.data.length`",
      ],
      correctIndex: 1,
      explanation:
        "Block times vary dramatically across L1 and L2s (`12s` vs `2s` vs `~0.25s`), whereas `block.timestamp` tracks wall-clock seconds consistently.",
    },
  ],
};

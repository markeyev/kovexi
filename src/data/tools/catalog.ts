export type EvmToolCategory =
  | "EVM & Gas"
  | "Cryptography & ABI"
  | "Security & DeFi"
  | "Protocol";

export interface EvmToolDefinition {
  id: string;
  title: string;
  shortTitle: string;
  category: EvmToolCategory;
  /** Strictly 110–155 chars for optimal Google SERP snippets. */
  description: string;
  /** Strictly <= 125 chars for social card previews. */
  ogDescription: string;
  keywords: string[];
  highlights: string[];
  relatedTheoryId: string;
  relatedBuildId: string;
  relatedProtocolId: string;
}

export const EVM_TOOLS: EvmToolDefinition[] = [
  {
    id: "evm-storage-packer",
    title: "EVM Storage Slot Packing Calculator",
    shortTitle: "Storage Slot Packer",
    category: "EVM & Gas",
    description:
      "Visually pack Solidity state variables into 32-byte EVM storage slots. Compare gas costs of SSTORE layouts and cut deployment waste directly in your browser.",
    ogDescription:
      "Pack Solidity state variables into 32-byte EVM slots and see real SSTORE gas savings instantly.",
    keywords: [
      "EVM storage layout calculator",
      "Solidity storage packing",
      "32-byte storage slot",
      "SSTORE gas optimization",
      "Ethereum gas savings",
    ],
    highlights: [
      "Every EVM storage slot holds exactly 32 bytes (256 bits) and costs 20,000 gas for a cold zero-to-nonzero SSTORE write.",
      "Grouping smaller types (uint128, uint64, address, bool) adjacently lets solc pack them into a single slot.",
      "Dynamic arrays, strings, and mappings store their elements at keccak256-derived slots rather than inline.",
    ],
    relatedTheoryId: "evm-internals",
    relatedBuildId: "crowdfund",
    relatedProtocolId: "uniswap-v2",
  },
  {
    id: "abi-calldata-encoder",
    title: "Solidity ABI Calldata & Function Selector Encoder",
    shortTitle: "ABI Calldata Encoder",
    category: "Cryptography & ABI",
    description:
      "Compute 4-byte keccak256 function selectors and ABI-encoded 32-byte calldata words for Solidity calls directly in your browser with zero setup or backend.",
    ogDescription:
      "Encode Solidity function selectors and 32-byte ABI calldata words live in your browser.",
    keywords: [
      "Solidity ABI encoder",
      "function selector calculator",
      "Ethereum calldata decoder",
      "keccak256 selector",
      "ABI encoding visualizer",
    ],
    highlights: [
      "The first 4 bytes of every Solidity call are the leading bytes of keccak256(canonicalSignature) with no spaces.",
      "Static arguments are left-padded (uint/address) or right-padded (bytesN) to 32-byte word boundaries.",
      "Dynamic types (bytes, string, arrays) place a byte offset pointer in the head section pointing to the encoded tail.",
    ],
    relatedTheoryId: "evm-internals",
    relatedBuildId: "custom-erc20",
    relatedProtocolId: "openzeppelin-core",
  },
  {
    id: "ecdsa-signature-verifier",
    title: "ECDSA secp256k1 & ecrecover Signature Lab",
    shortTitle: "ECDSA Signature Lab",
    category: "Cryptography & ABI",
    description:
      "Sign Ethereum messages, inspect (v, r, s) components, tamper with payload bytes, and watch ecrecover derive a different signer address live in-browser.",
    ogDescription:
      "Inspect secp256k1 (v, r, s) signatures and test ecrecover signer recovery live in-browser.",
    keywords: [
      "Ethereum signature verifier",
      "ecrecover lab",
      "secp256k1 v r s visualizer",
      "EIP-191 personal sign",
      "EIP-712 signature debugging",
    ],
    highlights: [
      "Modifying even a single bit of the message or signature causes ecrecover to recover an unrelated address.",
      "Always pair signature verification with nonces, chainId, and contract address (EIP-712) to prevent replay attacks.",
      "Reject malleable upper-half s values (enforce OpenZeppelin ECDSA.recover) and check recovered != address(0).",
    ],
    relatedTheoryId: "ethereum-protocol-stack",
    relatedBuildId: "multisig-wallet",
    relatedProtocolId: "safe-multisig",
  },
  {
    id: "eip1559-gas-calculator",
    title: "EIP-1559 Gas & Base Fee Calculator",
    shortTitle: "EIP-1559 Gas Calc",
    category: "EVM & Gas",
    description:
      "Estimate Ethereum transaction fees under EIP-1559: adjust gas used, base fee, and priority tip to inspect burned ETH, validator tips, and effective gas price.",
    ogDescription:
      "Calculate EIP-1559 burned base fees, validator priority tips, and max transaction costs live.",
    keywords: [
      "EIP-1559 gas calculator",
      "Ethereum gas fee estimator",
      "base fee burn calculator",
      "maxPriorityFeePerGas",
      "Ethereum tx cost",
    ],
    highlights: [
      "Effective gas price equals min(maxFeePerGas, baseFee + maxPriorityFeePerGas), refunded down automatically.",
      "The base fee is burned completely, while only the priority fee goes to the block proposer as a tip.",
      "Calldata zero bytes cost 4 gas and nonzero bytes cost 16 gas — making L2 batch compression and packing crucial.",
    ],
    relatedTheoryId: "evm-internals",
    relatedBuildId: "counter",
    relatedProtocolId: "weth9",
  },
  {
    id: "reentrancy-simulator",
    title: "Smart Contract Reentrancy Attack & CEI Simulator",
    shortTitle: "Reentrancy Simulator",
    category: "Security & DeFi",
    description:
      "Step through a live smart contract reentrancy drain frame by frame, then toggle Checks-Effects-Interactions and ReentrancyGuard to watch the exploit fail.",
    ogDescription:
      "Step through a reentrancy drain frame by frame and test CEI + ReentrancyGuard defenses live.",
    keywords: [
      "reentrancy attack simulator",
      "Checks Effects Interactions",
      "ReentrancyGuard visualizer",
      "smart contract security tool",
      "Solidity exploit demo",
    ],
    highlights: [
      "External calls via .call{value: ...}('') forward execution control to untrusted fallback or receive hooks.",
      "Updating storage balances strictly before any external call (Checks-Effects-Interactions) blocks classic reentrancy.",
      "Cross-function and read-only reentrancy also require ReentrancyGuard locks around shared accounting invariants.",
    ],
    relatedTheoryId: "security-auditing",
    relatedBuildId: "ether-vault",
    relatedProtocolId: "openzeppelin-core",
  },
  {
    id: "proxy-storage-collision",
    title: "ERC-1967 Proxy Storage Collision Inspector",
    shortTitle: "Proxy Collision Lab",
    category: "Security & DeFi",
    description:
      "Compare naive vs ERC-1967 upgradeable proxy storage slots side by side to see how delegatecall overwrites admin variables and how standard slots prevent it.",
    ogDescription:
      "See how delegatecall storage collisions corrupt upgradeable proxies and how ERC-1967 fixes them.",
    keywords: [
      "ERC-1967 storage slots",
      "proxy storage collision",
      "delegatecall vulnerability",
      "UUPS proxy layout",
      "Solidity upgradeability",
    ],
    highlights: [
      "delegatecall executes implementation bytecode against the proxy contract's own slot numbering and address context.",
      "Reordering or inserting state variables before existing slots corrupts live protocol balances during upgrades.",
      "ERC-1967 places implementation and admin pointers at keccak256-derived pseudo-random slots to avoid slot 0 clashes.",
    ],
    relatedTheoryId: "architecture-upgradeability",
    relatedBuildId: "multisig-wallet",
    relatedProtocolId: "safe-multisig",
  },
  {
    id: "calldata-vs-memory",
    title: "Solidity Calldata vs Memory Gas Visualizer",
    shortTitle: "Calldata vs Memory",
    category: "EVM & Gas",
    description:
      "Compare Solidity data locations (calldata, memory, storage) interactively to understand read-only immutability, copying overhead, and gas savings per call.",
    ogDescription:
      "Compare Solidity calldata, memory, and storage copying overhead and gas costs interactively.",
    keywords: [
      "Solidity calldata vs memory",
      "EVM data locations",
      "Solidity gas optimization",
      "memory expansion cost",
      "storage pointer vs copy",
    ],
    highlights: [
      "calldata is immutable and read directly from the transaction input buffer without copying words into memory.",
      "Passing external function arrays or structs as memory forces the compiler to allocate and copy every 32-byte word.",
      "Memory expansion gas scales quadratically past small sizes, making unbounded array copies expensive.",
    ],
    relatedTheoryId: "solidity-mastery",
    relatedBuildId: "custom-erc20",
    relatedProtocolId: "weth9",
  },
  {
    id: "tx-lifecycle-l2",
    title: "Ethereum Transaction & L2 Rollup Lifecycle",
    shortTitle: "Tx & L2 Lifecycle",
    category: "Protocol",
    description:
      "Trace an Ethereum transaction from wallet signing and mempool propagation through Cancun execution, L2 rollup batching, EIP-4844 blobs, and L1 finality.",
    ogDescription:
      "Trace an Ethereum transaction from wallet signing and mempool through L2 blobs and L1 finality.",
    keywords: [
      "Ethereum transaction lifecycle",
      "EIP-4844 blob visualizer",
      "L2 rollup settlement",
      "mempool to finality",
      "Ethereum protocol stack",
    ],
    highlights: [
      "Transactions transition from signed RLP/EIP-2718 bytes to mempool gossip, builder inclusion, and consensus finality.",
      "L2 rollups execute off-chain for speed and post compressed batches (or EIP-4844 blobs) to Ethereum L1 for data availability.",
      "Finality on Ethereum PoS completes after two epochs (~12.8 minutes) once supermajority validator attestations settle.",
    ],
    relatedTheoryId: "ethereum-protocol-stack",
    relatedBuildId: "counter",
    relatedProtocolId: "aave-v3",
  },
  {
    id: "erc4626-vault-math",
    title: "ERC-4626 Vault Share & Inflation Attack Calculator",
    shortTitle: "ERC-4626 Vault Math",
    category: "Security & DeFi",
    description:
      "Simulate ERC-4626 deposit share rounding and first-depositor donation inflation attacks interactively. Test virtual offset decimals to protect user funds.",
    ogDescription:
      "Simulate ERC-4626 vault inflation attacks and test virtual offset defenses interactively.",
    keywords: [
      "ERC-4626 inflation attack",
      "vault share math calculator",
      "first depositor attack",
      "virtual offset ERC4626",
      "DeFi rounding exploit",
    ],
    highlights: [
      "Donation inflation attacks exploit integer division rounding down to zero when totalAssets dwarfs totalSupply.",
      "A victim depositing less than the inflated share price receives 0 shares while forfeiting their underlying assets.",
      "OpenZeppelin's virtual offset (_decimalsOffset) raises the attack cost exponentially to make griefing unprofitable.",
    ],
    relatedTheoryId: "token-standards",
    relatedBuildId: "mini-amm",
    relatedProtocolId: "erc4626-vault",
  },
  {
    id: "keccak256-selector-lookup",
    title: "Keccak-256 Hash & 4-Byte Function Selector Lookup",
    shortTitle: "Keccak & Selector",
    category: "Cryptography & ABI",
    description:
      "Compute Ethereum Keccak-256 hashes, 4-byte function selectors, and event topic0 digests from signatures, UTF-8 text, or hex bytes directly in-browser.",
    ogDescription:
      "Compute Ethereum Keccak-256 hashes, 4-byte selectors, and event topic0 digests live in-browser.",
    keywords: [
      "keccak256 calculator",
      "4byte function selector",
      "event topic0 hash",
      "Solidity signature hash",
      "Ethereum keccak online",
    ],
    highlights: [
      "Ethereum uses original pre-FIPS Keccak-256, not NIST SHA3-256 — mixing them produces completely wrong selectors.",
      "Canonical signatures strip function/event keywords, parameter names, and whitespace before hashing.",
      "Events keep the full 32-byte digest as topic0 in receipt logs; function calls keep only the first 4 bytes.",
    ],
    relatedTheoryId: "ethereum-protocol-stack",
    relatedBuildId: "custom-erc20",
    relatedProtocolId: "uniswap-v2",
  },
  {
    id: "create2-address-calculator",
    title: "CREATE2 Deterministic Contract Address Calculator",
    shortTitle: "CREATE2 Calculator",
    category: "Protocol",
    description:
      "Predict deterministic CREATE2 (EIP-1014) smart contract addresses from deployer, salt, and init bytecode or code hash directly in your browser.",
    ogDescription:
      "Predict deterministic EIP-1014 CREATE2 contract addresses from deployer, salt, and init code.",
    keywords: [
      "CREATE2 address calculator",
      "EIP-1014 deterministic deploy",
      "keccak256 init code hash",
      "counterfactual contract address",
      "Solidity CREATE2 salt",
    ],
    highlights: [
      "CREATE2 hashes 0xff || deployer (20B) || salt (32B) || keccak256(initCode) (32B) and takes the last 20 bytes.",
      "Uniswap V2 Factory uses CREATE2 so routers can compute pair addresses mathematically with zero on-chain lookup.",
      "Because address depends on initCode, constructor arguments change the derived contract address.",
    ],
    relatedTheoryId: "architecture-upgradeability",
    relatedBuildId: "mini-amm",
    relatedProtocolId: "uniswap-v2",
  },
  {
    id: "eth-unit-converter",
    title: "Wei, Gwei & ETH Unit Converter + Gas Estimator",
    shortTitle: "ETH Unit Converter",
    category: "EVM & Gas",
    description:
      "Convert Wei, Kwei, Mwei, Gwei, Szabo, Finney, and ETH with exact BigInt precision, plus estimate transaction gas costs in ETH, Gwei, and Wei live.",
    ogDescription:
      "Convert Wei, Gwei, and ETH with exact BigInt math and estimate transaction gas costs live.",
    keywords: [
      "wei to eth converter",
      "gwei to eth calculator",
      "Ethereum unit converter",
      "Solidity ether denominations",
      "gas cost estimator",
    ],
    highlights: [
      "1 ETH equals 10^9 Gwei and 10^18 Wei — all conversions here use exact BigInt arithmetic with zero float drift.",
      "Smart contracts always store and transfer native ETH denominated in Wei (the smallest indivisible integer unit).",
      "Total execution cost equals gasUsed × effectiveGasPrice (converted from Gwei to ETH via 10^-9).",
    ],
    relatedTheoryId: "evm-internals",
    relatedBuildId: "ether-vault",
    relatedProtocolId: "weth9",
  },
  {
    id: "revert-error-decoder",
    title: "Solidity Revert Data & Custom Error Decoder",
    shortTitle: "Revert Decoder",
    category: "Security & DeFi",
    description:
      "Decode Solidity revert hex payloads, Error(string), Panic(uint256) codes, and custom errors from RPC or block explorer traces directly in-browser.",
    ogDescription:
      "Decode Solidity Error(string), Panic codes, and custom error hex payloads directly in-browser.",
    keywords: [
      "Solidity revert decoder",
      "decode custom error hex",
      "0x08c379a0 Error string",
      "0x4e487b71 Panic code",
      "Ethereum transaction revert",
    ],
    highlights: [
      "require(..., 'msg') encodes Error(string) with selector 0x08c379a0; compiler checks encode Panic(uint256) with 0x4e487b71.",
      "Panic code 0x11 signals checked arithmetic overflow/underflow, while 0x32 signals out-of-bounds array indexing.",
      "Custom errors save deployment and runtime gas by returning a 4-byte selector plus ABI-encoded arguments.",
    ],
    relatedTheoryId: "security-auditing",
    relatedBuildId: "counter",
    relatedProtocolId: "openzeppelin-core",
  },
];

export function getEvmToolById(toolId: string): EvmToolDefinition | undefined {
  return EVM_TOOLS.find((t) => t.id === toolId);
}

export type AnnotationCategory = "architecture" | "math" | "security" | "gas";

export interface CodeAnnotation {
  id: string;
  title: string;
  category: AnnotationCategory;
  startLine: number;
  endLine: number;
  plainEnglish: string;
  workedExample: string;
  whatBreaksIfRemoved: string;
}

export interface ProtocolDeconstruction {
  id: string;
  name: string;
  protocol: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  fileName: string;
  summary: string;
  keyTakeaways: string[];
  flowSteps: { actor: string; action: string; detail: string }[];
  sourceCode: string;
  annotations: CodeAnnotation[];
  experiments: string[];
  auditChallenge: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  sandboxFork: {
    title: string;
    activeFile: string;
    files: Record<string, string>;
  };
}

export const PROTOCOL_DECONSTRUCTIONS: ProtocolDeconstruction[] = [
  {
    id: "weth9",
    name: "WETH9 — Wrapped Ether",
    protocol: "Canonical Ethereum DeFi Primitive",
    difficulty: "Beginner",
    fileName: "WETH9.sol",
    summary:
      "One of the most value-dense contracts on Ethereum: ~65 lines wrapping native ETH into a standard ERC-20 interface.",
    keyTakeaways: [
      "Native ETH does not implement ERC-20 approve/transferFrom, so DEXs and lending pools wrap ETH into WETH.",
      "receive() routes raw ETH directly into deposit() for seamless UX.",
      "Checking `allowance != type(uint256).max` saves an SSTORE on infinite approvals.",
    ],
    flowSteps: [
      { actor: "User EOA", action: "deposit() + 1 ETH", detail: "Mints 1 WETH into balanceOf[msg.sender]" },
      { actor: "DEX Router", action: "transferFrom(user, pool, amt)", detail: "Pulls WETH like any ERC-20 without special ETH branches" },
      { actor: "User EOA", action: "withdraw(1 WETH)", detail: "Burns balance first (CEI), then transfers 1 ETH back" },
    ],
    sourceCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract WETH9 {
    string public name     = "Wrapped Ether";
    string public symbol   = "WETH";
    uint8  public decimals = 18;

    event  Approval(address indexed src, address indexed guy, uint wad);
    event  Transfer(address indexed src, address indexed dst, uint wad);
    event  Deposit(address indexed dst, uint wad);
    event  Withdrawal(address indexed src, uint wad);

    mapping (address => uint)                       public  balanceOf;
    mapping (address => mapping (address => uint))  public  allowance;

    receive() external payable {
        deposit();
    }

    function deposit() public payable {
        balanceOf[msg.sender] += msg.value;
        emit Deposit(msg.sender, msg.value);
    }

    function withdraw(uint wad) public {
        require(balanceOf[msg.sender] >= wad, "Insufficient WETH");
        balanceOf[msg.sender] -= wad;
        (bool ok, ) = msg.sender.call{value: wad}("");
        require(ok, "ETH transfer failed");
        emit Withdrawal(msg.sender, wad);
    }

    function totalSupply() public view returns (uint) {
        return address(this).balance;
    }

    function approve(address guy, uint wad) public returns (bool) {
        allowance[msg.sender][guy] = wad;
        emit Approval(msg.sender, guy, wad);
        return true;
    }

    function transfer(address dst, uint wad) public returns (bool) {
        return transferFrom(msg.sender, dst, wad);
    }

    function transferFrom(address src, address dst, uint wad) public returns (bool) {
        require(balanceOf[src] >= wad, "Insufficient balance");
        if (src != msg.sender && allowance[src][msg.sender] != type(uint256).max) {
            require(allowance[src][msg.sender] >= wad, "Insufficient allowance");
            allowance[src][msg.sender] -= wad;
        }
        balanceOf[src] -= wad;
        balanceOf[dst] += wad;
        emit Transfer(src, dst, wad);
        return true;
    }
}`,
    annotations: [
      {
        id: "weth-receive",
        title: "Fallback/Receive Auto-Wrap",
        category: "architecture",
        startLine: 17,
        endLine: 19,
        plainEnglish:
          "Native ETH cannot implement ERC-20 functions like `approve()` or `transferFrom()`. `receive()` lets anyone send plain ETH straight to the WETH9 address—no calldata needed—and automatically mints 1:1 WETH by invoking `deposit()`.",
        workedExample:
          "Alice sends `1.5 ETH` via a standard MetaMask transfer (`msg.data = 0x`). The EVM enters `receive()` → calls `deposit()` → sets `balanceOf[Alice] += 1.5e18` and emits `Deposit(Alice, 1.5e18)`.",
        whatBreaksIfRemoved:
          "Plain ETH transfers to WETH9 revert outright, forcing every user and smart contract to construct ABI-encoded `deposit()` calldata.",
      },
      {
        id: "weth-cei",
        title: "Checks-Effects-Interactions on Withdraw",
        category: "security",
        startLine: 26,
        endLine: 32,
        plainEnglish:
          "Unwrapping WETH deducts `balanceOf[msg.sender] -= wad` **before** transferring native ETH via `.call{value: wad}(\"\")`, ensuring reentrant callbacks see an already-reduced balance.",
        workedExample:
          "Alice holds `2 WETH` and calls `withdraw(1.5e18)`. First `balanceOf[Alice]` drops to `0.5e18`. Only then does WETH9 send `1.5 ETH`. If Alice is a contract whose `receive()` re-enters `withdraw(1.5e18)`, `require(0.5e18 >= 1.5e18)` reverts!",
        whatBreaksIfRemoved:
          "Putting `.call{value: wad}` *before* subtracting `balanceOf[msg.sender]` would expose WETH9—holding billions in ETH—to instant reentrancy draining!",
      },
      {
        id: "weth-supply",
        title: "1:1 Solvency Invariant via address(this).balance",
        category: "math",
        startLine: 34,
        endLine: 36,
        plainEnglish:
          "Instead of tracking `totalSupply` in a separate storage slot (which costs extra gas on every mint/burn), WETH9 reads `address(this).balance` directly, guaranteeing every WETH is backed 1:1 by real ETH.",
        workedExample:
          "If WETH9 holds `1,250 ETH`, `totalSupply()` returns `1,250e18` automatically with zero extra `SSTORE` cost during deposits.",
        whatBreaksIfRemoved:
          "Storing a separate `_totalSupply` counter wastes 2,900+ gas on every wrap/unwrap and risks desync if ETH is force-sent via `selfdestruct`.",
      },
      {
        id: "weth-inf",
        title: "Infinite Allowance Gas Optimization",
        category: "gas",
        startLine: 49,
        endLine: 52,
        plainEnglish:
          "When you grant a trusted DEX router `approve(router, type(uint256).max)`, `transferFrom` treats `type(uint256).max` as infinite and skips subtracting `wad` from `allowance`, saving a storage write.",
        workedExample:
          "Alice calls `approve(Uniswap, 2^256 - 1)`. When Uniswap calls `transferFrom(Alice, Pair, 1e18)`, `allowance[Alice][Uniswap]` stays `2^256 - 1`, saving ~2,900 gas per swap.",
        whatBreaksIfRemoved:
          "Every `transferFrom` has to rewrite the `allowance` slot even for infinite approvals, adding unnecessary gas to every DEX swap.",
      },
    ],
    experiments: [
      "1. Compile & deploy WETH9.sol in the Sandbox (zero constructor args).",
      "2. Under Deployed Instances, enter `1.5` in Send Raw ETH -> click Send Raw ETH -> call `totalSupply()` and `balanceOf(Account 0)` to confirm `1500000000000000000` (1.5 ETH).",
      "3. Call `approve(Account 1, 115792089237316195423570985008687907853269984665640564039457584007913129639935)` (`uint256.max`), switch sender to Account 1, call `transferFrom(Account 0, Account 1, 500000000000000000)`, and verify `allowance(Account 0, Account 1)` remains unchanged!",
    ],
    auditChallenge: {
      question:
        "Why does WETH9 update `balanceOf[msg.sender] -= wad` BEFORE calling `msg.sender.transfer(wad)` inside `withdraw()`?",
      options: [
        "To save 2,100 gas on cold SLOADs.",
        "Checks-Effects-Interactions: if ETH execution enters a malicious fallback before decrementing balance, the contract could be drained via reentrancy.",
        "Because `totalSupply` is stored in a `constant` variable.",
      ],
      correctIndex: 1,
      explanation:
        "Even though `.transfer()` caps forwarded gas at 2,300 (historically limiting reentrancy), CEI guarantees state accounting is settled before any external control flow.",
    },
    sandboxFork: {
      title: "WETH9 Fork",
      activeFile: "WETH9.sol",
      files: {
        "WETH9.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract WETH9 {
    string public name = "Wrapped Ether";
    string public symbol = "WETH";
    uint8 public decimals = 18;

    event Approval(address indexed src, address indexed guy, uint wad);
    event Transfer(address indexed src, address indexed dst, uint wad);
    event Deposit(address indexed dst, uint wad);
    event Withdrawal(address indexed src, uint wad);

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    receive() external payable {
        deposit();
    }

    function deposit() public payable {
        balanceOf[msg.sender] += msg.value;
        emit Deposit(msg.sender, msg.value);
    }

    function withdraw(uint256 wad) public {
        require(balanceOf[msg.sender] >= wad, "Insufficient WETH");
        balanceOf[msg.sender] -= wad;
        (bool ok, ) = msg.sender.call{value: wad}("");
        require(ok, "ETH transfer failed");
        emit Withdrawal(msg.sender, wad);
    }

    function totalSupply() public view returns (uint256) {
        return address(this).balance;
    }

    function approve(address guy, uint256 wad) public returns (bool) {
        allowance[msg.sender][guy] = wad;
        emit Approval(msg.sender, guy, wad);
        return true;
    }

    function transfer(address dst, uint256 wad) public returns (bool) {
        return transferFrom(msg.sender, dst, wad);
    }

    function transferFrom(address src, address dst, uint256 wad) public returns (bool) {
        require(balanceOf[src] >= wad, "Insufficient balance");
        if (src != msg.sender && allowance[src][msg.sender] != type(uint256).max) {
            require(allowance[src][msg.sender] >= wad, "Insufficient allowance");
            allowance[src][msg.sender] -= wad;
        }
        balanceOf[src] -= wad;
        balanceOf[dst] += wad;
        emit Transfer(src, dst, wad);
        return true;
    }
}
`,
      },
    },
  },
  {
    id: "openzeppelin-core",
    name: "OpenZeppelin ERC20 & ReentrancyGuard",
    protocol: "OpenZeppelin Contracts v5",
    difficulty: "Beginner",
    fileName: "OZCorePatterns.sol",
    summary:
      "Dissect the industry-standard ERC-20 `_update` architecture, ERC-6093 custom errors, and gas-optimized `1`/`2` reentrancy lock.",
    keyTakeaways: [
      "v5 unifies mint, burn, and transfer into a single internal `_update(from, to, value)` hook.",
      "Custom errors (`ERC20InsufficientBalance`) replace string reverts for smaller bytecode.",
      "ReentrancyGuard avoids 0 -> 1 cold storage writes by toggling between 1 and 2.",
    ],
    flowSteps: [
      { actor: "Caller", action: "transfer() / _mint() / _burn()", detail: "All supply & balance mutations funnel through _update()" },
      { actor: "_update()", action: "unchecked balance math", detail: "Safe after explicit `< value` check, saving overflow checks" },
      { actor: "nonReentrant", action: "_status 1 -> 2 -> 1", detail: "Blocks nested re-entry across all guarded functions" },
    ],
    sourceCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract OZShowcaseToken is ERC20, ReentrancyGuard {
    // ReentrancyGuard stores _status = 1 (NOT_ENTERED) vs 2 (ENTERED)
    // ERC20 routes _mint, _burn, and transfer through one _update() hook.
    uint256 public constant CAP = 10_000_000 ether;

    error CapExceeded(uint256 total, uint256 cap);

    constructor() ERC20("OZ Showcase", "OZS") {
        _mint(msg.sender, 1_000 ether);
    }

    function mintWithLock(address to, uint256 amount) external nonReentrant {
        _mint(to, amount);
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (from == address(0) && totalSupply() > CAP) {
            revert CapExceeded(totalSupply(), CAP);
        }
    }
}`,
    annotations: [
      {
        id: "oz-guard",
        title: "Non-Zero ReentrancyGuard Pattern",
        category: "gas",
        startLine: 8,
        endLine: 9,
        plainEnglish:
          "`ReentrancyGuard` uses `_status = 1` (unlocked) and `_status = 2` (locked) instead of `0` and `1`. Why? In the EVM, writing `0 -> non-zero` costs **20,000 gas**, whereas `1 -> 2` costs only **2,900 gas** (plus a cheap 100-gas warm reset back to `1`).",
        workedExample:
          "Constructor sets `_status = 1`. Calling `mintWithLock()` flips `1 -> 2` (2,900 gas), runs `_mint()`, then flips `2 -> 1` (100 gas)—saving ~17,000 gas on every single call compared to `0 -> 1 -> 0`!",
        whatBreaksIfRemoved:
          "Using `0` as unlocked forces every external call to pay the full 20,000-gas cold `SSTORE` penalty on every transaction.",
      },
      {
        id: "oz-hook",
        title: "Single _update() Supply Invariant Hook",
        category: "architecture",
        startLine: 22,
        endLine: 27,
        plainEnglish:
          "OpenZeppelin v5 unified `_mint`, `_burn`, and `_transfer` so ALL balance & supply mutations flow through one internal `_update(from, to, value)` hook. Overriding `_update` enforces invariants in a single choke point.",
        workedExample:
          "Constructor mints `1,000e18` (`from == address(0)`). `super._update` raises `totalSupply()` to `1,000e18`, then checks `totalSupply() > 10_000_000e18`. If someone later mints `10_000_000e18`, `totalSupply()` becomes `10,001,000e18 > CAP` and reverts!",
        whatBreaksIfRemoved:
          "Checking `CAP` only in one public function leaves backdoors if another internal mint path (like staking rewards) is added later.",
      },
      {
        id: "oz-custom-err",
        title: "ERC-6093 Typed Custom Errors",
        category: "security",
        startLine: 12,
        endLine: 12,
        plainEnglish:
          "Standardizes machine-readable errors (`CapExceeded(total, cap)`, `ERC20InsufficientBalance(sender, balance, needed)`) across wallets and block explorers while shrinking bytecode size.",
        workedExample:
          "Attempting to mint `10_000_000e18` reverts with `CapExceeded(10001000000000000000000000, 10000000000000000000000000)`—telling the caller exact numbers!",
        whatBreaksIfRemoved:
          "Generic string errors bloat bytecode toward the 24 KB limit and force frontends to parse fragile English strings.",
      },
    ],
    experiments: [
      "1. Compile & deploy `OZShowcaseToken` (0 constructor args) — deployer starts with `1,000e18` tokens.",
      "2. Call `mintWithLock(Account 0, 10000000000000000000000000)` (`10M ether`) and inspect the decoded `CapExceeded` custom error in the Sandbox console.",
      "3. Switch to Account 1 and call `transfer(Account 0, 1)` to observe OpenZeppelin's `ERC20InsufficientBalance` error.",
    ],
    auditChallenge: {
      question:
        "How does OpenZeppelin's `ReentrancyGuard` block cross-function reentrancy across `mintWithLock` and another guarded function?",
      options: [
        "It marks functions `pure` at runtime.",
        "It writes a non-zero lock value (`_ENTERED = 2`) into a shared storage slot before execution and reverts any nested call before resetting it.",
        "It disables `msg.sender` for 1 block.",
      ],
      correctIndex: 1,
      explanation:
        "All functions decorated with `nonReentrant` share the same `_status` slot, blocking both self-reentrancy and cross-function reentrancy in one transaction.",
    },
    sandboxFork: {
      title: "OpenZeppelin v5 Showcase",
      activeFile: "OZCorePatterns.sol",
      files: {
        "OZCorePatterns.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract OZShowcaseToken is ERC20, ReentrancyGuard {
    uint256 public constant CAP = 10_000_000 ether;
    error CapExceeded(uint256 total, uint256 cap);

    constructor() ERC20("OZ Showcase", "OZS") {
        _mint(msg.sender, 1_000 ether);
    }

    function mintWithLock(address to, uint256 amount) external nonReentrant {
        _mint(to, amount);
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (from == address(0) && totalSupply() > CAP) {
            revert CapExceeded(totalSupply(), CAP);
        }
    }
}
`,
      },
    },
  },
  {
    id: "uniswap-v2",
    name: "Uniswap V2 — UniswapV2Pair Core",
    protocol: "Uniswap V2",
    difficulty: "Advanced",
    fileName: "UniswapV2PairSlice.sol",
    summary:
      "Study the canonical constant-product AMM: optimistic flash swaps, UQ112x112 TWAP price accumulators, MINIMUM_LIQUIDITY burn, and USDT-safe transfers.",
    keyTakeaways: [
      "Burning MINIMUM_LIQUIDITY (1000 wei) to address(0) on first mint prevents share inflation attacks.",
      "reserve0, reserve1, and blockTimestampLast pack into ONE 32-byte slot (uint112 + uint112 + uint32).",
      "Optimistic transfer-first swap() enables zero-fee-upfront Flash Swaps enforced by `balance0Adjusted * balance1Adjusted >= reserve0 * reserve1 * 1000^2`.",
    ],
    flowSteps: [
      { actor: "Trader / Flash Borrower", action: "pair.swap(out0, out1, to, data)", detail: "Pair optimistically sends output tokens FIRST" },
      { actor: "Callback (if data.length > 0)", action: "uniswapV2Call(sender, out0, out1, data)", detail: "Borrower executes arbitrage and returns tokens + 0.3% fee" },
      { actor: "UniswapV2Pair", action: "Verify adjusted K invariant", detail: "Asserts post-callback balances satisfy constant product with 0.3% fee" },
    ],
    sourceCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

contract UniswapV2PairSlice {
    uint256 public constant MINIMUM_LIQUIDITY = 1000;
    bytes4 private constant SELECTOR = bytes4(keccak256("transfer(address,uint256)"));

    address public immutable token0;
    address public immutable token1;

    uint112 private reserve0;
    uint112 private reserve1;
    uint32  private blockTimestampLast;

    uint256 public price0CumulativeLast;
    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;

    uint256 private unlocked = 1;
    modifier lock() {
        require(unlocked == 1, "UniswapV2: LOCKED");
        unlocked = 0;
        _;
        unlocked = 1;
    }

    constructor(address _token0, address _token1) {
        token0 = _token0;
        token1 = _token1;
    }

    function _safeTransfer(address token, address to, uint256 value) private {
        (bool success, bytes memory data) = token.call(abi.encodeWithSelector(SELECTOR, to, value));
        require(success && (data.length == 0 || abi.decode(data, (bool))), "UniswapV2: TRANSFER_FAILED");
    }

    function _update(uint256 balance0, uint256 balance1, uint112 _reserve0, uint112 _reserve1) private {
        uint32 blockTimestamp = uint32(block.timestamp % 2 ** 32);
        uint32 timeElapsed = blockTimestamp - blockTimestampLast;
        if (timeElapsed > 0 && _reserve0 != 0 && _reserve1 != 0) {
            price0CumulativeLast += ((uint256(_reserve1) << 112) / _reserve0) * timeElapsed;
        }
        reserve0 = uint112(balance0);
        reserve1 = uint112(balance1);
        blockTimestampLast = blockTimestamp;
    }

    function mint(address to) external lock returns (uint256 liquidity) {
        uint256 balance0 = IERC20(token0).balanceOf(address(this));
        uint256 balance1 = IERC20(token1).balanceOf(address(this));
        uint256 amount0 = balance0 - reserve0;
        uint256 amount1 = balance1 - reserve1;

        if (totalSupply == 0) {
            liquidity = Math.sqrt(amount0 * amount1) - MINIMUM_LIQUIDITY;
            balanceOf[address(0)] += MINIMUM_LIQUIDITY;
            totalSupply += MINIMUM_LIQUIDITY;
        } else {
            liquidity = Math.min((amount0 * totalSupply) / reserve0, (amount1 * totalSupply) / reserve1);
        }
        require(liquidity > 0, "UniswapV2: INSUFFICIENT_LIQUIDITY_MINTED");
        balanceOf[to] += liquidity;
        totalSupply += liquidity;
        _update(balance0, balance1, reserve0, reserve1);
    }

    function swap(uint256 amount0Out, uint256 amount1Out, address to) external lock {
        require(amount0Out > 0 || amount1Out > 0, "UniswapV2: INSUFFICIENT_OUTPUT_AMOUNT");
        (uint112 _reserve0, uint112 _reserve1) = (reserve0, reserve1);
        require(amount0Out < _reserve0 && amount1Out < _reserve1, "UniswapV2: INSUFFICIENT_LIQUIDITY");

        if (amount0Out > 0) _safeTransfer(token0, to, amount0Out);
        if (amount1Out > 0) _safeTransfer(token1, to, amount1Out);

        uint256 balance0 = IERC20(token0).balanceOf(address(this));
        uint256 balance1 = IERC20(token1).balanceOf(address(this));
        uint256 amount0In = balance0 > _reserve0 - amount0Out ? balance0 - (_reserve0 - amount0Out) : 0;
        uint256 amount1In = balance1 > _reserve1 - amount1Out ? balance1 - (_reserve1 - amount1Out) : 0;
        require(amount0In > 0 || amount1In > 0, "UniswapV2: INSUFFICIENT_INPUT_AMOUNT");

        uint256 balance0Adjusted = balance0 * 1000 - amount0In * 3;
        uint256 balance1Adjusted = balance1 * 1000 - amount1In * 3;
        require(balance0Adjusted * balance1Adjusted >= uint256(_reserve0) * _reserve1 * (1000 ** 2), "UniswapV2: K");

        _update(balance0, balance1, _reserve0, _reserve1);
    }
}`,
    annotations: [
      {
        id: "uni-pack",
        title: "Single-Slot Reserve Packing (112 + 112 + 32 = 256 bits)",
        category: "gas",
        startLine: 14,
        endLine: 16,
        plainEnglish:
          "Uniswap V2 squeezes `reserve0` (14 bytes), `reserve1` (14 bytes), and `blockTimestampLast` (4 bytes) into **one 32-byte storage slot** (`112 + 112 + 32 = 256` bits). Every swap reads and updates all three in a single `SLOAD`/`SSTORE`!",
        workedExample:
          "Max `uint112` is `2^112 - 1 ≈ 5.19 × 10^33` (more than 5 trillion quadrillion 18-decimal tokens), plenty for pool reserves while saving ~20,000 gas per swap setup.",
        whatBreaksIfRemoved:
          "Using `uint256` for both reserves forces 3 separate storage slots instead of 1, tripling reserve read/write gas on every trade.",
      },
      {
        id: "uni-safetransfer",
        title: "USDT-Compatible _safeTransfer",
        category: "security",
        startLine: 35,
        endLine: 38,
        plainEnglish:
          "Some major tokens (like Tether USDT on Ethereum) omit the `bool` return value from `transfer()`. Calling `.call` and checking `data.length == 0 || abi.decode(data, (bool))` works safely for both compliant and non-standard ERC-20s.",
        workedExample:
          "When `swap()` sends out USDT (`data = 0x`), `data.length == 0` evaluates `true` so the swap succeeds; if a token returns `false` (`0x00...00`), `abi.decode(data, (bool))` is `false` and reverts!",
        whatBreaksIfRemoved:
          "Using standard `IERC20(token).transfer(...)` causes Solidity 0.8 to revert on empty return data, permanently breaking USDT pools!",
      },
      {
        id: "uni-twap",
        title: "UQ112x112 TWAP Accumulator",
        category: "math",
        startLine: 40,
        endLine: 49,
        plainEnglish:
          "At the first trade of a new block, `_update` records the **previous** block's closing price multiplied by `timeElapsed` into `price0CumulativeLast`. An attacker manipulating reserves inside the current block cannot alter the already-elapsed interval!",
        workedExample:
          "Suppose Pool holds `100 ETH` (`reserve0`) and `200,000 USDC` (`reserve1`, price = `2,000`) for `120 seconds` (10 blocks). `price0CumulativeLast` increases by `(2000 << 112) * 120`. Dividing `(cumNow - cum10MinAgo) / 600` yields the true 10-minute TWAP.",
        whatBreaksIfRemoved:
          "Without cumulative time-weighted prices, downstream lending protocols would rely on spot reserves, which flash loans can skew in 1 transaction.",
      },
      {
        id: "uni-minliq",
        title: "MINIMUM_LIQUIDITY Anti-Inflation Burn",
        category: "security",
        startLine: 57,
        endLine: 61,
        plainEnglish:
          "On the very first `mint()`, Uniswap permanently locks `1000 wei` of LP shares at `address(0)`. Because totalSupply can never return to tiny numbers like `1 wei`, an attacker cannot profitably inflate the price of 1 LP share via donations.",
        workedExample:
          "First LP deposits `1e18` Token0 + `1e18` Token1. `sqrt(1e18 * 1e18) = 1e18` shares: `1000` go forever to `address(0)` and `1e18 - 1000` go to the LP.",
        whatBreaksIfRemoved:
          "A first depositor could mint `1 wei` LP share, donate `100,000` tokens directly to the pair, and force future LPs' share calculation to round down to `0`!",
      },
      {
        id: "uni-k",
        title: "Optimistic Flash Swap & 0.3% Fee K-Invariant",
        category: "math",
        startLine: 70,
        endLine: 88,
        plainEnglish:
          "`swap()` sends output tokens **first**, checks real token balances inside `address(this)` **after**, computes how much input arrived (`balance - (reserve - amountOut)`), and verifies `balance0Adjusted * balance1Adjusted >= reserve0 * reserve1 * 1000^2` (charging a 0.3% fee).",
        workedExample:
          "Pool has `1000` T0 and `1000` T1 (`K = 1,000,000`). Trader sends `100` T0 and asks for `90` T1 (`amount1Out = 90`). New balances: `1100` T0, `910` T1. Adjusted: `(1100*1000 - 100*3) * (910*1000) = 1,099,700 * 910,000 = 1.000727 × 10^12 >= 1.0 × 10^12` → Valid!",
        whatBreaksIfRemoved:
          "Checking only `balance0 * balance1 >= reserve0 * reserve1` without subtracting `amountIn * 3` removes the 0.3% LP swap fee; removing the `K` check lets anyone steal the entire pool for free!",
      },
    ],
    experiments: [
      "1. Deploy two `MockERC20` contracts (Token A & Token B), then deploy `UniswapV2PairSlice(tokenA, tokenB)`.",
      "2. Call `transfer(pairAddress, 1000000000000000000000)` (`1000 ether`) on BOTH tokens, then call `mint(Account 0)` -> check `getReserves()` and `totalSupply()`.",
      "3. Click **+1h** in Time-Warp, send `100e18` Token A to the pair, and call `swap(0, 90000000000000000000, Account 0)` to see `price0CumulativeLast` and reserves update!",
    ],
    auditChallenge: {
      question:
        "Why does `UniswapV2Pair.swap()` optimistically transfer output tokens BEFORE enforcing the constant-product `K` invariant check?",
      options: [
        "So external callers can execute Flash Swaps using the borrowed tokens to arbitrage and repay (plus 0.3% fee) within the exact same transaction!",
        "Because Solidity cannot read `reserve0` before an external transfer.",
        "To bypass ERC-20 `approve()` checks.",
      ],
      correctIndex: 0,
      explanation:
        "Sending tokens before verifying `balance0Adjusted * balance1Adjusted >= reserve0 * reserve1 * 1000^2` enables native flash swaps while the pair's `lock` prevents reentrant double-accounting.",
    },
    sandboxFork: {
      title: "Uniswap V2 Pair Sandbox",
      activeFile: "UniswapV2PairSlice.sol",
      files: {
        "MockERC20.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockERC20 is ERC20 {
    constructor(string memory n, string memory s) ERC20(n, s) {
        _mint(msg.sender, 1_000_000 ether);
    }
}
`,
        "UniswapV2PairSlice.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

contract UniswapV2PairSlice {
    uint256 public constant MINIMUM_LIQUIDITY = 1000;
    bytes4 private constant SELECTOR = bytes4(keccak256("transfer(address,uint256)"));

    address public immutable token0;
    address public immutable token1;

    uint112 private reserve0;
    uint112 private reserve1;
    uint32 private blockTimestampLast;

    uint256 public price0CumulativeLast;
    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;

    uint256 private unlocked = 1;
    modifier lock() {
        require(unlocked == 1, "UniswapV2: LOCKED");
        unlocked = 0;
        _;
        unlocked = 1;
    }

    constructor(address _token0, address _token1) {
        token0 = _token0;
        token1 = _token1;
    }

    function getReserves() external view returns (uint112, uint112, uint32) {
        return (reserve0, reserve1, blockTimestampLast);
    }

    function _safeTransfer(address token, address to, uint256 value) private {
        (bool success, bytes memory data) = token.call(abi.encodeWithSelector(SELECTOR, to, value));
        require(success && (data.length == 0 || abi.decode(data, (bool))), "UniswapV2: TRANSFER_FAILED");
    }

    function _update(uint256 balance0, uint256 balance1, uint112 _reserve0, uint112 _reserve1) private {
        uint32 blockTimestamp = uint32(block.timestamp % 2 ** 32);
        uint32 timeElapsed = blockTimestamp - blockTimestampLast;
        if (timeElapsed > 0 && _reserve0 != 0 && _reserve1 != 0) {
            price0CumulativeLast += ((uint256(_reserve1) << 112) / _reserve0) * timeElapsed;
        }
        reserve0 = uint112(balance0);
        reserve1 = uint112(balance1);
        blockTimestampLast = blockTimestamp;
    }

    function mint(address to) external lock returns (uint256 liquidity) {
        uint256 balance0 = IERC20(token0).balanceOf(address(this));
        uint256 balance1 = IERC20(token1).balanceOf(address(this));
        uint256 amount0 = balance0 - reserve0;
        uint256 amount1 = balance1 - reserve1;

        if (totalSupply == 0) {
            liquidity = Math.sqrt(amount0 * amount1) - MINIMUM_LIQUIDITY;
            balanceOf[address(0)] += MINIMUM_LIQUIDITY;
            totalSupply += MINIMUM_LIQUIDITY;
        } else {
            liquidity = Math.min((amount0 * totalSupply) / reserve0, (amount1 * totalSupply) / reserve1);
        }
        require(liquidity > 0, "UniswapV2: INSUFFICIENT_LIQUIDITY_MINTED");
        balanceOf[to] += liquidity;
        totalSupply += liquidity;
        _update(balance0, balance1, reserve0, reserve1);
    }

    function swap(uint256 amount0Out, uint256 amount1Out, address to) external lock {
        require(amount0Out > 0 || amount1Out > 0, "UniswapV2: INSUFFICIENT_OUTPUT_AMOUNT");
        (uint112 _reserve0, uint112 _reserve1) = (reserve0, reserve1);
        require(amount0Out < _reserve0 && amount1Out < _reserve1, "UniswapV2: INSUFFICIENT_LIQUIDITY");

        if (amount0Out > 0) _safeTransfer(token0, to, amount0Out);
        if (amount1Out > 0) _safeTransfer(token1, to, amount1Out);

        uint256 balance0 = IERC20(token0).balanceOf(address(this));
        uint256 balance1 = IERC20(token1).balanceOf(address(this));
        uint256 amount0In = balance0 > _reserve0 - amount0Out ? balance0 - (_reserve0 - amount0Out) : 0;
        uint256 amount1In = balance1 > _reserve1 - amount1Out ? balance1 - (_reserve1 - amount1Out) : 0;
        require(amount0In > 0 || amount1In > 0, "UniswapV2: INSUFFICIENT_INPUT_AMOUNT");

        uint256 balance0Adjusted = balance0 * 1000 - amount0In * 3;
        uint256 balance1Adjusted = balance1 * 1000 - amount1In * 3;
        require(balance0Adjusted * balance1Adjusted >= uint256(_reserve0) * _reserve1 * (1000 ** 2), "UniswapV2: K");

        _update(balance0, balance1, _reserve0, _reserve1);
    }
}
`,
      },
    },
  },
  {
    id: "safe-multisig",
    name: "Safe (Gnosis Safe) — execTransaction Core",
    protocol: "Safe Smart Account",
    difficulty: "Advanced",
    fileName: "SafeCoreSlice.sol",
    summary:
      "How Safe secures tens of billions in treasury assets using off-chain EIP-712 signatures, strictly ascending owner checks, and monotonic nonces.",
    keyTakeaways: [
      "Off-chain signatures mean co-signers pay ZERO gas to approve; only the final executor submits one tx.",
      "Requiring `currentOwner > lastOwner` guarantees signer uniqueness in O(N) without a temporary mapping.",
      "Incrementing `nonce++` BEFORE verifying & executing blocks signature replay.",
    ],
    flowSteps: [
      { actor: "Signers 1..M", action: "Sign EIP-712 SafeTxHash off-chain", detail: "Zero gas cost; bound to chainId, Safe address, and nonce" },
      { actor: "Relayer / Signer", action: "execTransaction(..., signatures)", detail: "Submits packed 65-byte (r,s,v) signatures sorted by owner address" },
      { actor: "Safe.sol", action: "checkSignatures + execute", detail: "Recovers signers via ecrecover, verifies ascending order, increments nonce, executes call" },
    ],
    sourceCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract SafeCoreSlice {
    bytes32 private constant DOMAIN_SEPARATOR_TYPEHASH =
        keccak256("EIP712Domain(uint256 chainId,address verifyingContract)");
    bytes32 private constant SAFE_TX_TYPEHASH =
        keccak256("SafeTx(address to,uint256 value,bytes data,uint256 nonce)");

    mapping(address => bool) public isOwner;
    uint256 public threshold;
    uint256 public nonce;

    event ExecutionSuccess(bytes32 indexed txHash);

    constructor(address[] memory owners, uint256 _threshold) {
        require(_threshold > 0 && _threshold <= owners.length, "GS201");
        for (uint256 i = 0; i < owners.length; i++) {
            require(owners[i] != address(0) && !isOwner[owners[i]], "GS203");
            isOwner[owners[i]] = true;
        }
        threshold = _threshold;
    }

    receive() external payable {}

    function domainSeparator() public view returns (bytes32) {
        return keccak256(abi.encode(DOMAIN_SEPARATOR_TYPEHASH, block.chainid, address(this)));
    }

    function getTransactionHash(address to, uint256 value, bytes calldata data, uint256 _nonce)
        public
        view
        returns (bytes32)
    {
        bytes32 safeTxHash = keccak256(abi.encode(SAFE_TX_TYPEHASH, to, value, keccak256(data), _nonce));
        return keccak256(abi.encodePacked(bytes1(0x19), bytes1(0x01), domainSeparator(), safeTxHash));
    }

    function execTransaction(
        address to,
        uint256 value,
        bytes calldata data,
        bytes calldata signatures
    ) external returns (bool success) {
        bytes32 txHash = getTransactionHash(to, value, data, nonce);
        nonce++;
        checkSignatures(txHash, signatures);
        (success, ) = to.call{value: value}(data);
        require(success, "GS013");
        emit ExecutionSuccess(txHash);
    }

    function checkSignatures(bytes32 dataHash, bytes calldata signatures) public view {
        require(signatures.length >= threshold * 65, "GS020");
        address lastOwner = address(0);
        for (uint256 i = 0; i < threshold; i++) {
            uint256 offset = i * 65;
            bytes32 r;
            bytes32 s;
            uint8 v;
            assembly {
                let sigPtr := add(signatures.offset, offset)
                r := calldataload(sigPtr)
                s := calldataload(add(sigPtr, 32))
                v := byte(0, calldataload(add(sigPtr, 64)))
            }
            address currentOwner = ecrecover(dataHash, v, r, s);
            require(currentOwner > lastOwner && isOwner[currentOwner], "GS026");
            lastOwner = currentOwner;
        }
    }
}`,
    annotations: [
      {
        id: "safe-eip712",
        title: "EIP-712 Domain Binding",
        category: "security",
        startLine: 27,
        endLine: 37,
        plainEnglish:
          "Safe combines `block.chainid`, `address(this)`, and the transaction parameters into an EIP-712 digest (`0x1901 || domainSeparator || safeTxHash`). Signers approve this exact digest off-chain for zero gas.",
        workedExample:
          "Signing a transfer on Base (`chainId = 8453`) produces digest `0x8c2...`. Submitting that same signature to a Safe at the same address on Ethereum Mainnet (`chainId = 1`) computes a different `domainSeparator()`, so `ecrecover` recovers a random invalid address and reverts `GS026`!",
        whatBreaksIfRemoved:
          "Without `chainId` and `address(this)`, an attacker can replay a signer's approval across chains or across different Safe wallets owned by the same signers.",
      },
      {
        id: "safe-nonce",
        title: "Pre-Execution Nonce Increment",
        category: "security",
        startLine: 45,
        endLine: 48,
        plainEnglish:
          "Before running `to.call{value: value}(data)`, Safe hashes the current `nonce` and immediately increments `nonce++`. Every signed payload is strictly single-use.",
        workedExample:
          "Safe `nonce` starts at `0`. Signers approve `nonce = 0` to pay Alice `1 ETH`. `execTransaction` increments `nonce` to `1` before calling Alice—so neither Alice (via `receive()`) nor anyone else can replay the `nonce = 0` signatures!",
        whatBreaksIfRemoved:
          "Without monotonic `nonce++`, anyone can replay the same signed transaction in a loop until the Safe's entire treasury is drained.",
      },
      {
        id: "safe-sorted",
        title: "Sorted Signer Uniqueness Trick (currentOwner > lastOwner)",
        category: "gas",
        startLine: 55,
        endLine: 72,
        plainEnglish:
          "To confirm `M` *distinct* owners signed, naive code loops through an array or writes temporary storage to catch duplicates. Safe sorts signatures off-chain by ascending owner address and asserts `currentOwner > lastOwner`—proving uniqueness AND `!= address(0)` in one CPU instruction!",
        workedExample:
          "Owners are `0x3C44...` and `0x7099...`. `lastOwner` starts at `0x0`. Sig 0 recovers `0x3C44... > 0x0` (OK -> `lastOwner = 0x3C44...`). Sig 1 recovers `0x7099... > 0x3C44...` (OK!). Reusing `0x3C44...` twice fails `0x3C44... > 0x3C44...`!",
        whatBreaksIfRemoved:
          "Omitting `currentOwner > lastOwner` lets 1 compromised owner paste their single 65-byte signature `M` times to pass a 3-of-5 threshold check!",
      },
    ],
    experiments: [
      "1. Deploy `SafeCoreSlice` with owners `[\"0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266\",\"0x70997970C51812dc3A010C7d01b50e0d17dc79C8\"]` and threshold `2`.",
      "2. Call `domainSeparator()` and `getTransactionHash(0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC, 1000000000000000000, 0x, 0)` to inspect the exact EIP-712 signing digest.",
      "3. Call `execTransaction` with short invalid signatures `0x1234` and observe error `GS020` (insufficient signature bytes).",
    ],
    auditChallenge: {
      question:
        "What prevents a single Safe signer from reusing the exact same ECDSA signature twice (`threshold = 2`) to fake 2 approvals?",
      options: [
        "The Safe contract charges double gas per duplicate address.",
        "`checkSignatures()` enforces strictly ascending recovered signer addresses (`currentOwner > lastOwner`), guaranteeing every signature belongs to a distinct owner.",
        "ECDSA nonces randomize `ecrecover` automatically.",
      ],
      correctIndex: 1,
      explanation:
        "Sorting signers in strictly increasing numerical address order guarantees uniqueness in O(N) time with zero mapping storage writes.",
    },
    sandboxFork: {
      title: "Safe Core Slice",
      activeFile: "SafeCoreSlice.sol",
      files: {
        "SafeCoreSlice.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract SafeCoreSlice {
    bytes32 private constant DOMAIN_SEPARATOR_TYPEHASH =
        keccak256("EIP712Domain(uint256 chainId,address verifyingContract)");
    bytes32 private constant SAFE_TX_TYPEHASH =
        keccak256("SafeTx(address to,uint256 value,bytes data,uint256 nonce)");

    mapping(address => bool) public isOwner;
    uint256 public threshold;
    uint256 public nonce;

    event ExecutionSuccess(bytes32 indexed txHash);

    constructor(address[] memory owners, uint256 _threshold) {
        require(_threshold > 0 && _threshold <= owners.length, "GS201");
        for (uint256 i = 0; i < owners.length; i++) {
            require(owners[i] != address(0) && !isOwner[owners[i]], "GS203");
            isOwner[owners[i]] = true;
        }
        threshold = _threshold;
    }

    receive() external payable {}

    function domainSeparator() public view returns (bytes32) {
        return keccak256(abi.encode(DOMAIN_SEPARATOR_TYPEHASH, block.chainid, address(this)));
    }

    function getTransactionHash(address to, uint256 value, bytes calldata data, uint256 _nonce)
        public
        view
        returns (bytes32)
    {
        bytes32 safeTxHash = keccak256(abi.encode(SAFE_TX_TYPEHASH, to, value, keccak256(data), _nonce));
        return keccak256(abi.encodePacked(bytes1(0x19), bytes1(0x01), domainSeparator(), safeTxHash));
    }

    function execTransaction(
        address to,
        uint256 value,
        bytes calldata data,
        bytes calldata signatures
    ) external returns (bool success) {
        bytes32 txHash = getTransactionHash(to, value, data, nonce);
        nonce++;
        checkSignatures(txHash, signatures);
        (success, ) = to.call{value: value}(data);
        require(success, "GS013");
        emit ExecutionSuccess(txHash);
    }

    function checkSignatures(bytes32 dataHash, bytes calldata signatures) public view {
        require(signatures.length >= threshold * 65, "GS020");
        address lastOwner = address(0);
        for (uint256 i = 0; i < threshold; i++) {
            uint256 offset = i * 65;
            bytes32 r;
            bytes32 s;
            uint8 v;
            assembly {
                let sigPtr := add(signatures.offset, offset)
                r := calldataload(sigPtr)
                s := calldataload(add(sigPtr, 32))
                v := byte(0, calldataload(add(sigPtr, 64)))
            }
            address currentOwner = ecrecover(dataHash, v, r, s);
            require(currentOwner > lastOwner && isOwner[currentOwner], "GS026");
            lastOwner = currentOwner;
        }
    }
}
`,
      },
    },
  },
  {
    id: "aave-v3",
    name: "Aave V3 — Flash Loan & Index Pool Core",
    protocol: "Aave V3",
    difficulty: "Advanced",
    fileName: "AaveFlashPoolSlice.sol",
    summary:
      "Explore how Aave scales interest across millions of users in O(1) via a cumulative liquidityIndex and enforces atomic flashLoanSimple callbacks.",
    keyTakeaways: [
      "Updating every user's balance on every block is impossible—Aave stores scaled balances and multiplies by a growing RAY (1e27) liquidityIndex.",
      "Flash loans require ZERO collateral because the pool verifies `balanceAfter >= balanceBefore + premium` before returning.",
    ],
    flowSteps: [
      { actor: "Borrower Contract", action: "flashLoanSimple(receiver, asset, amount)", detail: "Pool records pre-loan liquidity balance and transfers principal" },
      { actor: "Receiver", action: "executeOperation(asset, amount, premium, initiator)", detail: "Executes arbitrage/refinance and approves Pool for amount + premium" },
      { actor: "Aave Pool", action: "transferFrom(receiver, pool, amount + premium)", detail: "Pulls repayment + 0.05% fee or reverts entire transaction atomically" },
    ],
    sourceCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

interface IFlashLoanSimpleReceiver {
    function executeOperation(
        address asset,
        uint256 amount,
        uint256 premium,
        address initiator
    ) external returns (bool);
}

contract AaveFlashPoolSlice {
    uint256 public constant RAY = 1e27;
    uint256 public constant FLASHLOAN_PREMIUM_BPS = 5; // 0.05%

    IERC20 public immutable reserveToken;
    uint256 public liquidityIndex = RAY;
    mapping(address => uint256) public scaledBalances;

    event FlashLoan(address indexed receiver, uint256 amount, uint256 premium);

    constructor(address _token) {
        reserveToken = IERC20(_token);
    }

    function supply(uint256 amount) external {
        require(reserveToken.transferFrom(msg.sender, address(this), amount), "Transfer failed");
        uint256 scaled = (amount * RAY) / liquidityIndex;
        scaledBalances[msg.sender] += scaled;
    }

    function balanceOf(address user) public view returns (uint256) {
        return (scaledBalances[user] * liquidityIndex) / RAY;
    }

    function flashLoanSimple(address receiverAddress, uint256 amount) external {
        uint256 availableBefore = reserveToken.balanceOf(address(this));
        require(availableBefore >= amount, "Insufficient liquidity");

        uint256 premium = (amount * FLASHLOAN_PREMIUM_BPS) / 10_000;
        require(reserveToken.transfer(receiverAddress, amount), "Loan transfer failed");

        require(
            IFlashLoanSimpleReceiver(receiverAddress).executeOperation(
                address(reserveToken),
                amount,
                premium,
                msg.sender
            ),
            "Callback failed"
        );

        require(
            reserveToken.transferFrom(receiverAddress, address(this), amount + premium),
            "Repayment failed"
        );
        uint256 availableAfter = reserveToken.balanceOf(address(this));
        require(availableAfter >= availableBefore + premium, "Flash loan unpaid");

        // Accrue premium across all suppliers via liquidityIndex
        if (availableBefore > 0) {
            liquidityIndex = (liquidityIndex * availableAfter) / availableBefore;
        }
        emit FlashLoan(receiverAddress, amount, premium);
    }
}`,
    annotations: [
      {
        id: "aave-ray",
        title: "O(1) Interest Accrual via RAY Scaled Balances",
        category: "math",
        startLine: 29,
        endLine: 37,
        plainEnglish:
          "A lending pool with 100,000 suppliers cannot loop over every user every second to add interest (it would hit the 30M block gas limit!). Instead, Aave stores a normalized `scaledBalance = amount * RAY / liquidityIndex`, and multiplies by the growing `liquidityIndex` (`1e27` = 1.0) on read.",
        workedExample:
          "Alice supplies `10,000` USDC when `liquidityIndex = 1.0 × 1e27` → `scaledBalances[Alice] = 10,000`. Later, flash-loan fees raise `liquidityIndex` by 0.5% to `1.005 × 1e27`. `balanceOf(Alice)` automatically reads `10,000 × 1.005 = 10,050` USDC in O(1) gas!",
        whatBreaksIfRemoved:
          "Storing raw token balances without `liquidityIndex` scaling forces either an unscalable O(N) loop over all users or no automatic interest distribution.",
      },
      {
        id: "aave-callback",
        title: "Atomic Flash Loan Callback & Premium Invariant",
        category: "security",
        startLine: 45,
        endLine: 60,
        plainEnglish:
          "Aave sends the full `amount` with **zero collateral**, calls `executeOperation(...)` on the borrower's contract so it can trade or refinance, and then pulls `amount + premium` (0.05%) back via `transferFrom`. Because Ethereum transactions are atomic, if repayment fails, the entire loan vanishes as if it never occurred!",
        workedExample:
          "Pool holds `10,000` USDC. `FlashBorrower` borrows `10,000` USDC (`premium = 5` USDC = 0.05%), approves `10,005` USDC inside `executeOperation`, and Pool checks `availableAfter >= 10,005`. Pool now holds `10,005` USDC and `liquidityIndex` grows by `10005 / 10000`!",
        whatBreaksIfRemoved:
          "Omitting `require(availableAfter >= availableBefore + premium)` allows any contract to borrow the entire Aave reserve and never pay it back!",
      },
    ],
    experiments: [
      "1. Deploy `MockUSDC`, `AaveFlashPoolSlice(mockUsdc)`, and `FlashBorrower`.",
      "2. On `MockUSDC`, call `approve(poolAddress, 10000000000000000000000)` (`10,000 ether`) and call `pool.supply(10000000000000000000000)`.",
      "3. Send `100e18` MockUSDC directly to `FlashBorrower` so it can cover the 0.05% premium, then call `pool.flashLoanSimple(flashBorrower, 10000000000000000000000)` and check `pool.liquidityIndex()` and `pool.balanceOf(Account 0)`!",
    ],
    auditChallenge: {
      question:
        "What would happen in `flashLoanSimple` if the Pool checked `asset.balanceOf(address(this))` instead of tracking `amount + premium` return AND verifying `executeOperation` returned `true`?",
      options: [
        "Nothing—balance checking alone always guarantees protocol solvency.",
        "An attacker could combine flash liquidity with reentrant `supply()` calls to satisfy a naive balance check without repaying the flash loan liability!",
        "The transaction would fail with an EVM stack overflow.",
      ],
      correctIndex: 1,
      explanation:
        "Aave explicitly pulls `amount + premium` via `transferFrom(receiver, address(this), ...)` AND checks the callback return boolean rather than relying purely on spot pool balance.",
    },
    sandboxFork: {
      title: "Aave V3 Flash Loan Sandbox",
      activeFile: "AaveFlashPoolSlice.sol",
      files: {
        "MockUSDC.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockUSDC is ERC20 {
    constructor() ERC20("Mock USDC", "mUSDC") {
        _mint(msg.sender, 1_000_000 ether);
    }
}
`,
        "AaveFlashPoolSlice.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

interface IFlashLoanSimpleReceiver {
    function executeOperation(
        address asset,
        uint256 amount,
        uint256 premium,
        address initiator
    ) external returns (bool);
}

contract AaveFlashPoolSlice {
    uint256 public constant RAY = 1e27;
    uint256 public constant FLASHLOAN_PREMIUM_BPS = 5;

    IERC20 public immutable reserveToken;
    uint256 public liquidityIndex = RAY;
    mapping(address => uint256) public scaledBalances;

    event FlashLoan(address indexed receiver, uint256 amount, uint256 premium);

    constructor(address _token) {
        reserveToken = IERC20(_token);
    }

    function supply(uint256 amount) external {
        require(reserveToken.transferFrom(msg.sender, address(this), amount), "Transfer failed");
        uint256 scaled = (amount * RAY) / liquidityIndex;
        scaledBalances[msg.sender] += scaled;
    }

    function balanceOf(address user) public view returns (uint256) {
        return (scaledBalances[user] * liquidityIndex) / RAY;
    }

    function flashLoanSimple(address receiverAddress, uint256 amount) external {
        uint256 availableBefore = reserveToken.balanceOf(address(this));
        require(availableBefore >= amount, "Insufficient liquidity");

        uint256 premium = (amount * FLASHLOAN_PREMIUM_BPS) / 10_000;
        require(reserveToken.transfer(receiverAddress, amount), "Loan transfer failed");

        require(
            IFlashLoanSimpleReceiver(receiverAddress).executeOperation(
                address(reserveToken),
                amount,
                premium,
                msg.sender
            ),
            "Callback failed"
        );

        require(
            reserveToken.transferFrom(receiverAddress, address(this), amount + premium),
            "Repayment failed"
        );
        uint256 availableAfter = reserveToken.balanceOf(address(this));
        require(availableAfter >= availableBefore + premium, "Flash loan unpaid");

        if (availableBefore > 0) {
            liquidityIndex = (liquidityIndex * availableAfter) / availableBefore;
        }
        emit FlashLoan(receiverAddress, amount, premium);
    }
}

contract FlashBorrower is IFlashLoanSimpleReceiver {
    function executeOperation(
        address asset,
        uint256 amount,
        uint256 premium,
        address
    ) external override returns (bool) {
        IERC20(asset).approve(msg.sender, amount + premium);
        return true;
    }
}
`,
      },
    },
  },
  {
    id: "erc4626-vault",
    name: "ERC-4626 — Tokenized Yield Vault",
    protocol: "Ethereum Tokenized Vault Standard",
    difficulty: "Intermediate",
    fileName: "TokenizedYieldVault.sol",
    summary:
      "Learn how ERC-4626 standardizes yield vaults, uses directional rounding to stop share drain, and adds virtual offsets against inflation attacks.",
    keyTakeaways: [
      "deposit() and redeem() round DOWN; mint() and withdraw() round UP—always favoring the vault.",
      "Adding virtual shares (`10 ** _decimalsOffset()`) and virtual assets (`+1`) makes first-depositor inflation attacks economically unprofitable.",
    ],
    flowSteps: [
      { actor: "Depositor", action: "approve() + deposit(assets, receiver)", detail: "Vault calculates shares rounding Floor and mints vTokens" },
      { actor: "Yield Source", action: "Transfers extra underlying to Vault", detail: "totalAssets() increases while totalSupply() stays fixed -> share price rises" },
      { actor: "Depositor", action: "redeem(shares, receiver, owner)", detail: "Burns shares and sends appreciated assets back" },
    ],
    sourceCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";

contract UnderlyingAsset is ERC20 {
    constructor() ERC20("Staked ETH", "stETH") {
        _mint(msg.sender, 1_000_000 ether);
    }
}

contract TokenizedYieldVault is ERC4626 {
    constructor(IERC20 asset_)
        ERC20("Yield Vault Share", "yvETH")
        ERC4626(asset_)
    {}

    // Virtual offset of 10^3 = 1000 virtual shares defends against inflation attacks
    function _decimalsOffset() internal pure override returns (uint8) {
        return 3;
    }
}`,
    annotations: [
      {
        id: "v4626-offset",
        title: "Virtual Offset Defense (_decimalsOffset)",
        category: "security",
        startLine: 20,
        endLine: 23,
        plainEnglish:
          "Setting `_decimalsOffset() = 3` adds `10^3 = 1,000` virtual shares (and `+1` virtual asset) into OpenZeppelin's ERC-4626 conversion formula. This stops first-depositor inflation attacks where an attacker donates tokens to make honest depositors round down to `0` shares.",
        workedExample:
          "Attacker deposits `1 wei` and donates `1,000e18` assets. Without offset: next victim depositing `500e18` gets `0` shares. With `_decimalsOffset() = 3`: victim's deposit computes `500e18 * 1001 / (1000e18 + 1) ≈ 500` shares—attacker loses their `1,000e18` donation to the victim!",
        whatBreaksIfRemoved:
          "With `_decimalsOffset() = 0` on an unseeded vault, the very first depositor can steal 100% of the second depositor's funds via an asset donation!",
      },
      {
        id: "v4626-math",
        title: "Directional Rounding (Floor vs Ceil)",
        category: "math",
        startLine: 14,
        endLine: 18,
        plainEnglish:
          "Inherited from OpenZeppelin `ERC4626`, `deposit()` and `redeem()` round **down (`Floor`)** so users never receive an extra rounded-up wei of shares or assets, while `mint()` and `withdraw()` round **up (`Ceil`)** so users pay/burn slightly more.",
        workedExample:
          "Suppose `1 share = 1.50 assets`. Depositing `10 assets` (`10 / 1.5 = 6.666...`) floors to `6` shares minted. Withdrawing `10 assets` (`10 / 1.5 = 6.666...`) ceils to `7` shares burned.",
        whatBreaksIfRemoved:
          "Rounding in the user's favor lets a bot execute thousands of micro-deposits & withdrawals to slowly siphon rounding dust until the vault is insolvent.",
      },
    ],
    experiments: [
      "1. Deploy `UnderlyingAsset` (`stETH`), then deploy `TokenizedYieldVault(assetAddress)`.",
      "2. Call `asset.approve(vault, 100000000000000000000)` (`100 ether`), then `vault.deposit(100000000000000000000, Account 0)`.",
      "3. Simulate yield by calling `asset.transfer(vault, 50000000000000000000)` (`50 ether`), then call `vault.previewRedeem(vault.balanceOf(Account 0))` to watch your redeemable assets jump from `100` to ~`150 ether`!",
    ],
    auditChallenge: {
      question:
        "How does OpenZeppelin v5's `_decimalsOffset()` defend `ERC4626` against a First-Depositor Inflation Attack?",
      options: [
        "It adds virtual shares and virtual assets into share conversion math so donating tokens to inflate share price becomes prohibitively expensive compared to victim rounding loss.",
        "It blocks the first depositor from ever withdrawing.",
        "It replaces underlying ERC-20 `decimals()` with 0.",
      ],
      correctIndex: 0,
      explanation:
        "With `_decimalsOffset() = 3`, `1000` virtual shares dilute any donation attack so the attacker loses far more in their uncaptured share of the donation than they could steal via victim rounding.",
    },
    sandboxFork: {
      title: "ERC-4626 Yield Vault",
      activeFile: "TokenizedYieldVault.sol",
      files: {
        "TokenizedYieldVault.sol": `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";

contract UnderlyingAsset is ERC20 {
    constructor() ERC20("Staked ETH", "stETH") {
        _mint(msg.sender, 1_000_000 ether);
    }
}

contract TokenizedYieldVault is ERC4626 {
    constructor(IERC20 asset_)
        ERC20("Yield Vault Share", "yvETH")
        ERC4626(asset_)
    {}

    function _decimalsOffset() internal pure override returns (uint8) {
        return 3;
    }
}
`,
      },
    },
  },
];

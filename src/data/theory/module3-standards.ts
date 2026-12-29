import type { TheoryModule } from "./types";

export const MODULE_3_STANDARDS: TheoryModule = {
  id: "token-standards",
  number: 3,
  title: "Token & Protocol Standards",
  subtitle:
    "How ERC-20 ledgers, EIP-712/EIP-2612 gasless permits, and ERC-4626 tokenized yield vaults work in real DeFi.",
  difficulty: "Intermediate",
  lessons: [
    {
      id: "erc20-ledgers",
      title: "ERC-20 Ledgers, Allowances & Non-Standard Tokens",
      readTimeMin: 7,
      summary:
        "Discover why ERC-20 tokens never sit inside your wallet, why DeFi requires `approve + transferFrom`, and why USDT breaks naive integrations.",
      analogy: {
        title: "A Shared Spreadsheet Held by One Bank",
        story:
          "Many beginners picture USDC sitting inside their MetaMask wallet like coins in a leather pouch. In reality, **all USDC balances live inside a single giant `mapping(address => uint256)` spreadsheet inside the USDC smart contract**. When you swap USDC on Uniswap, Uniswap cannot reach into USDC's spreadsheet on your behalf unless you first tell USDC: *'I approve Uniswap to spend up to 500 of my USDC'* (`approve`). Only then can Uniswap call `transferFrom(you, pool, 500)`.",
      },
      glossary: [
        {
          term: "`approve(spender, amount)`",
          definition:
            "Authorizes `spender` (e.g., a DEX router or lending pool) to pull up to `amount` tokens from your balance via `transferFrom`.",
        },
        {
          term: "`decimals()` (18 vs 6)",
          definition:
            "Solidity has no floating-point numbers. `1 USDC` with 6 decimals is stored as `1_000_000`; `1 ETH/DAI` with 18 decimals is `1_000_000_000_000_000_000` (`1 ether`).",
        },
      ],
      sections: [
        {
          heading: "1. Why `transfer()` Alone Fails for Smart Contracts",
          paragraphs: [
            "Native ETH rides along inside `msg.value`, so a contract's `deposit()` function immediately receives ETH and sees `msg.sender`. ERC-20 tokens don't trigger a callback on the recipient contract when you call `token.transfer(vault, 100)`—the vault wouldn't even know *who* sent the tokens!",
            "That is why every DeFi protocol uses the two-step **Approve → Deposit (`transferFrom`)** flow so the vault pulls your tokens inside its own `deposit()` function while knowing `msg.sender`.",
          ],
        },
        {
          heading: "2. The Famous USDT / Missing-Bool Pitfall",
          paragraphs: [
            "The official EIP-20 spec says `transfer()` and `transferFrom()` return a `bool`. However, **Tether (USDT)** on Ethereum Mainnet was deployed before the spec finalized and returns **nothing (`void`)**!",
            "If your contract uses standard `IERC20(usdt).transfer(...)`, Solidity `0.8` tries to ABI-decode a `bool` from empty return data (`0 bytes`) and **reverts every USDT transaction**! Production contracts use OpenZeppelin's `SafeERC20` (`safeTransfer`), which checks `success && (data.length == 0 || abi.decode(data, (bool)))`.",
          ],
          codeComparison: {
            title: "Handling Standard & Non-Standard ERC-20s",
            badLabel: "Reverts on USDT!",
            badCode: `// Expects 32-byte bool return data -> reverts on USDT
require(token.transferFrom(msg.sender, address(this), amt), "Fail");`,
            goodLabel: "Safe for ALL ERC-20s (Uniswap / SafeERC20 style)",
            goodCode: `(bool ok, bytes memory data) = address(token).call(
    abi.encodeWithSelector(IERC20.transferFrom.selector, msg.sender, address(this), amt)
);
require(ok && (data.length == 0 || abi.decode(data, (bool))), "SafeTransferFrom failed");`,
            explanation:
              "Checking `data.length == 0 || abi.decode(data, (bool))` accepts both compliant tokens returning `true` and legacy tokens like USDT returning empty bytes (as long as the call didn't revert).",
          },
        },
      ],
      quickCheck: {
        question:
          "Why does a DEX ask you to sign an `approve()` transaction before calling `swap()` on an ERC-20 token?",
        options: [
          "To convert ERC-20 tokens into ETH first.",
          "Because `swap()` executes inside the DEX contract, which must call `token.transferFrom(user, pool, amt)`—requiring prior allowance on the token contract.",
          "To pay gas in USDC.",
          "Because `approve()` locks your tokens permanently.",
        ],
        correctIndex: 1,
        explanation:
          "Only the token owner (or an approved spender) can move balances inside the token contract's `mapping`. `approve()` grants the DEX router that spender allowance.",
      },
      deepDive: {
        subtitle:
          "Survive real-world weird ERC-20s: missing return booleans (USDT), fee-on-transfer deltas, non-zero approve reverts, and 6-vs-18 decimals.",
        sections: [
          {
            heading: "Production ERC-20 Edge Cases That Break Naive Code",
            paragraphs: [
              "Mainnet tokens deployed in 2017–2024 do **not** all behave like textbook OpenZeppelin ERC-20s. If your protocol holds arbitrary user tokens, test against these real-world quirks:",
            ],
            table: {
              headers: ["Quirk", "Real Example", "Defensive Pattern"],
              rows: [
                ["Missing `bool` return value", "USDT (`transfer`/`approve` return void)", "Use `SafeERC20` (treats empty `returndata` as success)"],
                ["Non-zero → non-zero `approve` reverts", "USDT", "`forceApprove()` (reset to `0`, then set target)"],
                ["Fee-on-transfer", "PAXG / taxed tokens", "Measure `balanceAfter - balanceBefore` instead of trusting `amount`"],
                ["Non-18 decimals", "USDC (`6`), WBTC (`8`)", "Never hardcode `1e18`; query/normalize `decimals()`"],
                ["Rebasing balances", "stETH (`Lido`)", "Wrap into non-rebasing share token (`wstETH`) for vaults/pools"],
              ],
            },
          },
        ],
        evmTrace: {
          title: "EVM `SafeERC20` Return Check Trace (USDT Compatibility)",
          steps: [
            { op: "CALL(token, transfer)", stackOrState: "ok = true", gas: "~35,000", note: "Calls token's `transfer(to, amt)` selector." },
            { op: "RETURNDATASIZE", stackOrState: "size = 0 (USDT) or 32 (USDC)", gas: "2", note: "Checks whether the token returned a bool word." },
            { op: "ISZERO / MLOAD", stackOrState: "size == 0 || abi.decode(ret, bool)", gas: "6", note: "Accepts void success OR explicit `true`; rejects `false`." },
          ],
        },
        productionIncident: {
          title: "Fee-on-Transfer Accounting Drain",
          protocol: "Early AMMs & Lending Vaults (Multiple Mainnet Incidents)",
          rootCause:
            "A vault called `token.transferFrom(user, address(this), amount)` and immediately credited `deposits[user] += amount`. For a 2% fee-on-transfer token, the vault only received `0.98 * amount` while letting the user withdraw `1.00 * amount`, steadily draining honest LPs.",
          fix:
            "Snapshot `uint256 before = token.balanceOf(address(this));` before `safeTransferFrom`, and credit strictly `after - before`.",
        },
        handsOnChallenge: {
          title: "Safe Balance-Delta Accounting for Taxed Tokens",
          goal: "Deploy `FeeTokenDeltaLab` and call `depositExactReceived(1000)` to see the fee token take 5% while the vault credits strictly `950` instead of `1000`.",
          fileName: "FeeTokenDeltaLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract FeeToken {
    mapping(address => uint256) public balanceOf;
    uint256 public constant FEE_BPS = 500; // 5%

    constructor() {
        balanceOf[msg.sender] = 1_000_000;
    }

    function transferFrom(address from, address to, uint256 amt) external returns (bool) {
        require(balanceOf[from] >= amt, "low balance");
        uint256 fee = (amt * FEE_BPS) / 10_000;
        balanceOf[from] -= amt;
        balanceOf[to] += (amt - fee);
        return true;
    }
}

contract FeeTokenDeltaLab {
    FeeToken public immutable token = new FeeToken();
    mapping(address => uint256) public credited;

    function testDeltaDeposit(uint256 amount) external returns (uint256 received) {
        uint256 beforeBal = token.balanceOf(address(this));
        token.transferFrom(address(this), address(this), amount);
        // Simulate real receipt check pattern
        uint256 afterBal = token.balanceOf(address(this));
        received = afterBal >= beforeBal ? afterBal - beforeBal : 0;
        credited[msg.sender] += received;
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "Weird ERC20 Tokens Checklist",
          url: "https://github.com/d-xo/weird-erc20",
          note: "Industry-standard audit checklist of non-standard token behaviors.",
        },
      ],
    },
    {
      id: "eip712-and-permit",
      title: "EIP-712 Typed Signatures & EIP-2612 Gasless Permit",
      readTimeMin: 6,
      summary:
        "See how structured off-chain signatures let users approve tokens with zero gas and combine `permit + swap` into a single transaction.",
      analogy: {
        title: "Signing a Paper Check vs. Making Two Bank Trips",
        story:
          "Normally, using a DEX requires two separate on-chain trips: first `approve()` (paying gas), then `swap()` (paying gas again). **EIP-2612 Permit** lets you sign a cryptographic **EIP-712 structured check** off-chain for free in MetaMask (`owner, spender, value, deadline`), hand that signature to the DEX UI, and let the DEX execute `token.permit(...)` + `swap(...)` in **one atomic transaction**.",
      },
      glossary: [
        {
          term: "EIP-712 Domain Separator",
          definition:
            "A hash binding a signature to a specific app name, version, `chainId`, and `verifyingContract` address so it cannot be replayed elsewhere.",
        },
        {
          term: "Signature Replay Attack",
          definition:
            "When an attacker takes your valid signature from Chain A (or yesterday) and re-submits it on Chain B (or twice on Chain A). Stopped by `chainId`, `verifyingContract`, and monotonic `nonces[owner]++`.",
        },
      ],
      sections: [
        {
          heading: "1. What Makes EIP-712 Readable and Replay-Proof",
          paragraphs: [
            "Early Ethereum signatures (`personal_sign`) showed users scary unreadable hex hashes (`0x8f9c...`). EIP-712 renders clean structured fields directly in MetaMask (`spender: 0xUniswap`, `value: 500 USDC`, `nonce: 0`, `deadline: 1790000000`) and prefixes the hash with `\\x19\\x01 || domainSeparator || structHash`.",
          ],
          bullets: [
            "`chainId`: Stops someone replaying your Arbitrum approval on Ethereum Mainnet.",
            "`verifyingContract`: Stops another contract from reusing the signature.",
            "`nonces[owner]++`: Ensures each signed permit works **at most once**.",
            "`deadline`: Lets users set an expiration timestamp so an unsubmitted signature cannot linger forever.",
          ],
        },
      ],
      quickCheck: {
        question:
          "If an EIP-712 `domainSeparator` forgot to include `chainId`, what attack becomes possible?",
        options: [
          "The compiler rejects the contract.",
          "Cross-chain replay: a signature created on a cheap L2 (or testnet) can be replayed on Ethereum Mainnet if the contract has the same address!",
          "Gas costs double.",
          "`ecrecover` always returns `address(0)`.",
        ],
        correctIndex: 1,
        explanation:
          "If two chains share the same contract address (common with `CREATE2` or same-nonce deploys), omitting `chainId` lets an attacker replay the signature across chains.",
      },
      deepDive: {
        subtitle:
          "Inspect `\\x19\\x01 || domainSeparator || structHash`, EIP-2 low-`s` malleability, `ecrecover` precompile (`0x01`), and permit front-running griefing.",
        sections: [
          {
            heading: "Signature Malleability & EIP-2 Canonical `s`",
            paragraphs: [
              "On the `secp256k1` elliptic curve, every valid signature `(r, s, v)` has a twin valid signature `(r, n - s, v ^ 1)` that recovers the **exact same signer address**. If a contract tracks used signatures by `keccak256(signature)` instead of a monotonic `nonce`, attackers can flip `s` and replay the action!",
              "OpenZeppelin `ECDSA.recover` rejects high-`s` values (`s > n/2`), rejects `address(0)` returns (remember `ecrecover` **returns `address(0)` on invalid input instead of reverting!**), and enforces 65-byte length.",
            ],
          },
          {
            heading: "Permit Front-Running Griefing (DoS)",
            paragraphs: [
              "Because `permit(owner, spender, value, deadline, v, r, s)` is publicly callable in the mempool, a griefer can copy your user's permit call, submit it **one transaction ahead**, increment `nonces[owner]`, and cause your router's combined `permit() + swap()` transaction to revert on `InvalidNonce`!",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Precompile Trace: `ecrecover(digest, v, r, s)`",
          steps: [
            { op: "KECCAK256", stackOrState: "0x1901 || domain || structHash", gas: "30 + 18", note: "Computes exact EIP-712 typed digest." },
            { op: "STATICCALL(0x01)", stackOrState: "128B input: (hash, v, r, s)", gas: "3,000 fixed", note: "Invokes native `ecrecover` precompile at address `0x01`." },
            { op: "CHECK_NONZERO", stackOrState: "signer != address(0) && signer == owner", gas: "6", note: "Critical check: invalid sig returns `0x0`, NOT a revert!" },
          ],
        },
        productionIncident: {
          title: "Router `permit()` Front-Run DoS Griefing",
          protocol: "DeFi Swap Routers & Deposit Bridges (Audit Finding)",
          rootCause:
            "Routers called `token.permit(...)` directly before `token.transferFrom(...)` assuming the permit hadn't been consumed yet. An attacker observing the mempool could submit the exact same permit first, burning the user's nonce and reverting the entire router bundle.",
          fix:
            "Wrap `permit()` in `try token.permit(...) {} catch {}` and rely on the subsequent `transferFrom` allowance check—so if a griefer front-ran the permit, the allowance is already set and the user's tx still succeeds!",
        },
        handsOnChallenge: {
          title: "Grief-Resistant `permit` + Allowance Verification Pattern",
          goal: "Compare `unsafePermitAndPull` vs `safePermitAndPull` when the permit has already been front-run (`nonce` consumed, allowance already set).",
          fileName: "SafePermitLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IPermitLike {
    function permit(address owner, address spender, uint256 value) external;
    function allowance(address owner, address spender) external view returns (uint256);
}

contract MockPermitToken is IPermitLike {
    mapping(address => mapping(address => uint256)) public allowance;
    mapping(address => uint256) public nonces;

    function frontRun(address owner, address spender, uint256 value) external {
        nonces[owner] += 1;
        allowance[owner][spender] = value;
    }

    function permit(address owner, address spender, uint256 value) external {
        require(nonces[owner] == 0, "permit already used");
        nonces[owner] += 1;
        allowance[owner][spender] = value;
    }
}

contract SafePermitLab {
    function safePermitCheck(IPermitLike token, address owner, uint256 needed) external returns (bool ok) {
        try token.permit(owner, address(this), needed) {} catch {}
        ok = token.allowance(owner, address(this)) >= needed;
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "EIP-712 Typed Structured Data",
          url: "https://eips.ethereum.org/EIPS/eip-712",
          note: "Exact domain separator & struct hashing rules.",
        },
        {
          label: "EIP-2612 Permit Extension",
          url: "https://eips.ethereum.org/EIPS/eip-2612",
          note: "Standard gasless ERC-20 approval interface.",
        },
      ],
    },
    {
      id: "erc4626-vaults",
      title: "ERC-4626 Tokenized Vaults, Rounding & Inflation Attacks",
      readTimeMin: 8,
      visualizer: "erc4626-math",
      summary:
        "Learn how standardized yield vaults convert assets ↔ shares, why directional rounding stops vault draining, and how virtual offsets defeat inflation attacks.",
      analogy: {
        title: "Mutual Fund Shares",
        story:
          "Suppose you and Bob pool USDC into an **ERC-4626 Yield Vault**. Initially, `1 share = 1 USDC`. You deposit `100 USDC` and receive `100 shares`. Over a month, the vault earns `50 USDC` in yield, so it now holds `150 USDC` while still having `100 shares` outstanding—each share is now worth `1.50 USDC`! When Bob deposits `150 USDC`, he receives only `100 shares` (`150 / 1.50`), so he doesn't dilute the yield you already earned.",
      },
      glossary: [
        {
          term: "Assets vs. Shares",
          definition:
            "**Assets** are the underlying token (e.g., USDC or stETH); **Shares** are the vault's ERC-20 receipt token representing fractional ownership of `totalAssets()`.",
        },
        {
          term: "Directional Rounding",
          definition:
            "Integer division in Solidity truncates remainders. Vaults MUST round against the user (`Floor` on `deposit`/`redeem`, `Ceil` on `mint`/`withdraw`) so rounding dust stays inside the vault.",
        },
      ],
      sections: [
        {
          heading: "1. Directional Rounding Rules",
          paragraphs: [
            "Every vault conversion involves integer division (`assets * totalSupply / totalAssets`). Even a 1-wei rounding error in the user's favor can be looped thousands of times to drain a vault. ERC-4626 enforces strict rounding:",
          ],
          table: {
            headers: ["Vault Function", "User Specifies", "Vault Computes", "Rounding Direction"],
            rows: [
              ["`deposit(assets)`", "Exact assets IN", "Shares minted OUT", "**Floor** (fewer shares out)"],
              ["`mint(shares)`", "Exact shares OUT", "Assets pulled IN", "**Ceil** (more assets in)"],
              ["`withdraw(assets)`", "Exact assets OUT", "Shares burned IN", "**Ceil** (more shares burned)"],
              ["`redeem(shares)`", "Exact shares IN", "Assets sent OUT", "**Floor** (fewer assets out)"],
            ],
          },
        },
        {
          heading: "2. The First-Depositor Inflation Attack & Virtual Offset Defense",
          paragraphs: [
            "On a brand-new empty vault without defenses, an attacker can exploit integer truncation:",
          ],
          workedExample: {
            title: "Inflation Attack Trace (Without Virtual Offset)",
            steps: [
              "1. Attacker is first depositor: deposits `1 wei` of asset → receives `1 share` (`totalSupply = 1`, `totalAssets = 1`).",
              "2. Attacker directly transfers (`donate`) `10,000e18 wei` of asset straight to the vault contract (`totalAssets = 10,000e18 + 1`, `totalSupply = 1`).",
              "3. Honest Victim deposits `5,000e18` assets. Formula: `shares = 5,000e18 * 1 / (10,000e18 + 1) = 0.499...` → **truncates to `0 shares`!**",
              "4. Victim receives `0` shares while Attacker owns 100% of the `1` share and redeems all `15,000e18`!",
            ],
            result:
              "**OpenZeppelin ERC-4626 Defense**: Adds virtual shares (`10 ** _decimalsOffset()`, e.g., `1000`) and `+1` virtual asset to the ratio denominator/numerator—making a 1000x larger donation unprofitably expensive!",
          },
        },
      ],
      quickCheck: {
        question:
          "When a user calls `withdraw(100 USDC, ...)` on an ERC-4626 vault, why should `previewWithdraw` round UP (`Math.Rounding.Ceil`) the number of shares burned?",
        options: [
          "To burn slightly MORE shares from the user if division isn't exact, ensuring the vault never pays out 100 USDC for fewer shares than it's worth.",
          "To give the user bonus shares.",
          "Because Solidity division automatically rounds up.",
          "Only to save gas.",
        ],
        correctIndex: 0,
        explanation:
          "Rounding UP the shares burned when pulling exact assets guarantees the vault is always at least 100% collateralized.",
      },
      sandboxSnippet: {
        title: "ERC-4626 Yield Vault Demo",
        fileName: "SimpleVault.sol",
        code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";

contract MockAsset is ERC20 {
    constructor() ERC20("Mock USDC", "mUSDC") {
        _mint(msg.sender, 1_000_000 ether);
    }
}

contract SimpleYieldVault is ERC4626 {
    constructor(IERC20 asset_)
        ERC20("Vault Share", "vUSDC")
        ERC4626(asset_)
    {}
}
`,
      },
      deepDive: {
        subtitle:
          "Verify exact ERC-4626 virtual share/asset offset math (`10^offset`) and why naive empty vaults lose 100% of a victim's first deposit.",
        sections: [
          {
            heading: "Virtual Offset Formula (OpenZeppelin v4.9 / v5)",
            paragraphs: [
              "Instead of calculating `assets * totalSupply / totalAssets`, OpenZeppelin adds virtual shares `10 ** _decimalsOffset()` and `1` virtual asset to the conversion ratio:",
              "`shares = assets * (totalSupply + 10^offset) / (totalAssets + 1)`",
              "With `offset = 3` (1,000 virtual shares), stealing 1 wei of a victim's deposit requires an attacker to **donate 1,000× more capital** than the victim deposits—making the attack economically unprofitable.",
            ],
          },
        ],
        evmTrace: {
          title: "EVM Math Trace: First-Depositor Donation Attack (Naive vs. Virtual Offset)",
          steps: [
            { op: "NAIVE_DONATE", stackOrState: "supply=1, assets=10001e18", gas: "—", note: "Attacker deposits 1 wei, donates 10,000e18." },
            { op: "DIV(5000e18 * 1, 10001e18)", stackOrState: "shares = 0", gas: "5", note: "Integer truncation wipes out victim's deposit!" },
            { op: "OFFSET_DIV", stackOrState: "supply=1+1000, assets=10001e18+1", gas: "5", note: "With `10^3` virtual shares, attacker captures <0.1% and loses donation." },
          ],
        },
        productionIncident: {
          title: "Unaudited First-Depositor Vault Share Inflation",
          protocol: "Multiple Yield Vault Forks (2022–2023)",
          rootCause:
            "Forks implemented custom share math without virtual shares, dead-share burns (`1000` minted to `address(0)`), or internal balance accounting, letting attackers front-run the first real user deposit and steal the entire deposit via rounding to 0 shares.",
          fix:
            "Inherit audited OpenZeppelin `ERC4626` with non-zero `_decimalsOffset()`, or seed dead shares atomically during deployment.",
        },
        handsOnChallenge: {
          title: "Compare Naive vs. Virtual-Offset `convertToShares`",
          goal: "Call `simulateAttack(5000, 10000)` to prove `naiveShares == 0` while `protectedShares > 0`.",
          fileName: "VaultOffsetLab.sol",
          code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract VaultOffsetLab {
    uint256 public constant VIRTUAL_SHARES = 1000; // 10^3 offset

    function simulateAttack(uint256 victimDeposit, uint256 attackerDonation)
        external
        pure
        returns (uint256 naiveShares, uint256 protectedShares)
    {
        uint256 supplyAfterAttacker = 1;
        uint256 assetsAfterDonation = 1 + attackerDonation;

        naiveShares = (victimDeposit * supplyAfterAttacker) / assetsAfterDonation;
        protectedShares =
            (victimDeposit * (supplyAfterAttacker + VIRTUAL_SHARES)) / (assetsAfterDonation + 1);
    }
}`,
        },
      },
      furtherReading: [
        {
          label: "EIP-4626 Tokenized Vault Standard",
          url: "https://eips.ethereum.org/EIPS/eip-4626",
          note: "Official rounding and preview function specification.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "m3-q1",
      question:
        "In an ERC-4626 vault, how should `previewDeposit(assets)` and `previewWithdraw(assets)` round?",
      options: [
        "Both round UP to help users.",
        "previewDeposit rounds DOWN (fewer shares minted); previewWithdraw rounds UP (more shares burned).",
        "Both round DOWN.",
        "Rounding direction does not affect vault solvency.",
      ],
      correctIndex: 1,
      explanation:
        "To prevent rounding arbitrage that drains the vault over many small txs, the vault always rounds against the user: fewer shares out on deposit, more shares burned on withdraw.",
    },
    {
      id: "m3-q2",
      question:
        "What critical fields in an EIP-712 `domainSeparator` prevent cross-chain signature replay?",
      options: [
        "gasPrice and block.timestamp",
        "chainId and verifyingContract",
        "tx.origin and block.number",
        "msg.value and tokenDecimals",
      ],
      correctIndex: 1,
      explanation:
        "Binding the signature to `chainId` and `verifyingContract` guarantees a signature valid on Base cannot be replayed on Ethereum Mainnet or on another contract.",
    },
    {
      id: "m3-q3",
      question:
        "Why does `ERC20._spendAllowance` skip updating storage when `currentAllowance == type(uint256).max`?",
      options: [
        "Because uint256.max overflows if subtracted.",
        "As a gas optimization treating max uint256 as infinite approval, saving an SSTORE per transferFrom.",
        "Because EIP-20 forbids finite allowances.",
        "To prevent reentrancy.",
      ],
      correctIndex: 1,
      explanation:
        "Treating `type(uint256).max` as infinite approval avoids rewriting the allowance slot on every `transferFrom`.",
    },
    {
      id: "m3-q4",
      question: "What problem does ERC-2612 (`permit`) solve compared to standard ERC-20?",
      options: [
        "It makes tokens non-transferable.",
        "It allows gasless off-chain signed approvals so approve + action happen in a single transaction.",
        "It enforces a maximum supply cap.",
        "It replaces ETH as gas.",
      ],
      correctIndex: 1,
      explanation:
        "`permit()` verifies an EIP-712 signature on-chain to set an allowance right before `transferFrom` in the same tx.",
    },
  ],
};

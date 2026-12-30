# Kovexi — Smart Contract Academy

**Live Platform: [https://kovexi.xyz](https://kovexi.xyz)**

![Kovexi Smart Contract Academy](./docs/assets/kovexi-preview.png)

An interactive Ethereum / EVM & Solidity (`^0.8.28`) learning platform built with **Next.js (App Router)**, **Firebase Hosting + Cloud Run + Cloud Firestore**, **optional SIWE Wallet Authentication**, and a **100% in-browser Solidity compiler + Cancun EVM sandbox**.

> **Zero setup & zero wallet required to learn.** Guest mode runs entirely in your browser's local storage. Wallet sign-in is strictly optional for cross-device cloud sync.

---

## Core Features

1. **Stream 1 — Theory & Foundations (`/learn/theory`)**:
   - **6 structured modules**: EVM Internals, Solidity Mastery, Token & Protocol Standards, Proxies & Upgradeability, Security & Auditing, and Ethereum Protocol Stack.
   - Interactive visualizers (**32-Byte Storage Slot Packing**, **ABI Calldata Encoder**, **ECDSA `ecrecover` Signing & Tampering Lab**, **EIP-1559 Gas Calculator**, and **ERC-4626 Vault Math**).
   - **Guided / Deep Dive** mode toggle revealing opcode traces, gas math, and EVM challenge labs, plus graded mastery quizzes.
2. **Stream 2 — Interactive Step-by-Step Builder & Deployment Playbook (`/learn/build`)**:
   - **6 progressive EVM-graded projects** (`Counter` → `EtherVault` → `CustomERC20` → `CrowdFund` → `MultiSigWallet` → `MiniAMM`) verified by multi-account Cancun EVM test suites.
   - Mobile **Micro-Code Mode** and touch **Solidity Symbol Bar** for practicing on phones (`390×844`+).
   - **Level 7: Testnet & Mainnet Production Playbook** — burner keystore hygiene, Sepolia faucets, live wallet deployment (`SimpleRegistry.sol`), Etherscan verification, and a 6-point Mainnet Readiness Checklist.
3. **Stream 3 — Real-World Protocol Deconstruction (`/learn/deconstruct`)**:
   - Synchronized **Code X-Ray** annotations, failure traces, and audit challenges for **WETH9**, **OpenZeppelin ERC20 & ReentrancyGuard**, **Uniswap V2 Pair**, **Safe Multisig**, **Aave V3 Flash Loan Pool**, and **ERC-4626 Tokenized Vault**.
   - One-click **Fork to Sandbox** with runnable simplified contracts.
4. **Built-In Interactive Sandbox (`/sandbox`)**:
   - Monaco Solidity editor with inline diagnostics & diff view.
   - Offline-cached `solc@0.8.28` WASM running in a Web Worker with pre-bundled `@openzeppelin/contracts`.
   - `@ethereumjs/vm` (Cancun hardfork) with 5 pre-funded 100 ETH accounts, `msg.value`, `block.timestamp` time-warp, ABI auto-UI, event/custom-error decoding, live Sepolia/Base Sepolia wallet deployment, and Foundry `.zip` export.
5. **Privacy-First Architecture & Onboarding**:
   - **4-Step Engineer Onboarding Briefing**: Covers burner-wallet OpSec, Sepolia setup, deployment verification, and keyboard power workflows (reopenable anytime via **Platform Briefing** in the footer or `⌘K`).
   - **Zero-Wallet Public Leaderboard**: Opt-in (OFF by default), keyed by opaque `pub_*` IDs and pseudonymous handles — zero `0x` wallet addresses returned by public APIs.
   - **Optional SIWE Cloud Sync** (`/api/auth/nonce`, `/api/auth/verify`): EIP-4361 signature minted into Firebase Custom Auth Tokens; low-cost Firestore schema (`users/{uid}`, `users/{uid}/submissions/{lessonId}`, server-only `leaderboard/{publicId}`).
   - **Data Portability & Erasure**: Export/import JSON workspaces & EAS-compatible payloads, one-click **Delete My Data** (`/profile`), explicit `/terms` & `/privacy` monographs, and opt-in GA4 Consent Mode v2 (advertising signals permanently denied).
6. **9 Standalone EVM & Solidity Developer Tools (`/tools`)**:
   - Search-friendly, zero-signup client-side utilities: **EVM Storage Slot Packer**, **ABI Calldata Encoder**, **ECDSA `ecrecover` Lab**, **EIP-1559 Gas Calculator**, **Reentrancy Simulator**, **ERC-1967 Proxy Collision Inspector**, **Calldata vs Memory Visualizer**, **Tx & L2 Lifecycle**, and **ERC-4626 Vault Share & Inflation Attack Calculator**.
   - Built-in privacy-safe **Share on X / Farcaster / Copy** buttons on tools and completed build levels (zero wallet addresses exposed).
7. **Gamification & Voluntary Support**:
   - XP, 7 developer rank tiers, UTC daily streaks, **18 unlockable badges**, `/leaderboard`, `/profile`, and a voluntary **ETH Donation Modal** (test on Sepolia first; zero paywalled content).

---

## Quick Start (Local Development)

```bash
cp .env.example .env.local
make install
make dev
```

Open `http://localhost:3000`.

### Available Make Targets

Run `make help` to view all commands:
- `make install` — Install dependencies and copy `soljson-v0.8.28.js` into `public/solc/`
- `make dev` — Start local Next.js dev server
- `make lint` / `make typecheck` / `make build` — Lint, typecheck, and production build
- `make test-unit` — Run Vitest unit, SIWE auth, compiler, EVM, Stream 2, and Stream 3 tests
- `make test-e2e` — Run Playwright browser E2E tests
- `make test-all` — Run full local pipeline (`lint`, `typecheck`, `test-unit`, `build`, `test-e2e`)
- `make emulators` — Start Firebase Auth & Firestore local emulators
- `make verify-deployed URL=https://...` — Verify a live deployment end-to-end

---

## Deployment, Security & License

- See [`USER_CHECKLIST.md`](./USER_CHECKLIST.md) for burner-wallet OpSec and manual Sepolia verification steps.
- See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for branch protection, CI quality gates, and tag-triggered releases.
- Released under the [MIT License](./LICENSE).

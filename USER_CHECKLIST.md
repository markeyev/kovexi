# User Action Checklist — Launch & Live Testing

Most infrastructure items have been provisioned automatically in the `kovexi` GCP/Firebase project. Review the completed baseline and run the manual MetaMask / Sepolia checks below.

---

## 1. Completed Infrastructure & SDLC Items

- [x] **Project ETH Donation Wallet Address configured**: `0x42b67E87B6D94bDe94De7222FC5Cf787eBF8B42c`
- [x] **GCP & Firebase Project provisioned**: `kovexi` (Billing linked, Cloud Firestore Native in `europe-west1`, Firebase Auth initialized, Artifact Registry `kovexi`, Cloud Run runtime SA `kovexi-runtime` with `iam.serviceAccountTokenCreator` for SIWE Custom Tokens).
- [x] **Firestore Security Rules, Indexes & Firebase Hosting configured**: `firestore.rules`, `firestore.indexes.json`, `firebase.json` (rewriting `**` to Cloud Run `kovexi` in `europe-west1`).
- [x] **Full SDLC Pipelines & Quality Gates configured**:
  - Merge Request / PR gates (`.github/workflows/ci.yml`): ESLint, TypeScript, Vitest unit/EVM tests, Next.js build, Playwright Chromium E2E, and Docker container build.
  - Tag-triggered Release & Platform State Sync (`.github/workflows/release.yml`): verifies tag is on `main`, deploys Firestore rules/indexes, builds & deploys Cloud Run + Firebase Hosting, syncs `_platform/release` in Firestore, verifies live URL with Playwright E2E, and publishes a GitHub Release.

---

## 2. Manual Browser & Wallet Verification (Your Turn)

- [ ] **Prepare a Dedicated Burner Wallet** (never use a hardware/mainnet vault wallet for testing):
  - Install MetaMask or Rabby in your browser.
  - Enable **Sepolia Testnet** (`Chain ID: 11155111`) and claim free test ETH from a Sepolia faucet (e.g. Google Cloud Web3 Faucet or Alchemy Sepolia Faucet).
- [ ] **Test Wallet Sign-In (SIWE) on the Live Site** (`https://kovexi.xyz`):
  - Click **Connect Wallet** → sign the gasless EIP-4361 message → confirm Firebase Auth syncs your profile & saved code across browser refresh or another device.
- [ ] **Test Live Testnet Deployment (Stream 2 Level 7)**:
  - Open `/learn/build/deployment-playbook`, compile `SimpleRegistry.sol`, switch target to **Injected Wallet — Sepolia Testnet**, deploy, and verify the transaction hash on Sepolia Etherscan (unlocks **Testnet Pioneer** badge).
- [ ] **Test ETH Donation Flow (Sepolia First!)**:
  - Click **Donate ETH**, switch network to **Sepolia**, confirm recipient shows `0x42b67E87B6D94bDe94De7222FC5Cf787eBF8B42c`, send `0.001 ETH`, verify confirmation receipt link, and confirm the **Protocol Patron** badge unlocks.
- [ ] **(Optional) Attach Custom Domain**:
  - In **Firebase Console → Hosting → Add custom domain**, connect your own domain if desired and add it to Firebase Auth **Authorized Domains**.

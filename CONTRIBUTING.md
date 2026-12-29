# Kovexi SDLC & Release Guide

## Branching & Pull Request Quality Gates
1. **Never commit directly to `main`** (protected branch). Create a feature branch:
   ```bash
   git checkout -b feat/your-feature
   ```
2. Run full local verification before opening a Pull Request:
   ```bash
   make test-all
   ```
3. Open a Pull Request targeting `main`. All 4 required CI quality gates must pass before merge:
   - `Static Quality` (`eslint`, `tsc --noEmit`, `npm audit`)
   - `Unit & EVM Tests` (`vitest run`: compiler, Cancun EVM, gamification, SIWE, Stream 2 & Stream 3 suites)
   - `Build & E2E` (`next build` + Playwright Chromium E2E)
   - `Container Build` (`docker build` production image check)

---

## Tag-Triggered Production Release & Platform State Sync
Releasing a new version from `main` is fully automated via `.github/workflows/release.yml`:

```bash
git checkout main
git pull origin main
git tag -a v0.2.0 -m "Release v0.2.0"
git push origin v0.2.0
```

When a SemVer tag (`vX.Y.Z`) is pushed, the release pipeline automatically:
1. Verifies the tagged commit is an ancestor of `origin/main`.
2. Re-runs all quality gates (`lint`, `typecheck`, `unit/EVM`, `build`, `e2e`).
3. Deploys `firestore.rules` & `firestore.indexes.json` to Firebase.
4. Builds & pushes the tagged container image to Artifact Registry and deploys Cloud Run (`kovexi` in `europe-west1`) + Firebase Hosting.
5. Syncs the platform state document (`_platform/release`) in Cloud Firestore with the new release tag, commit SHA, curriculum counts, and donation wallet.
6. Executes `scripts/verify-deployed.mjs` against the live Firebase Hosting URL (`--expected-version` + full Playwright Chromium E2E).
7. Publishes the GitHub Release.

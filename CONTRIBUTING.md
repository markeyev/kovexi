# Kovexi SDLC & Release Guide

## Branching & Pull Request Quality Gates
1. **Never commit directly to `main`** (protected branch; squash-only merges, linear history, `enforce_admins: true`). Create a feature branch:
   ```bash
   git checkout -b feat/your-feature
   ```
2. Run full local verification before opening a Pull Request:
   ```bash
   make test-all
   ```
3. Open a Pull Request targeting `main`. All **7 required CI & security checks** must pass before squash-merge:
   - `Static Quality & Dependency Audit` (`eslint`, `tsc --noEmit`, `npm audit --omit=dev`)
   - `Secret Scan (Gitleaks)`
   - `Unit, EVM & Claim Tests` (`vitest run`: compiler, Cancun EVM, gamification, SIWE, Stream 2 & Stream 3 suites)
   - `Firestore Rules Emulator Tests`
   - `Build & Playwright E2E` (`next build` + Playwright Chromium E2E)
   - `Container Build & Trivy CVE Scan`
   - `Analyze TypeScript & JavaScript` (CodeQL SAST)

---

## Opt-In PR Preview Environments (`deploy-preview` Label)
PRs do **not** deploy preview environments by default. To spin up an isolated, 0%-traffic Cloud Run preview revision for a same-repo PR:
1. Add the **`deploy-preview`** label to the PR.
2. `.github/workflows/pr-preview.yml` builds the PR's Docker image, deploys a tagged Cloud Run revision (`--no-traffic --tag pr-<num>`), smoke-checks `/api/health`, and posts the unique preview URL as a PR comment. Production traffic (`https://kovexi.xyz`) is untouched.
3. Subsequent pushes to the labeled PR automatically refresh the preview revision.
4. Removing the `deploy-preview` label or closing/merging the PR automatically removes the `pr-<num>` Cloud Run traffic tag.

---

## Owner-Only, Tag-Triggered Production Releases
Production (`https://kovexi.xyz`) deploys **only** when a SemVer tag (`vX.Y.Z`) is pushed from `main`:

- **GitHub Tag Protection Ruleset (`Protect Release Tags (Owner Only)`):** Restricts tag creation, update, deletion, and force-push exclusively to the Repository Admin role (owner).
- **Workflow Defense-in-Depth:** `.github/workflows/release.yml` also verifies `github.actor == github.repository_owner` and that the tagged commit is an ancestor of `origin/main` before running any deployment job.

```bash
git checkout main
git pull --ff-only origin main
git tag -a v0.10.0 -m "Release v0.10.0"
git push origin v0.10.0
```

When a valid tag is pushed, the release pipeline automatically:
1. Verifies owner identity and that the tagged commit is on `origin/main`.
2. Re-runs all quality gates (`lint`, `typecheck`, `npm audit`, `unit/EVM`, Firestore rules, `build`, `e2e`).
3. Builds, pushes, and Trivy-scans the immutable container image.
4. Deploys a 0%-traffic canary revision on Cloud Run, verifies HTTP/security headers & E2E against it, deploys Firestore rules/indexes, shifts 100% traffic, updates Firebase Hosting, syncs `_platform/release` in Firestore, verifies live `https://kovexi.xyz` (with automatic rollback on failure), and publishes the GitHub Release.

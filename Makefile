.DEFAULT_GOAL := help

SHELL := /bin/zsh
URL ?= http://127.0.0.1:3000

.PHONY: help install dev build start lint typecheck security-guard test test-unit test-e2e test-all emulators deploy-firestore sync-state verify-deployed clean

help: ## Show available targets and descriptions
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-18s\033[0m %s\n", $$1, $$2}'

install: ## Install npm dependencies and copy Solidity compiler WASM
	npm install
	node scripts/copy-solc.mjs

dev: ## Start local Next.js development server
	npm run dev

build: ## Build production Next.js bundle
	npm run build

start: ## Start production Next.js server
	npm run start

lint: ## Run ESLint checks
	npm run lint

typecheck: ## Run TypeScript compiler type checking
	npm run typecheck

security-guard: ## Run static attack-surface & supply-chain security checks
	npm run security:guard

test: test-unit ## Alias for unit & integration tests

test-unit: ## Run Vitest unit & Solidity/EVM integration tests
	npm run test:unit

test-e2e: ## Run Playwright end-to-end tests against local server
	npm run test:e2e

test-all: security-guard lint typecheck test-unit build test-e2e ## Run full local verification suite

emulators: ## Start Firebase Auth & Firestore local emulators
	npx -y firebase-tools@latest emulators:start --only auth,firestore

deploy-firestore: ## Deploy Firestore security rules & indexes
	npx -y firebase-tools@latest deploy --only firestore --non-interactive

sync-state: ## Sync platform release state to Firestore (usage: make sync-state VERSION=v0.1.0)
	node scripts/sync-platform-state.mjs --version $${VERSION:-dev}

verify-deployed: ## Verify a deployed instance (usage: make verify-deployed URL=https://...)
	node scripts/verify-deployed.mjs --url $(URL)

clean: ## Clean build artifacts, caches, and test reports
	rm -rf .next out coverage playwright-report test-results public/solc/soljson-*.js

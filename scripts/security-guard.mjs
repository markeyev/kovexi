#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ALLOWED_WALLET_SURFACE_FILES = new Set([
  "src/context/PlatformContext.tsx",
  "src/components/donate/DonateModal.tsx",
  "src/components/sandbox/SandboxWorkspace.tsx",
  "src/components/layout/MobileWalletModal.tsx",
  "src/components/theory/KeySignatureVisualizer.tsx",
  "src/lib/build/grader.ts",
]);

const WALLET_PATTERN =
  /\b(sendTransaction|eth_sendTransaction|signTypedData|eth_signTypedData|personal_sign|eth_sign|signMessage|setApprovalForAll|wallet_addEthereumChain)\b|window\.ethereum/;

const ALLOWED_LITERAL_ADDRESSES = new Set([
  "0x0000000000000000000000000000000000000000",
  "0x000000000000000000000000000000000000dead",
  // Standard public Hardhat/Anvil local sandbox test accounts (never hold real funds)
  "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266",
  "0x70997970c51812dc3a010c7d01b50e0d17dc79c8",
  "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc",
  "0x90f79bf6eb2c4f870365e785982e1f101e93b906",
  "0x15d34aaf54267db7d7c367839aaf71a00a2c6a65",
]);

const HARDCODED_ADDRESS_PATTERN = /\b0x[a-fA-F0-9]{40}\b/g;

const DANGEROUS_EXEC_PATTERN =
  /\b(eval\s*\(|new\s+Function\s*\(|document\.write\s*\()|\.(innerHTML|outerHTML)\b/;

export function walkFiles(dir, rootDir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, rootDir));
    } else if (entry.isFile() && /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name)) {
      out.push({
        full,
        rel: path.relative(rootDir, full).split(path.sep).join("/"),
      });
    }
  }
  return out;
}

export function validateWorkflows(workflows) {
  const errors = [];
  for (const { name, content } of workflows) {
    if (/\bpull_request_target\b/.test(content)) {
      errors.push(`[workflow:${name}] Forbidden trigger pull_request_target detected.`);
    }
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      const match = /^\s*-?\s*uses:\s*([^\s#]+)/.exec(line);
      if (match) {
        const ref = match[1];
        if (!ref.startsWith("./") && !/@[0-9a-f]{40}$/.test(ref)) {
          errors.push(
            `[workflow:${name}:${i + 1}] Action "${ref}" must be pinned to a 40-char commit SHA.`
          );
        }
      }
    }
    if (name === "pr-preview.yml") {
      if (!content.includes("head.repo.full_name == github.repository")) {
        errors.push(`[workflow:${name}] Missing same-repo guard (head.repo.full_name == github.repository).`);
      }
      if (!content.includes("deploy-preview")) {
        errors.push(`[workflow:${name}] Missing deploy-preview label gate.`);
      }
    }
    if (name === "release.yml") {
      if (!content.includes("github.actor") || !content.includes("github.repository_owner")) {
        errors.push(`[workflow:${name}] Missing owner-only release actor check.`);
      }
      if (!content.includes("origin/main")) {
        errors.push(`[workflow:${name}] Missing origin/main ancestor check.`);
      }
    }
  }
  return errors;
}

export function extractNextConfigCsp(nextConfigText) {
  const blockMatch = /const\s+CSP_DIRECTIVES\s*=\s*\[([\s\S]*?)\]\.join\(\s*["'];\s*["']\s*\)/.exec(
    nextConfigText
  );
  if (!blockMatch) return null;
  const parts = [];
  const strRegex = /"([^"]+)"/g;
  let m;
  while ((m = strRegex.exec(blockMatch[1])) !== null) {
    parts.push(m[1]);
  }
  return parts.length > 0 ? parts.join("; ") : null;
}

export function extractFirebaseCsp(firebaseJsonText) {
  const parsed = JSON.parse(firebaseJsonText);
  const headersList = parsed?.hosting?.headers ?? [];
  for (const rule of headersList) {
    if (rule.source === "**") {
      const h = (rule.headers ?? []).find(
        (item) => String(item.key).toLowerCase() === "content-security-policy"
      );
      if (h?.value) return String(h.value);
    }
  }
  return null;
}

export function validateCsp(nextCsp, firebaseCsp) {
  const errors = [];
  if (!nextCsp) {
    errors.push("[csp] Could not extract CSP_DIRECTIVES from next.config.ts.");
    return errors;
  }
  if (!firebaseCsp) {
    errors.push("[csp] Could not extract Content-Security-Policy from firebase.json.");
    return errors;
  }
  if (nextCsp !== firebaseCsp) {
    errors.push(
      "[csp] CSP drift detected between next.config.ts and firebase.json — keep them strictly identical."
    );
  }
  if (/http:\/\//i.test(nextCsp)) {
    errors.push("[csp] Insecure http:// origin detected in CSP.");
  }
  if (/(^|\s|;)\*(\s|;|$)/.test(nextCsp)) {
    errors.push("[csp] Bare wildcard * origin detected in CSP.");
  }
  const scriptSrcMatch = /script-src\s+([^;]+)/.exec(nextCsp);
  if (scriptSrcMatch && /\b(data:|blob:)\b/.test(scriptSrcMatch[1])) {
    errors.push("[csp] Forbidden data:/blob: source in script-src.");
  }
  for (const required of [
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ]) {
    if (!nextCsp.includes(required)) {
      errors.push(`[csp] Missing required directive: ${required}`);
    }
  }
  return errors;
}

export function validateSourceFiles(files) {
  const errors = [];
  for (const { rel, content } of files) {
    // 1. Wallet drainer / signing surface allowlist (skip educational prose/Solidity in src/data/)
    if (
      !rel.startsWith("src/data/") &&
      !ALLOWED_WALLET_SURFACE_FILES.has(rel) &&
      WALLET_PATTERN.test(content)
    ) {
      // Skip doc comments mentioning a pattern without executing it
      const stripped = content
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      if (WALLET_PATTERN.test(stripped)) {
        errors.push(
          `[wallet:${rel}] Wallet/signing API used outside audited allowlist.`
        );
      }
    }

    // 2. Hardcoded Ethereum addresses outside educational src/data/**
    if (!rel.startsWith("src/data/")) {
      const stripped = content
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      const matches = stripped.match(HARDCODED_ADDRESS_PATTERN) ?? [];
      for (const addr of matches) {
        if (!ALLOWED_LITERAL_ADDRESSES.has(addr.toLowerCase())) {
          errors.push(
            `[address:${rel}] Hardcoded Ethereum address "${addr}" outside src/data/. Use env config instead.`
          );
        }
      }
    }

    // 3. Dangerous dynamic execution / DOM HTML sinks
    const codeOnly = content
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    if (DANGEROUS_EXEC_PATTERN.test(codeOnly)) {
      errors.push(
        `[xss:${rel}] Forbidden dynamic execution or raw HTML sink (eval/new Function/innerHTML/outerHTML/document.write).`
      );
    }

    // 4. dangerouslySetInnerHTML restricted strictly to safeJsonLd(...) in App Router layouts
    if (codeOnly.includes("dangerouslySetInnerHTML")) {
      const isLayout = /^src\/app\/(.*\/)?layout\.tsx$/.test(rel);
      const usesSafeJsonLd = /dangerouslySetInnerHTML=\{\{\s*__html:\s*safeJsonLd\(/.test(
        codeOnly
      );
      if (!isLayout || !usesSafeJsonLd) {
        errors.push(
          `[xss:${rel}] dangerouslySetInnerHTML is only allowed with safeJsonLd(...) inside src/app/**/layout.tsx.`
        );
      }
    }
  }
  return errors;
}

export function validateFirestoreRules(rulesText) {
  const errors = [];
  const requiredDenyBlocks = [
    { name: "leaderboard/{publicId}", regex: /match\s+\/leaderboard\/\{publicId\}\s*\{([\s\S]*?)\}/ },
    { name: "_auth_nonces/{address}", regex: /match\s+\/_auth_nonces\/\{address\}\s*\{([\s\S]*?)\}/ },
    { name: "_platform/{docId}", regex: /match\s+\/_platform\/\{docId\}\s*\{([\s\S]*?)\}/ },
    { name: "{document=**}", regex: /match\s+\/\{document=\*\*\}\s*\{([\s\S]*?)\}/ },
  ];

  for (const block of requiredDenyBlocks) {
    const match = block.regex.exec(rulesText);
    if (!match) {
      errors.push(`[firestore] Missing required deny-all block: match /${block.name}`);
      continue;
    }
    const body = match[1];
    const hasReadDeny = /allow\s+(read,\s*write|read)\s*:\s*if\s+false\s*;/.test(body);
    const hasWriteDeny = /allow\s+(read,\s*write|write)\s*:\s*if\s+false\s*;/.test(body);
    if (!hasReadDeny || !hasWriteDeny) {
      errors.push(`[firestore] Block /${block.name} must deny both read and write (if false).`);
    }
  }

  if (/allow\s+(read|write|create|update|delete|read,\s*write)\s*:\s*if\s+true\s*;/.test(rulesText)) {
    errors.push("[firestore] Overly permissive `if true` rule detected in firestore.rules.");
  }
  return errors;
}

export function validatePackageScripts(pkgJson) {
  const errors = [];
  const scripts = pkgJson?.scripts ?? {};
  const allowedPostinstall = "node scripts/copy-solc.mjs";
  if (scripts.postinstall && scripts.postinstall !== allowedPostinstall) {
    errors.push(
      `[pkg] Unexpected postinstall script: "${scripts.postinstall}" (expected "${allowedPostinstall}").`
    );
  }
  for (const hook of ["preinstall", "prepare", "prepublish", "prepublishOnly"]) {
    if (scripts[hook] && /\b(curl|wget|bash|sh\s+-c)\b/i.test(scripts[hook])) {
      errors.push(`[pkg] Suspicious shell command in "${hook}" lifecycle script.`);
    }
  }
  return errors;
}

export function runSecurityGuard(rootDir = process.cwd()) {
  const errors = [];

  // 1. Workflows
  const wfDir = path.join(rootDir, ".github", "workflows");
  const workflows = fs
    .readdirSync(wfDir)
    .filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"))
    .map((name) => ({
      name,
      content: fs.readFileSync(path.join(wfDir, name), "utf8"),
    }));
  errors.push(...validateWorkflows(workflows));

  // 2. CSP parity & strength
  const nextCsp = extractNextConfigCsp(
    fs.readFileSync(path.join(rootDir, "next.config.ts"), "utf8")
  );
  const firebaseCsp = extractFirebaseCsp(
    fs.readFileSync(path.join(rootDir, "firebase.json"), "utf8")
  );
  errors.push(...validateCsp(nextCsp, firebaseCsp));

  // 3. Source files (wallet surface, hardcoded addresses, XSS sinks)
  const srcFiles = walkFiles(path.join(rootDir, "src"), rootDir).map((f) => ({
    rel: f.rel,
    content: fs.readFileSync(f.full, "utf8"),
  }));
  errors.push(...validateSourceFiles(srcFiles));

  // 4. Firestore rules
  errors.push(
    ...validateFirestoreRules(
      fs.readFileSync(path.join(rootDir, "firestore.rules"), "utf8")
    )
  );

  // 5. package.json lifecycle scripts
  errors.push(
    ...validatePackageScripts(
      JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"))
    )
  );

  return errors;
}

const isCli =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCli) {
  const errors = runSecurityGuard(process.cwd());
  if (errors.length > 0) {
    console.error(`\n[security-guard] FAILED with ${errors.length} violation(s):\n`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    console.error("");
    process.exit(1);
  }
  console.log(
    "[security-guard] PASS — workflows, CSP parity, wallet surfaces, XSS sinks, Firestore rules, and lifecycle scripts verified."
  );
}

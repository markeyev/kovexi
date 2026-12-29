#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const src = path.join(root, "node_modules", "solc", "soljson.js");
const destDir = path.join(root, "public", "solc");
const dest = path.join(destDir, "soljson-v0.8.28.js");

if (!fs.existsSync(src)) {
  console.warn(
    "[copy-solc] node_modules/solc/soljson.js not found yet; skipping until install completes."
  );
  process.exit(0);
}

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);
const sizeMb = (fs.statSync(dest).size / (1024 * 1024)).toFixed(2);
console.log(`[copy-solc] Copied soljson-v0.8.28.js (${sizeMb} MB) -> public/solc/`);

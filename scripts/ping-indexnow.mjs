#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const HEX_KEY_FILE_RE = /^([a-f0-9]{32})\.txt$/;

function parseArgs(argv) {
  const opts = {
    url: "https://kovexi.xyz",
    key: "",
    dryRun: false,
    strict: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--url" && argv[i + 1]) {
      opts.url = argv[++i].replace(/\/+$/, "");
    } else if (arg === "--key" && argv[i + 1]) {
      opts.key = argv[++i].trim();
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "--strict") {
      opts.strict = true;
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        [
          "Usage: node scripts/ping-indexnow.mjs [options]",
          "",
          "Options:",
          "  --url <origin>  Live site origin (default: https://kovexi.xyz)",
          "  --key <hex32>   Explicit IndexNow key (defaults to public/<32-hex>.txt)",
          "  --dry-run       Print payload summary without calling api.indexnow.org",
          "  --strict        Exit non-zero if IndexNow returns a non-2xx response",
        ].join("\n")
      );
      process.exit(0);
    }
  }
  return opts;
}

function findPublicIndexNowKey() {
  const publicDir = path.resolve(process.cwd(), "public");
  if (!fs.existsSync(publicDir)) return null;
  for (const entry of fs.readdirSync(publicDir)) {
    const match = HEX_KEY_FILE_RE.exec(entry);
    if (!match) continue;
    const expectedKey = match[1];
    const contents = fs.readFileSync(path.join(publicDir, entry), "utf8").trim();
    if (contents === expectedKey) {
      return expectedKey;
    }
  }
  return null;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const key = opts.key || findPublicIndexNowKey();
  if (!key || !/^[a-f0-9]{32}$/.test(key)) {
    const msg = "[indexnow] No valid 32-char lowercase hex key file found in public/.";
    if (opts.strict) {
      console.error(msg);
      process.exit(1);
    }
    console.warn(`${msg} Skipping notification.`);
    return;
  }

  let parsedOrigin;
  try {
    parsedOrigin = new URL(opts.url);
  } catch {
    const msg = `[indexnow] Invalid --url value: ${opts.url}`;
    if (opts.strict) {
      console.error(msg);
      process.exit(1);
    }
    console.warn(`${msg} Skipping notification.`);
    return;
  }

  const sitemapUrl = `${opts.url}/sitemap.xml`;
  let urlList = [];
  try {
    const smRes = await fetch(sitemapUrl, { signal: AbortSignal.timeout(15000) });
    if (!smRes.ok) {
      throw new Error(`HTTP ${smRes.status}`);
    }
    const xml = await smRes.text();
    urlList = Array.from(xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g), (m) => m[1]);
  } catch (err) {
    const msg = `[indexnow] Failed to fetch ${sitemapUrl}: ${String(err?.message || err)}`;
    if (opts.strict) {
      console.error(msg);
      process.exit(1);
    }
    console.warn(`${msg} Skipping notification.`);
    return;
  }

  if (urlList.length === 0) {
    console.warn(`[indexnow] No URLs found in ${sitemapUrl}. Skipping notification.`);
    return;
  }

  const payload = {
    host: parsedOrigin.host,
    key,
    keyLocation: `${opts.url}/${key}.txt`,
    urlList,
  };

  if (opts.dryRun) {
    console.log(
      `[indexnow] Dry run — host=${payload.host} keyLocation=${payload.keyLocation} urls=${payload.urlList.length}`
    );
    return;
  }

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });

    if (res.ok) {
      console.log(
        `[indexnow] Accepted HTTP ${res.status} — submitted ${urlList.length} URLs for ${payload.host}.`
      );
      return;
    }

    const body = (await res.text()).slice(0, 200);
    const msg = `[indexnow] Non-2xx response HTTP ${res.status}: ${body || "(empty body)"}`;
    if (opts.strict) {
      console.error(msg);
      process.exit(1);
    }
    console.warn(msg);
  } catch (err) {
    const msg = `[indexnow] Request error: ${String(err?.message || err)}`;
    if (opts.strict) {
      console.error(msg);
      process.exit(1);
    }
    console.warn(msg);
  }
}

main();

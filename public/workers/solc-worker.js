// Classic Web Worker running Solidity 0.8.28 WASM off the main thread.

let compileFn = null;
let loaded = false;

function ensureCompiler() {
  if (loaded && compileFn) return;
  importScripts("/solc/soljson-v0.8.28.js");
  if (typeof Module !== "undefined" && typeof Module.cwrap === "function") {
    compileFn = Module.cwrap("solidity_compile", "string", [
      "string",
      "number",
      "number",
    ]);
    loaded = true;
  } else {
    throw new Error("Failed to initialize soljson-v0.8.28 compiler module.");
  }
}

self.onmessage = function (event) {
  const { id, standardJson } = event.data || {};
  try {
    ensureCompiler();
    const output = compileFn(standardJson, 0, 0);
    self.postMessage({ id, ok: true, output });
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};

import { getAddress, isAddress } from "viem";

export interface SiweMessageParams {
  domain: string;
  address: string;
  statement: string;
  uri: string;
  chainId: number;
  nonce: string;
  issuedAt: string;
  expirationTime?: string;
}

export function buildSiweMessage(params: SiweMessageParams): string {
  const checksummed = getAddress(params.address);
  const lines = [
    `${params.domain} wants you to sign in with your Ethereum account:`,
    checksummed,
    "",
    params.statement,
    "",
    `URI: ${params.uri}`,
    `Version: 1`,
    `Chain ID: ${params.chainId}`,
    `Nonce: ${params.nonce}`,
    `Issued At: ${params.issuedAt}`,
  ];
  if (params.expirationTime) {
    lines.push(`Expiration Time: ${params.expirationTime}`);
  }
  return lines.join("\n");
}

export function parseSiweField(message: string, field: string): string | null {
  const regex = new RegExp(`^${field}:\\s*(.+)$`, "m");
  const match = regex.exec(message);
  return match ? match[1].trim() : null;
}

export function extractSiweDomain(message: string): string | null {
  const lines = message.split("\n");
  if (lines.length < 1) return null;
  const match = /^([^\s]+)\s+wants you to sign in with your Ethereum account:$/.exec(
    lines[0].trim()
  );
  return match ? match[1].trim() : null;
}

export function extractSiweAddress(message: string): string | null {
  const lines = message.split("\n");
  if (lines.length < 2) return null;
  const candidate = lines[1].trim();
  return isAddress(candidate) ? getAddress(candidate) : null;
}

export function validateSiweMessageFields(params: {
  message: string;
  expectedAddress: string;
  expectedHost: string;
  expectedNonce: string;
  nowMs?: number;
}): { ok: true; chainId: number } | { ok: false; status: number; error: string } {
  const { message, expectedAddress, expectedHost, expectedNonce } = params;
  const nowMs = params.nowMs ?? Date.now();

  const msgAddress = extractSiweAddress(message);
  if (!msgAddress || msgAddress.toLowerCase() !== expectedAddress.toLowerCase()) {
    return { ok: false, status: 400, error: "SIWE message address mismatch." };
  }

  const domain = extractSiweDomain(message);
  if (!domain || domain.toLowerCase() !== expectedHost.toLowerCase()) {
    return {
      ok: false,
      status: 400,
      error: `SIWE domain mismatch (expected ${expectedHost}).`,
    };
  }

  const uriRaw = parseSiweField(message, "URI");
  if (!uriRaw) {
    return { ok: false, status: 400, error: "Missing URI in SIWE message." };
  }
  try {
    const parsedUri = new URL(uriRaw);
    if (parsedUri.host.toLowerCase() !== expectedHost.toLowerCase()) {
      return {
        ok: false,
        status: 400,
        error: `SIWE URI host mismatch (expected ${expectedHost}).`,
      };
    }
  } catch {
    return { ok: false, status: 400, error: "Invalid URI in SIWE message." };
  }

  const version = parseSiweField(message, "Version");
  if (version !== "1") {
    return { ok: false, status: 400, error: "Unsupported SIWE Version (expected 1)." };
  }

  const chainIdRaw = parseSiweField(message, "Chain ID");
  const chainId = chainIdRaw ? Number(chainIdRaw) : NaN;
  if (!Number.isInteger(chainId) || chainId <= 0) {
    return { ok: false, status: 400, error: "Invalid SIWE Chain ID." };
  }

  const nonce = parseSiweField(message, "Nonce");
  if (!nonce || nonce !== expectedNonce) {
    return { ok: false, status: 401, error: "SIWE nonce mismatch." };
  }

  const expRaw = parseSiweField(message, "Expiration Time");
  if (expRaw) {
    const expMs = Date.parse(expRaw);
    if (Number.isNaN(expMs) || expMs <= nowMs) {
      return { ok: false, status: 401, error: "SIWE message has expired." };
    }
  }

  return { ok: true, chainId };
}

export function shortenAddress(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

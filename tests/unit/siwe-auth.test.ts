import { describe, expect, it } from "vitest";
import { privateKeyToAccount } from "viem/accounts";
import { buildSiweMessage } from "@/lib/auth/siwe";
import { POST as issueNonce } from "@/app/api/auth/nonce/route";
import { POST as verifySiwe } from "@/app/api/auth/verify/route";

describe("Wallet SIWE Auth API Flow", () => {
  const testAccount = privateKeyToAccount(
    "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
  );

  it("issues a nonce, verifies valid ECDSA signature, and rejects replay", async () => {
    const nonceReq = new Request("http://localhost:3000/api/auth/nonce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: testAccount.address }),
    });
    const nonceRes = await issueNonce(nonceReq);
    expect(nonceRes.status).toBe(200);
    const { nonce, issuedAt, expiresAt } = (await nonceRes.json()) as {
      nonce: string;
      issuedAt: string;
      expiresAt: string;
    };
    expect(nonce).toHaveLength(32);

    const message = buildSiweMessage({
      domain: "localhost:3000",
      address: testAccount.address,
      statement: "Sign in to Kovexi",
      uri: "http://localhost:3000",
      chainId: 1,
      nonce,
      issuedAt,
      expirationTime: expiresAt,
    });

    const signature = await testAccount.signMessage({ message });

    const verifyReq = new Request("http://localhost:3000/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        address: testAccount.address,
        message,
        signature,
      }),
    });
    const verifyRes = await verifySiwe(verifyReq);
    expect(verifyRes.status).toBe(200);
    const payload = (await verifyRes.json()) as {
      uid: string;
      walletAddress: string;
      mode: string;
    };
    expect(payload.uid).toBe(`wallet:${testAccount.address.toLowerCase()}`);
    expect(payload.walletAddress).toBe(testAccount.address);

    // Replay with same nonce must fail with 401
    const replayReq = new Request("http://localhost:3000/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        address: testAccount.address,
        message,
        signature,
      }),
    });
    const replayRes = await verifySiwe(replayReq);
    expect(replayRes.status).toBe(401);
  });

  it("rejects tampered signature", async () => {
    const nonceReq = new Request("http://localhost:3000/api/auth/nonce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: testAccount.address }),
    });
    const nonceRes = await issueNonce(nonceReq);
    const { nonce, issuedAt } = (await nonceRes.json()) as {
      nonce: string;
      issuedAt: string;
    };

    const message = buildSiweMessage({
      domain: "localhost:3000",
      address: testAccount.address,
      statement: "Sign in to Kovexi",
      uri: "http://localhost:3000",
      chainId: 1,
      nonce,
      issuedAt,
    });

    const otherAccount = privateKeyToAccount(
      "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d"
    );
    const badSig = await otherAccount.signMessage({ message });

    const verifyReq = new Request("http://localhost:3000/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        address: testAccount.address,
        message,
        signature: badSig,
      }),
    });
    const verifyRes = await verifySiwe(verifyReq);
    expect(verifyRes.status).toBe(401);
  });

  it("rejects mismatched domain, URI host, version, chainId, and expired SIWE messages", async () => {
    const issueForTest = async () => {
      const nonceRes = await issueNonce(
        new Request("http://localhost:3000/api/auth/nonce", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address: testAccount.address }),
        })
      );
      return (await nonceRes.json()) as {
        nonce: string;
        issuedAt: string;
        expiresAt: string;
      };
    };

    const signAndVerify = async (message: string) => {
      const signature = await testAccount.signMessage({ message });
      return verifySiwe(
        new Request("http://localhost:3000/api/auth/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            address: testAccount.address,
            message,
            signature,
          }),
        })
      );
    };

    // 1. Domain mismatch
    const n1 = await issueForTest();
    const badDomainMsg = buildSiweMessage({
      domain: "evil.example.com",
      address: testAccount.address,
      statement: "Sign in",
      uri: "http://localhost:3000",
      chainId: 1,
      nonce: n1.nonce,
      issuedAt: n1.issuedAt,
      expirationTime: n1.expiresAt,
    });
    expect((await signAndVerify(badDomainMsg)).status).toBe(400);

    // 2. URI host mismatch
    const n2 = await issueForTest();
    const badUriMsg = buildSiweMessage({
      domain: "localhost:3000",
      address: testAccount.address,
      statement: "Sign in",
      uri: "https://phish.example.com/login",
      chainId: 1,
      nonce: n2.nonce,
      issuedAt: n2.issuedAt,
      expirationTime: n2.expiresAt,
    });
    expect((await signAndVerify(badUriMsg)).status).toBe(400);

    // 3. Invalid Chain ID
    const n3 = await issueForTest();
    const badChainMsg = buildSiweMessage({
      domain: "localhost:3000",
      address: testAccount.address,
      statement: "Sign in",
      uri: "http://localhost:3000",
      chainId: 0,
      nonce: n3.nonce,
      issuedAt: n3.issuedAt,
      expirationTime: n3.expiresAt,
    });
    expect((await signAndVerify(badChainMsg)).status).toBe(400);

    // 4. Unsupported Version
    const n4 = await issueForTest();
    const badVersionMsg = buildSiweMessage({
      domain: "localhost:3000",
      address: testAccount.address,
      statement: "Sign in",
      uri: "http://localhost:3000",
      chainId: 1,
      nonce: n4.nonce,
      issuedAt: n4.issuedAt,
      expirationTime: n4.expiresAt,
    }).replace("Version: 1", "Version: 2");
    expect((await signAndVerify(badVersionMsg)).status).toBe(400);

    // 5. Expired Expiration Time
    const n5 = await issueForTest();
    const expiredMsg = buildSiweMessage({
      domain: "localhost:3000",
      address: testAccount.address,
      statement: "Sign in",
      uri: "http://localhost:3000",
      chainId: 1,
      nonce: n5.nonce,
      issuedAt: n5.issuedAt,
      expirationTime: new Date(Date.now() - 10_000).toISOString(),
    });
    expect((await signAndVerify(expiredMsg)).status).toBe(401);
  });
});

import { expect, test } from "@playwright/test";

test.describe("Kovexi Platform End-to-End", () => {
  test("API health, security headers, nonce issuance, and solc WASM asset serve cleanly", async ({
    request,
  }) => {
    const homeRes = await request.get("/");
    expect(homeRes.status()).toBe(200);
    const headers = homeRes.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["content-security-policy"]).toContain(
      "https://www.googletagmanager.com"
    );
    expect(headers["referrer-policy"]).toBeTruthy();

    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    const health = (await healthRes.json()) as {
      status: string;
      solcVersion: string;
    };
    expect(health.status).toBe("ok");
    expect(health.solcVersion).toBe("0.8.28");

    const nonceRes = await request.post("/api/auth/nonce", {
      data: { address: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266" },
    });
    expect(nonceRes.status()).toBe(200);
    const nonceJson = (await nonceRes.json()) as { nonce: string };
    expect(nonceJson.nonce.length).toBeGreaterThanOrEqual(16);

    const solcAsset = await request.head("/solc/soljson-v0.8.28.js");
    expect(solcAsset.status()).toBe(200);

    // Canonical SEO & AI discovery artifacts
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapBody = await sitemapRes.text();
    expect(sitemapBody).toContain("<loc>https://kovexi.xyz</loc>");
    expect(sitemapBody).toContain("https://kovexi.xyz/learn/theory/evm-internals");
    expect(sitemapBody).not.toContain("markeev.pl");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsBody = await robotsRes.text();
    expect(robotsBody).toContain("https://kovexi.xyz/sitemap.xml");
    expect(robotsBody).toContain("/*?_rsc=");

    const llmsRes = await request.get("/llms.txt");
    expect(llmsRes.status()).toBe(200);

    const ogRes = await request.get("/opengraph-image");
    expect(ogRes.status()).toBe(200);
    expect(ogRes.headers()["content-type"]).toContain("image/png");

    // True HTTP 404 on nonexistent dynamic slugs (no soft-404s)
    for (const missingPath of [
      "/learn/build/nonexistent-level",
      "/learn/theory/nonexistent-module",
      "/learn/deconstruct/nonexistent-protocol",
      "/tools/nonexistent-tool",
    ]) {
      const missingRes = await request.get(missingPath);
      expect(missingRes.status(), `${missingPath} should return 404`).toBe(404);
    }
  });

  test("Onboarding briefing auto-opens for new joiners, walks through all 4 steps, persists completion in cache, and reopens manually", async ({
    page,
  }) => {
    await page.goto("/");
    const modal = page.getByTestId("onboarding-modal");
    await expect(modal).toBeVisible();
    await expect(modal).toContainText("Three-Stream Runtime & Architecture");

    // Step 2: Burner Wallet OpSec & SIWE
    await page.getByTestId("onboarding-next-btn").click();
    await expect(modal).toContainText("Burner Wallet OpSec");
    await expect(modal).toContainText("Sepolia (11155111)");

    // Step 3: Deploy & Verify
    await page.getByTestId("onboarding-next-btn").click();
    await expect(modal).toContainText("Testnet Pioneer");
    await expect(modal).toContainText("deployment-playbook");

    // Step 4: Power Workflow & Portability
    await page.getByTestId("onboarding-next-btn").click();
    await expect(modal).toContainText("Global Command Palette");
    await expect(modal).toContainText("Delete My Data");

    // Check mobile 390x844 has zero horizontal overflow with modal open
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
    expect(mobileOverflow).toBeLessThanOrEqual(1);

    // Finish onboarding & verify local cache persistence across reload
    await page.getByTestId("onboarding-finish-btn").click();
    await expect(modal).toHaveCount(0);
    await expect
      .poll(() =>
        page.evaluate(() =>
          window.localStorage.getItem("kovexi:onboarding:v1")
        )
      )
      .toBe("done");

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.reload();
    await expect(modal).toHaveCount(0);

    // Reopen manually from Footer & close with Escape
    await page.getByTestId("open-onboarding-btn").click();
    await expect(modal).toBeVisible();
    await expect(modal).toContainText("Three-Stream Runtime & Architecture");
    await page.keyboard.press("Escape");
    await expect(modal).toHaveCount(0);
  });

  test("Dashboard & Donate ETH modal render properly", async ({ page, request }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("kovexi:onboarding:v1", "done");
    });
    const healthRes = await request.get("/api/health");
    const health = (await healthRes.json()) as {
      donationWalletConfigured?: boolean;
      donationWalletAddress?: string | null;
    };

    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: /Smart contract engineering, from first principles to mainnet/i,
      })
    ).toBeVisible();
    await expect(page.getByText("§ 01 · Theory")).toBeVisible();
    await expect(page.getByText("§ 02 · Interactive Builder")).toBeVisible();
    await expect(page.getByText("§ 03 · Protocol X-Ray")).toBeVisible();

    await page.getByTestId("open-donate-btn").click();
    const modal = page.getByTestId("donate-modal");
    await expect(modal).toBeVisible();
    await expect(modal.getByText("0.01 ETH", { exact: true })).toBeVisible();
    if (health.donationWalletConfigured && health.donationWalletAddress) {
      await expect(modal.getByText(health.donationWalletAddress)).toBeVisible();
    }
    await modal.getByLabel("Close donation modal").click();
    await expect(modal).toBeHidden();

    // Open Cmd+K global search palette & navigate to ERC-4626 lesson
    await page.getByTestId("open-search-btn").click();
    const palette = page.getByTestId("command-palette");
    await expect(palette).toBeVisible();
    await palette.getByLabel("Global curriculum search").fill("erc4626");
    await palette.getByRole("button", { name: /ERC-4626 Tokenized Vaults/i }).first().click();
    await expect(page.getByTestId("erc4626-math-visualizer")).toBeVisible();
  });

  test("Sandbox compiles via Web Worker, deploys to Local EVM, and executes ABI calls", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("kovexi:onboarding:v1", "done");
    });
    await page.goto("/sandbox");
    await expect(page.getByTestId("sandbox-compile-btn")).toBeVisible();

    await page.getByTestId("sandbox-compile-btn").click();
    await expect(page.getByTestId("compile-status-badge")).toContainText(
      "Compiled",
      { timeout: 30_000 }
    );

    // Fill constructor initialCount = 0 and deploy
    await page.getByPlaceholder("100").first().fill("0");
    await page.getByTestId("sandbox-deploy-btn").click();
    await expect(page.getByTestId("deployed-instances")).toBeVisible();

    // Call increment() and verify event log
    await page.getByTestId("fn-btn-increment").click();
    await expect(page.getByTestId("sandbox-latest-log")).toContainText(
      "Counter.increment()"
    );
    await expect(page.getByTestId("sandbox-latest-log")).toContainText(
      "CountUpdated"
    );
  });

  test("Stream 1 Theory: Storage Visualizer & 100% Quiz earn XP", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("kovexi:onboarding:v1", "done");
    });
    await page.goto("/learn/theory/evm-internals");

    // Verify Guided Mode hides Deep Dive panel and shows unlock card
    await expect(page.getByTestId("deep-dive-upsell")).toBeVisible();
    await expect(page.getByTestId("deep-dive-panel")).toHaveCount(0);

    // Switch to Deep Dive and verify real engineering content + EVM challenge lab button appear
    await page.getByTestId("depth-mode-deep").click();
    await expect(page.getByTestId("deep-dive-panel")).toBeVisible();
    await expect(page.getByTestId("open-deep-lab-btn")).toBeVisible();

    // Open Storage Packing lesson & toggle Packed Struct
    await page.getByRole("button", { name: /32-Byte Storage Slots/i }).click();
    await expect(page.getByTestId("slot-count")).toHaveText("4");
    await page.getByTestId("toggle-packed-btn").click();
    await expect(page.getByTestId("slot-count")).toHaveText("3");

    // Open ABI Encoding lesson, verify AbiEncoderVisualizer & inline QuickCheck
    await page.getByRole("button", { name: /ABI Encoding/i }).click();
    await expect(page.getByTestId("abi-encoder-visualizer")).toBeVisible();
    await expect(page.getByTestId("abi-selector-hex")).toHaveText("0xa9059cbb");
    await page.getByTestId("quick-check-card").getByRole("button", { name: /100 bytes/i }).click();
    await expect(page.getByTestId("quick-check-feedback")).toBeVisible();

    // Take Mastery Quiz (all correct answers are index 1 or 2 as defined in modules.ts)
    await page.getByTestId("theory-quiz-tab").click();
    await page.getByRole("button", { name: /address owner; uint64 createdAt/i }).click();
    await page.getByRole("button", { name: /It is burned by the protocol/i }).click();
    await page.getByRole("button", { name: /Calldata avoids copying data/i }).click();
    await page.getByRole("button", { name: /First 4 bytes of keccak256/i }).click();

    await page.getByTestId("submit-quiz-btn").click();
    await expect(page.getByTestId("quiz-result-banner")).toContainText("100%");
    await expect(page.getByTestId("nav-xp")).not.toHaveText("0 XP");

    // Verify Module 6 (Ethereum Protocol Stack) interactive Key & ECDSA Signature Lab
    await page.goto("/learn/theory/ethereum-protocol-stack");
    await expect(page.getByTestId("key-signature-visualizer")).toBeVisible();
    await page.getByTestId("sign-message-btn").click();
    await expect(page.getByTestId("ecrecover-result")).toContainText("Authentic Signature");
    await page.getByTestId("tamper-message-btn").click();
    await expect(page.getByTestId("ecrecover-result")).toContainText("Tampered Message");
  });

  test("Stream 2 Builder: persists code across reload, passes EVM grader, and updates Resume card", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("kovexi:onboarding:v1", "done");
    });
    await page.goto("/learn/build/counter");

    // Open solution diff & load reference solution
    await page.getByRole("button", { name: /View Solution Diff/i }).click();
    await page.getByTestId("apply-solution-btn").click();

    // Wait briefly for debounced/immediate persistence, then reload entire page
    await page.waitForTimeout(300);
    await page.reload();

    // Run automated EVM tests directly on restored saved code
    await page.getByTestId("run-grader-btn").click();
    await expect(page.getByTestId("level-passed-banner")).toBeVisible({
      timeout: 30_000,
    });

    // Verify Dashboard "Continue Where You Left Off" card points back to Counter
    await page.goto("/");
    await expect(page.getByTestId("resume-card")).toContainText("Counter");
  });

  test("Stream 3 Deconstruct: X-Ray annotations, completion, and Fork to Sandbox", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("kovexi:onboarding:v1", "done");
    });
    await page.goto("/learn/deconstruct/uniswap-v2");
    await page.getByTestId("xray-card-uni-minliq").click();
    await expect(page.getByText(/Worked Example:/i)).toBeVisible();
    await expect(page.getByText(/What Breaks Without It:/i)).toBeVisible();
    await expect(page.getByTestId("deconstruct-audit-challenge")).toBeVisible();
    await page.getByTestId("complete-deconstruct-btn").click();
    await expect(page.getByTestId("complete-deconstruct-btn")).toContainText(
      "Completed"
    );

    await page.getByTestId("fork-to-sandbox-btn").click();
    await page.waitForURL("**/sandbox");
    await expect(page.getByText("Loaded: Uniswap V2 Pair Sandbox")).toBeVisible();
    await page.getByTestId("sandbox-compile-btn").click();
    await expect(page.getByTestId("compile-status-badge")).toContainText(
      "Compiled",
      { timeout: 30_000 }
    );
  });

  test("Leaderboard is privacy-first (zero wallet exposure), Profile privacy controls & legal pages render", async ({
    page,
    request,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("kovexi:onboarding:v1", "done");
    });
    const lbRes = await request.get("/api/leaderboard");
    expect(lbRes.status()).toBe(200);
    const lbText = await lbRes.text();
    expect(lbText).not.toMatch(/0x[0-9a-fA-F]{6,}/i);
    expect(lbText).not.toContain("walletShort");

    await page.goto("/leaderboard");
    await expect(
      page.getByRole("heading", { name: /Global Leaderboard/i })
    ).toBeVisible();
    await expect(page.getByTestId("leaderboard-privacy-banner")).toBeVisible();
    await expect(page.getByTestId("lb-window-all")).toBeVisible();
    await expect(page.getByTestId("lb-window-weekly")).toBeVisible();
    const lbPageText = await page.locator("main").innerText();
    expect(lbPageText).not.toMatch(/0x[0-9a-fA-F]{4,}/i);

    await page.goto("/profile");
    await expect(
      page.getByRole("heading", { name: /Trophy Room/i })
    ).toBeVisible();
    await expect(page.getByTestId("export-eas-btn")).toBeVisible();
    await expect(page.getByTestId("community-patron-section")).toBeVisible();
    await expect(page.getByTestId("profile-privacy-card")).toBeVisible();
    await expect(page.getByTestId("leaderboard-opt-in-toggle")).toBeVisible();
    await expect(page.getByTestId("delete-account-btn")).toBeVisible();

    // Legal pages accessible from Footer
    await page.locator("footer").getByRole("link", { name: "Terms" }).click();
    await page.waitForURL("**/terms");
    await expect(
      page.getByRole("heading", { name: /Terms & Conditions/i })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Educational Purpose/i })
    ).toBeVisible();

    await page.locator("footer").getByRole("link", { name: "Privacy" }).click();
    await page.waitForURL("**/privacy");
    await expect(
      page.getByRole("heading", { name: /Privacy Policy/i })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Zero-Wallet Leaderboard/i })
    ).toBeVisible();

    // GA4 Consent Mode v2 controls (when measurement ID is configured)
    const consentControl = page.getByTestId("analytics-consent-control");
    await expect(consentControl).toBeVisible();
    await page.getByTestId("privacy-analytics-allow").click();
    await expect
      .poll(() =>
        page.evaluate(() =>
          window.localStorage.getItem("kovexi:analytics-consent")
        )
      )
      .toBe("granted");
    await expect(page.getByTestId("analytics-consent-banner")).toHaveCount(0);
    await expect(page.getByTestId("analytics-consent-status")).toHaveText(
      "Allowed"
    );
    await page.getByTestId("privacy-analytics-decline").click();
    await expect
      .poll(() =>
        page.evaluate(() =>
          window.localStorage.getItem("kovexi:analytics-consent")
        )
      )
      .toBe("denied");
    await expect(page.getByTestId("analytics-consent-status")).toHaveText(
      "Declined"
    );
  });

  test("Navbar has zero overlap, zero wrapping, and zero clipping across 2xl to mobile viewports", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("kovexi:onboarding:v1", "done");
      window.localStorage.setItem(
        "kovexi:auth-session",
        JSON.stringify({
          uid: "wallet:0x42b67e87b6d94bde94de7222fc5cf787ebf8b42c",
          walletAddress: "0x42b67E87B6D94bDe94De7222FC5Cf787eBF8B42c",
          mode: "local-verified",
          signedInAt: Date.now(),
        })
      );
    });

    for (const vp of [
      { width: 1920, height: 1080 },
      { width: 1536, height: 864 },
      { width: 1440, height: 900 },
      { width: 1280, height: 720 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto("/");
      await expect(page.getByText("0x42b6...B42c")).toBeVisible();

      const audit = await page.evaluate(() => {
        const doc = document.documentElement;
        const header = document.querySelector("header")!;
        const headerRect = header.getBoundingClientRect();
        const controls = Array.from(header.querySelectorAll("a, button"))
          .map((el) => {
            const r = el.getBoundingClientRect();
            const inScrollBar = Boolean(el.closest(".overflow-x-auto"));
            return {
              text:
                (el.textContent || "").trim() ||
                el.getAttribute("aria-label") ||
                el.getAttribute("data-testid") ||
                "control",
              left: r.left,
              right: r.right,
              top: r.top,
              bottom: r.bottom,
              width: Math.round(r.width),
              height: Math.round(r.height),
              inScrollBar,
              clippedRight:
                !inScrollBar && r.width > 0 && r.right > headerRect.right + 1,
            };
          })
          .filter((c) => c.width > 0 && c.height > 0);

        const wrapped = controls.filter(
          (c) => c.height > 40 || c.clippedRight
        );

        const collisions: Array<{ a: string; b: string; overlapX: number }> =
          [];
        for (let i = 0; i < controls.length; i += 1) {
          for (let j = i + 1; j < controls.length; j += 1) {
            const a = controls[i];
            const b = controls[j];
            const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (overlapX > 0.5 && overlapY > 0.5) {
              collisions.push({
                a: a.text,
                b: b.text,
                overlapX: Math.round(overlapX),
              });
            }
          }
        }

        const navLinks = header.querySelector('[data-testid="nav-links"]');
        const navActions = header.querySelector('[data-testid="nav-actions"]');
        let desktopGap: number | null = null;
        if (navLinks && navActions) {
          const linksRect = navLinks.getBoundingClientRect();
          const actionsRect = navActions.getBoundingClientRect();
          if (linksRect.width > 0 && actionsRect.width > 0) {
            desktopGap = Math.round(actionsRect.left - linksRect.right);
          }
        }

        return {
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
          wrapped,
          collisions,
          desktopGap,
        };
      });

      expect(audit.scrollWidth).toBeLessThanOrEqual(audit.clientWidth + 1);
      expect(audit.wrapped, `Wrapped/clipped at ${vp.width}px`).toEqual([]);
      expect(audit.collisions, `Collisions at ${vp.width}px`).toEqual([]);
      if (vp.width >= 1280) {
        expect(
          audit.desktopGap,
          `Desktop nav gap too tight at ${vp.width}px`
        ).toBeGreaterThanOrEqual(16);
      }
    }
  });

  test("Mobile experience (390x844): PWA manifest, bottom nav, wallet deep-link modal, Micro-Code EVM pass, and Touch Editor symbol bar", async ({
    page,
    request,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("kovexi:onboarding:v1", "done");
    });
    // 1. PWA Manifest serves cleanly
    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.ok()).toBe(true);
    const manifest = (await manifestRes.json()) as {
      name: string;
      display: string;
    };
    expect(manifest.name).toContain("Kovexi");
    expect(manifest.display).toBe("standalone");

    // 2. Home at 390x844: bottom nav visible, zero horizontal overflow, wallet deep-link modal opens
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByTestId("mobile-bottom-nav")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);

    await page.getByTestId("connect-wallet-btn").click();
    await expect(page.getByTestId("mobile-wallet-modal")).toBeVisible();
    await expect(page.getByTestId("deeplink-metamask")).toBeVisible();
    await expect(page.getByTestId("deeplink-coinbase")).toBeVisible();
    await expect(page.getByTestId("deeplink-trust")).toBeVisible();
    await page.getByRole("button", { name: /Close wallet modal/i }).click();
    await expect(page.getByTestId("mobile-wallet-modal")).toHaveCount(0);

    // 3. Stream 2 Counter Micro-Code Mode assembles real Solidity and passes real EVM grader
    await page.goto("/learn/build/counter");
    await expect(page.getByTestId("builder-mobile-tabs")).toBeVisible();
    await page.getByTestId("builder-tab-micro").click();
    await expect(page.getByTestId("mobile-micro-coder")).toBeVisible();

    await page.getByTestId("micro-option-counter-ctor-b").click();
    await page.getByTestId("micro-option-counter-inc-a").click();
    await page.getByTestId("micro-option-counter-dec-c").click();
    await page.getByTestId("micro-option-counter-add-b").click();

    await page.getByTestId("micro-run-grader-btn").click();
    await expect(page.getByTestId("level-passed-banner")).toBeVisible({
      timeout: 30_000,
    });

    // 4. Touch Editor + Solidity Symbol Accessory Bar
    await page.getByTestId("builder-tab-ide").click();
    await expect(page.getByTestId("solidity-symbol-bar")).toBeVisible();
    const ta = page.getByTestId("touch-solidity-textarea");
    await expect(ta).toBeVisible();
    const beforeLen = (await ta.inputValue()).length;
    await page
      .getByTestId("solidity-symbol-bar")
      .getByRole("button", { name: "uint256" })
      .click();
    const afterLen = (await ta.inputValue()).length;
    expect(afterLen).toBe(beforeLen + "uint256".length);
  });

  test("Top navbar stays opaque, pinned, and pixel-identical while scrolling /learn/theory/evm-internals", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("kovexi:onboarding:v1", "done");
      window.localStorage.setItem("kovexi:analytics-consent", "denied");
    });

    for (const vp of [
      { width: 1280, height: 720 },
      { width: 1024, height: 768 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto("/learn/theory/evm-internals");

      await page.getByTestId("depth-mode-deep").click();
      await expect(page.getByTestId("deep-dive-panel")).toBeVisible();

      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r))
        );
      });

      const styleCheck = await page.evaluate(() => {
        const header = document.querySelector("header")!;
        const cs = getComputedStyle(header);
        const subNav = header.querySelector(".overflow-x-auto");
        const subNavRect = subNav ? subNav.getBoundingClientRect() : null;
        const subNavBg =
          subNav && subNavRect && subNavRect.height > 0
            ? getComputedStyle(subNav).backgroundColor
            : null;
        return {
          bg: cs.backgroundColor,
          backdropFilter: cs.backdropFilter,
          webkitBackdropFilter: cs.getPropertyValue("-webkit-backdrop-filter"),
          subNavBg,
        };
      });

      expect(styleCheck.bg, `Header bg at ${vp.width}x${vp.height}`).toBe(
        "rgb(250, 249, 245)"
      );
      expect(
        styleCheck.backdropFilter,
        `Header backdropFilter at ${vp.width}x${vp.height}`
      ).toBe("none");
      expect(
        styleCheck.webkitBackdropFilter === "none" ||
          styleCheck.webkitBackdropFilter === "",
        `Header -webkit-backdrop-filter at ${vp.width}x${vp.height}: ${styleCheck.webkitBackdropFilter}`
      ).toBe(true);
      if (styleCheck.subNavBg !== null) {
        expect(
          styleCheck.subNavBg,
          `Tablet sub-nav bg at ${vp.width}x${vp.height}`
        ).toBe("rgb(242, 240, 232)");
      }

      const { maxScroll, targets } = await page.evaluate(() => {
        const max = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const raw: number[] = [
          Math.round(max * 0.2),
          Math.round(max * 0.4),
          Math.round(max * 0.6),
          Math.round(max * 0.8),
          max,
        ];

        const darkEls = new Set<Element>();
        for (const id of ["deep-dive-trace", "deep-dive-lab"]) {
          const el = document.getElementById(id);
          if (el) darkEls.add(el);
        }
        for (const div of Array.from(document.querySelectorAll("div"))) {
          if (getComputedStyle(div).backgroundColor === "rgb(20, 20, 22)") {
            darkEls.add(div);
          }
        }
        for (const el of darkEls) {
          const top = Math.round(
            el.getBoundingClientRect().top + window.scrollY
          );
          raw.push(top);
        }

        const uniqueClamped = Array.from(
          new Set(
            raw
              .map((y) => Math.max(0, Math.min(max, y)))
              .filter((y) => y > 0)
          )
        ).sort((a, b) => a - b);

        return { maxScroll: max, targets: uniqueClamped };
      });

      expect(maxScroll).toBeGreaterThan(1000);
      expect(targets.length).toBeGreaterThan(0);

      await page.evaluate(async () => {
        window.scrollTo({ top: 0, behavior: "instant" });
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r))
        );
      });

      const baselineRect = await page.evaluate(() => {
        const r = document.querySelector("header")!.getBoundingClientRect();
        return { top: r.top, width: r.width, height: r.height };
      });
      expect(Math.round(baselineRect.top)).toBe(0);
      expect(baselineRect.height).toBeGreaterThan(0);

      const clip = {
        x: 0,
        y: 0,
        width: Math.floor(baselineRect.width),
        height: Math.floor(baselineRect.height),
      };
      const baselinePng = await page.screenshot({ clip });

      for (const y of targets) {
        const rect = await page.evaluate(async (scrollY) => {
          window.scrollTo({ top: scrollY, behavior: "instant" });
          await new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r))
          );
          const r = document.querySelector("header")!.getBoundingClientRect();
          return { top: r.top, height: r.height };
        }, y);

        expect(
          Math.abs(rect.top),
          `Header shifted vertically at scrollY=${y} (${vp.width}x${vp.height})`
        ).toBeLessThanOrEqual(1);
        expect(
          Math.abs(rect.height - baselineRect.height),
          `Header height changed at scrollY=${y} (${vp.width}x${vp.height})`
        ).toBeLessThanOrEqual(1);

        const currentPng = await page.screenshot({ clip });
        expect(
          currentPng.equals(baselinePng),
          `Navbar pixels changed at scrollY=${y} (${vp.width}x${vp.height})`
        ).toBe(true);
      }
    }

    // Also verify mobile bottom nav is opaque without backdrop-filter
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/learn/theory/evm-internals");
    const mobileNavStyle = await page.evaluate(() => {
      const nav = document.querySelector('[data-testid="mobile-bottom-nav"]')!;
      const cs = getComputedStyle(nav);
      return {
        bg: cs.backgroundColor,
        backdropFilter: cs.backdropFilter,
        webkitBackdropFilter: cs.getPropertyValue("-webkit-backdrop-filter"),
      };
    });
    expect(mobileNavStyle.bg).toBe("rgb(250, 249, 245)");
    expect(mobileNavStyle.backdropFilter).toBe("none");
    expect(
      mobileNavStyle.webkitBackdropFilter === "none" ||
        mobileNavStyle.webkitBackdropFilter === ""
    ).toBe(true);
  });

  test("Standalone SEO /tools hub and Storage Slot Packer render cleanly", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.addInitScript(() => {
      window.localStorage.setItem("kovexi:onboarding:v1", "done");
      window.localStorage.setItem("kovexi:analytics-consent", "denied");
    });

    await page.goto("/tools");
    await expect(
      page.getByRole("heading", { name: /Free EVM & Solidity Developer Tools/i })
    ).toBeVisible();
    await expect(page.locator('[data-testid^="tool-card-"]')).toHaveCount(13);

    await page.getByTestId("tool-card-evm-storage-packer").click();
    await expect(page).toHaveURL(/\/tools\/evm-storage-packer$/);
    await expect(page.getByTestId("tool-widget-evm-storage-packer")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /EVM Storage Slot Packing Calculator/i })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Share on X/i })).toBeVisible();

    // Shareable URL state: Storage Slot Packer ?packed=1
    await page.goto("/tools/evm-storage-packer?packed=1");
    await expect(page.getByTestId("slot-count")).toHaveText("3");
    await expect(page.getByTestId("share-tool-copy-btn")).toContainText(
      "Copy stateful link"
    );

    // New tool + shareable URL state: Keccak & 4-Byte Selector
    await page.goto(
      "/tools/keccak256-selector-lookup?mode=signature&input=approve(address,uint256)"
    );
    await expect(page.getByTestId("keccak-selector-output")).toHaveText(
      "0x095ea7b3"
    );
    await expect(page.getByTestId("share-tool-copy-btn")).toContainText(
      "Copy stateful link"
    );
    expect(errors).toEqual([]);
  });
});

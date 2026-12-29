# Kovexi (`kovexi.xyz`) — SEO & Domain Launch Checklist

> **Last updated:** 2026-12-28 (`v0.8.2` deployed with tightened SEO/OG descriptions & OG CTA pill)  
> **Live production right now:** `v0.8.2` on `https://kovexi.xyz` (`CERT_ACTIVE`, `www` 301 → apex, `kovexi.web.app` sends `X-Robots-Tag: noindex, nofollow`)

---

## 1. Domain & Cloud DNS (`kovexi-xyz` in GCP project `kovexi`)

- [x] **Delete old `kovexi.markeev.pl` domain & DNS records** *(removed from Firebase Hosting and `markeev-pl` Cloud DNS)*.
- [x] **Create Cloud DNS zone `kovexi-xyz` and pre-load all Firebase Hosting / TLS records**:
  - `kovexi.xyz.` `A` `199.36.158.100`
  - `kovexi.xyz.` `TXT` `"hosting-site=kovexi"`, `"google-site-verification=_Q8ZAFtRGWrDeFJOIjh7TkLuZMzdro0Jl29XcRZHBT4"`
  - `_acme-challenge.kovexi.xyz.` `TXT` `"E8c8ojy06So0fSJDwlcuLYCF7BPHjAG5i33NW3HX_Uk"`
  - `www.kovexi.xyz.` `CNAME` `kovexi.web.app.` (301 redirect → `kovexi.xyz`)
  - `_acme-challenge.www.kovexi.xyz.` `TXT` `"C5KtqBgZ7sJot4dKKtf4pYPi69zdFJ70eWkV7-7JBOU"`
  - `d1dfa599602e940abbfdaf96ea5f0836.kovexi.xyz.` `CNAME` `verify.bing.com.`
- [x] **Point `kovexi.xyz` registrar nameservers to Cloud DNS** (`ns-cloud-e1..4.googledomains.com`).
- [x] **Deploy `v0.8.0`** with `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/opengraph-image`, `/twitter-image`, canonical tags, `www` 301 redirect, and non-canonical `noindex` headers.
- [x] **Verify Firebase Hosting TLS active on `https://kovexi.xyz` & flip `FIREBASE_HOSTING_URL`** to `https://kovexi.xyz`.

---

## 2. Google Search Console & Bing Webmaster Tools

- [x] **Add Google Search Console TXT record** in Cloud DNS (`google-site-verification=_Q8ZAFtRGWrDeFJOIjh7TkLuZMzdro0Jl29XcRZHBT4`).
- [x] **Add Bing Webmaster Tools CNAME record** in Cloud DNS (`d1dfa599602e940abbfdaf96ea5f0836.kovexi.xyz.` → `verify.bing.com.`).
- [x] **Click Verify** in [Google Search Console](https://search.google.com/search-console) *(Domain property: `kovexi.xyz`)*.
- [x] **Click Verify** in [Bing Webmaster Tools](https://www.bing.com/webmasters) *(or import directly from Google Search Console)*.
- [x] **Submit sitemap**: `https://kovexi.xyz/sitemap.xml` *(live `200 OK` valid XML; GSC may show "Couldn't fetch" temporarily until Google's sitemap queue completes its first fetch)*.
- [x] **Request indexing** manually in Google Search Console URL Inspection *(no public API exists for general web-page indexing requests)*:
  - `https://kovexi.xyz/`
  - `https://kovexi.xyz/sandbox`
  - `https://kovexi.xyz/learn/theory/evm-internals`
  - `https://kovexi.xyz/learn/deconstruct/uniswap-v2`

---

## 3. Social Preview Card Verification

- [x] **Preview `https://kovexi.xyz` on [opengraph.xyz](https://www.opengraph.xyz/)**: Custom `1200×630` PNG (`84 KB`) and card metadata load cleanly with **0 errors**. *(Trimmed `description` to 151 chars, `og:description` to 117 chars, and added subtle `Start Building Free →` CTA pill for `v0.8.2`.)*
- [ ] Test one preview link in Discord, Telegram, or X before posting publicly.

---

## 4. Analytics (Google Analytics 4 — Consent Mode v2)

- [x] **Create GA4 stream**: `Kovexi.xyz` (`https://kovexi.xyz`), Stream ID `16642452710`, Measurement ID `G-Z7GWH676S8`.
- [x] **Implement privacy-first Consent Mode v2** in `src/components/layout/GoogleAnalytics.tsx`, update CSP in `next.config.ts` & `firebase.json`, update `/privacy`, wire `NEXT_PUBLIC_GA_MEASUREMENT_ID` into `.env.local`, Docker, GitHub Actions, and GitHub repo variable.
- [x] **Deploy `v0.8.1`** *(GA4 Consent Mode v2 live on `https://kovexi.xyz`)*.

---

## 5. High-ROI Free Launch Distribution

- [ ] **`r/ethdev` & `r/solidity`**: Share a concrete technical walkthrough (e.g., interactive Uniswap V2 X-Ray or *"Why we removed wallet addresses from our leaderboard to stop AI phishing agents"*).
- [ ] **Show HN** (`news.ycombinator.com`): *"Show HN: Kovexi – Zero-setup Solidity 0.8.28 compiler & Cancun EVM learning lab"*.
- [ ] **X & Farcaster (`/ethereum`, `/dev`)**: Post a 20-second screen recording of live compilation, EVM grading, and Mobile Micro-Code Mode.
- [ ] **GitHub Awesome Lists**: Open PRs adding `https://kovexi.xyz` to `awesome-solidity` and `awesome-ethereum` learning sections.

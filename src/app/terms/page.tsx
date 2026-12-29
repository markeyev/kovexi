import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { AlertTriangle, FileText, ShieldAlert } from "lucide-react";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms & Conditions",
  description:
    "Educational-only disclaimer, non-custodial wallet risks, voluntary donation terms, and acceptable use policy for Kovexi.",
  path: "/terms",
});

const SECTIONS = [
  { id: "educational-use", title: "1. Educational Purpose & No Audited Code" },
  { id: "no-advice", title: "2. Not Financial, Legal, or Tax Advice" },
  { id: "wallet-risks", title: "3. Non-Custodial Wallets & Blockchain Risk" },
  { id: "donations", title: "4. Voluntary, Non-Refundable ETH Donations" },
  { id: "acceptable-use", title: "5. Acceptable Use & Ethical Research" },
  { id: "intellectual-property", title: "6. Intellectual Property & Open References" },
  { id: "liability", title: "7. Warranties Disclaimer & Liability Cap" },
  { id: "changes", title: "8. Availability, Modifications & Severability" },
  { id: "contact", title: "9. Contact & Vulnerability Reporting" },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12 space-y-8">
      <header className="border-b border-[#DCD8CC] pb-6 space-y-3">
        <div className="inline-flex max-w-full items-center gap-2 rounded-sm border border-[#DCD8CC] bg-[#F2F0E8] px-2.5 py-1 font-mono text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-wide sm:tracking-wider text-[#48484F] whitespace-nowrap">
          <FileText className="h-3.5 w-3.5 shrink-0 text-[#3F56BA]" />
          Legal Monograph · v1.0 · Effective 2026-12-28
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1A1A1D]">
          Terms &amp; Conditions
        </h1>
        <p className="text-sm text-[#48484F] leading-relaxed max-w-2xl">
          Kovexi is maintained as an independent, open-source educational
          project for learning Ethereum and smart contract engineering. By
          accessing or using Kovexi, you agree to these terms.
        </p>
      </header>

      <div className="rounded-lg border border-[#A86D10]/35 bg-[#FDF5E6] p-4 flex items-start gap-3 text-xs text-[#5E3B06] leading-relaxed">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#A86D10]" />
        <div>
          <strong>Plain-English Summary:</strong> All code, examples, and
          security labs here are for <strong>education only</strong> — never
          deploy them to mainnet with real funds without independent security
          audits. Kovexi is non-custodial, free to use, offers zero financial
          advice, and carries no warranty.
        </div>
      </div>

      {/* Table of Contents */}
      <nav
        aria-label="Terms table of contents"
        className="rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 space-y-2"
      >
        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#76767E]">
          Contents
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="text-[#3F56BA] hover:text-[#1A1A1D] hover:underline"
              >
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <article className="space-y-8 text-sm text-[#48484F] leading-relaxed">
        <section id="educational-use" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            1. Educational Purpose &amp; No Audited Code Warranty
          </h2>
          <p>
            Every Solidity contract, starter file, reference solution, compiler
            example, protocol X-Ray decomposition, and vulnerability lab (including
            reentrancy, flash-loan, proxy storage collision, and access-control
            exercises) is provided strictly for educational demonstration.
          </p>
          <p>
            Code provided on Kovexi has <strong>not</strong> been audited for
            production use. You must not deploy lesson code, templates, or forked
            contracts to Ethereum mainnet or any network holding real value
            without thorough independent security review, formal testing, and
            appropriate legal evaluation.
          </p>
        </section>

        <section id="no-advice" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            2. Not Financial, Investment, Legal, or Tax Advice
          </h2>
          <p>
            Nothing on Kovexi constitutes financial, investment, trading,
            accounting, tax, or legal advice. References to live protocols (such
            as Uniswap, Aave, Safe, or OpenZeppelin) are purely technical case
            studies and do not constitute an endorsement, recommendation, or
            solicitation to buy, sell, or interact with any digital asset.
          </p>
        </section>

        <section id="wallet-risks" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            3. Non-Custodial Wallets &amp; Blockchain Risk
          </h2>
          <p>
            Kovexi is strictly non-custodial. We never request, receive,
            store, or have access to your seed phrase, private keys, or token
            spending approvals. Sign-in uses standard Sign-In With Ethereum
            (SIWE) off-chain message signatures only.
          </p>
          <p>
            Blockchain transactions are irreversible and publicly visible. You
            are solely responsible for verifying every transaction prompt inside
            your wallet, paying gas fees, protecting your signing device, and
            using <strong>dedicated burner wallets</strong> for testnet
            deployments or experimental contract interactions.
          </p>
        </section>

        <section id="donations" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            4. Voluntary, Non-Refundable ETH Donations
          </h2>
          <p>
            Any cryptocurrency sent via the Donate ETH modal is a purely
            voluntary, non-refundable, and irreversible gift to support ongoing
            open-source maintenance. Donations are <strong>not</strong>{" "}
            charitable tax-deductible contributions unless separately verified in
            your jurisdiction, and they confer no equity, governance rights,
            profit share, service-level agreement (SLA), or competitive XP
            advantage. (The optional Supporter Crest is purely cosmetic and
            grants 0 XP.)
          </p>
        </section>

        <section id="acceptable-use" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            5. Acceptable Use &amp; Ethical Security Research
          </h2>
          <p>You agree not to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Use vulnerability examples or exploit techniques learned here
              against unauthorized third-party contracts, wallets, or networks.
            </li>
            <li>
              Scrape, flood, probe, or disrupt Kovexi APIs, Cloud Run
              infrastructure, or other learners&apos; sessions.
            </li>
            <li>
              Publish abusive, harassing, impersonating, or wallet-address
              public handles on the opt-in leaderboard.
            </li>
            <li>
              Attempt to bypass server-side XP verification, grading checks, or
              authentication controls.
            </li>
          </ul>
        </section>

        <section id="intellectual-property" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            6. Intellectual Property &amp; Open References
          </h2>
          <p>
            Kovexi&apos;s original curriculum text, UI design, interactive
            visualizers, and brand mark belong to the project maintainer(s) and
            contributors under the repository&apos;s open-source license where
            applicable. Third-party names, protocol designs, and trademarks
            (including Ethereum, Solidity, Uniswap, Aave, Safe, and OpenZeppelin)
            remain the property of their respective owners and are referenced
            solely for educational analysis.
          </p>
        </section>

        <section id="liability" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            7. Warranties Disclaimer &amp; Limitation of Liability
          </h2>
          <div className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] p-4 space-y-2 text-xs text-[#1A1A1D]">
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#B83232]">
              <ShieldAlert className="h-3.5 w-3.5" />
              AS IS / AS AVAILABLE
            </div>
            <p>
              TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, KOVEXI IS
              PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo;
              WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
              MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, SECURITY,
              ACCURACY, OR NON-INFRINGEMENT.
            </p>
            <p>
              TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, THE MAINTAINER(S)
              AND CONTRIBUTORS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL,
              SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF
              CRYPTOCURRENCY, TOKENS, PRIVATE KEYS, FUNDS, DATA, OR PROFITS
              ARISING FROM YOUR USE OF KOVEXI OR ANY CODE CREATED WITH IT.
              IN ANY EVENT, AGGREGATE LIABILITY IS LIMITED TO ZERO U.S. DOLLARS
              ($0) OR THE DIRECT SERVICE FEES YOU PAID TO USE THE PLATFORM
              (WHICH IS $0).
            </p>
          </div>
        </section>

        <section id="changes" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            8. Service Availability, Modifications &amp; Severability
          </h2>
          <p>
            We may update curriculum modules, APIs, features, or these Terms at
            any time, and may suspend or discontinue parts of the service without
            prior liability. Updated Terms take effect when posted with a revised
            effective date. If any provision is held unenforceable, the remaining
            provisions stay in full effect.
          </p>
          <p className="text-xs text-[#76767E]">
            This notice is published for transparency by an independent
            open-source maintainer and does not replace mandatory consumer
            protections applicable in your jurisdiction.
          </p>
        </section>

        <section id="contact" className="space-y-2 scroll-mt-24">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1D]">
            9. Contact &amp; Vulnerability Reporting
          </h2>
          <p>
            To protect contributor privacy and keep triage auditable, all
            inquiries, content corrections, and responsible security disclosures
            are handled through GitHub:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              General questions &amp; issues:{" "}
              <a
                href="https://github.com/markeyev/kovexi/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#3F56BA] underline"
              >
                github.com/markeyev/kovexi/issues
              </a>
            </li>
            <li>
              Private security advisories:{" "}
              <a
                href="https://github.com/markeyev/kovexi/security/advisories"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#3F56BA] underline"
              >
                github.com/markeyev/kovexi/security/advisories
              </a>
            </li>
          </ul>
          <p className="pt-2">
            See also our{" "}
            <Link href="/privacy" className="text-[#3F56BA] underline font-medium">
              Privacy Policy
            </Link>
            .
          </p>
        </section>
      </article>
    </div>
  );
}

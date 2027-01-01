import Link from "next/link";
import { ArrowRight, Wrench } from "lucide-react";
import { EVM_TOOLS } from "@/data/tools/catalog";

export default function ToolsHubPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      <header className="space-y-3 border-b border-[#DCD8CC] pb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DCD8CC] bg-[#EEF1FD] px-3 py-1 font-mono text-[11px] font-semibold text-[#3F56BA]">
          <Wrench className="h-3.5 w-3.5" />
          {EVM_TOOLS.length} Standalone Browser Utilities · Zero Signup · Shareable Links
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1A1A1D]">
          Free EVM &amp; Solidity Developer Tools
        </h1>
        <p className="max-w-2xl text-sm sm:text-base text-[#48484F] leading-relaxed">
          Interactive calculators, encoders, and exploit simulators that run
          100% client-side. No wallet connection, no RPC keys, and no server
          calls required.
        </p>
      </header>

      <section
        aria-label="EVM tool directory"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {EVM_TOOLS.map((tool) => (
          <Link
            key={tool.id}
            href={`/tools/${tool.id}`}
            data-testid={`tool-card-${tool.id}`}
            className="group flex flex-col rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-5 hover:border-[#627EEA] hover:shadow-sm transition"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="rounded border border-[#DCD8CC] bg-[#F2F0E8] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#48484F]">
                {tool.category}
              </span>
              <ArrowRight className="h-4 w-4 text-[#76767E] group-hover:text-[#3F56BA] group-hover:translate-x-0.5 transition" />
            </div>
            <h2 className="font-serif text-lg font-semibold text-[#1A1A1D] group-hover:text-[#3F56BA] transition">
              {tool.title}
            </h2>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-[#48484F]">
              {tool.description}
            </p>
            <div className="mt-4 pt-3 border-t border-[#E6E2D6] font-mono text-[11px] font-medium text-[#3F56BA]">
              Open tool →
            </div>
          </Link>
        ))}
      </section>

      <section className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif text-xl font-semibold text-[#1A1A1D]">
            Want to compile &amp; execute real Solidity?
          </h2>
          <p className="text-xs sm:text-sm text-[#48484F]">
            Launch the offline-cached <span className="font-mono">solc 0.8.28</span>{" "}
            Web Worker compiler with an in-browser Cancun EVM and Foundry export.
          </p>
        </div>
        <Link
          href="/sandbox"
          className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#3F56BA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#314599] transition"
        >
          Open Sandbox IDE
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>
    </div>
  );
}

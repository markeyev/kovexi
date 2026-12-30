import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Code2,
  Cpu,
  Microscope,
} from "lucide-react";
import { ShareToolBar } from "@/components/tools/ShareToolBar";
import { ToolRenderer } from "@/components/tools/ToolRenderer";
import { BUILD_LEVELS } from "@/data/build/levels";
import { PROTOCOL_DECONSTRUCTIONS } from "@/data/deconstruct/protocols";
import { THEORY_MODULES } from "@/data/theory/modules";
import { EVM_TOOLS, getEvmToolById } from "@/data/tools/catalog";

export function generateStaticParams() {
  return EVM_TOOLS.map((tool) => ({ toolId: tool.id }));
}

export default async function ToolDetailPage({
  params,
}: {
  params: Promise<{ toolId: string }>;
}) {
  const { toolId } = await params;
  const tool = getEvmToolById(toolId);
  if (!tool) notFound();

  const relatedTheory = THEORY_MODULES.find((m) => m.id === tool.relatedTheoryId);
  const relatedBuild = BUILD_LEVELS.find((l) => l.id === tool.relatedBuildId);
  const relatedProtocol = PROTOCOL_DECONSTRUCTIONS.find(
    (p) => p.id === tool.relatedProtocolId
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-8">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-[#76767E]"
      >
        <Link href="/" className="hover:text-[#1A1A1D] transition">
          Home
        </Link>
        <span>/</span>
        <Link
          href="/tools"
          className="inline-flex items-center gap-1 hover:text-[#1A1A1D] transition"
        >
          <ArrowLeft className="h-3 w-3" />
          EVM Tools
        </Link>
        <span>/</span>
        <span className="font-medium text-[#1A1A1D]">{tool.shortTitle}</span>
      </nav>

      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded border border-[#DCD8CC] bg-[#EEF1FD] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#3F56BA]">
            {tool.category}
          </span>
          <ShareToolBar toolId={tool.id} title={tool.title} />
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1A1A1D]">
          {tool.title}
        </h1>
        <p className="max-w-3xl text-sm sm:text-base text-[#48484F] leading-relaxed">
          {tool.description}
        </p>
      </header>

      <section
        aria-label={tool.title}
        data-testid={`tool-widget-${tool.id}`}
        className="rounded-xl border border-[#DCD8CC] bg-[#FFFFFF] p-4 sm:p-6 shadow-xs"
      >
        <ToolRenderer toolId={tool.id} />
      </section>

      <section className="rounded-lg border border-[#DCD8CC] bg-[#FAF9F5] p-5 space-y-3">
        <h2 className="font-serif text-xl font-semibold text-[#1A1A1D]">
          Engineering Notes
        </h2>
        <ul className="space-y-2 text-sm text-[#48484F] list-disc pl-5">
          {tool.highlights.map((note) => (
            <li key={note} className="leading-relaxed">
              {note}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-xl font-semibold text-[#1A1A1D]">
          Go Deeper on Kovexi
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {relatedTheory && (
            <Link
              href={`/learn/theory/${relatedTheory.id}`}
              className="group rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 hover:border-[#3F56BA] transition"
            >
              <BookOpen className="h-4 w-4 text-[#3F56BA] mb-2" />
              <div className="font-mono text-[10px] text-[#76767E] uppercase">
                Theory Module {relatedTheory.number}
              </div>
              <div className="mt-1 text-xs font-semibold text-[#1A1A1D] group-hover:text-[#3F56BA]">
                {relatedTheory.title}
              </div>
            </Link>
          )}
          {relatedBuild && (
            <Link
              href={`/learn/build/${relatedBuild.id}`}
              className="group rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 hover:border-[#17827C] transition"
            >
              <Code2 className="h-4 w-4 text-[#17827C] mb-2" />
              <div className="font-mono text-[10px] text-[#76767E] uppercase">
                Build Level {relatedBuild.number}
              </div>
              <div className="mt-1 text-xs font-semibold text-[#1A1A1D] group-hover:text-[#17827C]">
                {relatedBuild.title}
              </div>
            </Link>
          )}
          {relatedProtocol && (
            <Link
              href={`/learn/deconstruct/${relatedProtocol.id}`}
              className="group rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 hover:border-[#A86D10] transition"
            >
              <Microscope className="h-4 w-4 text-[#A86D10] mb-2" />
              <div className="font-mono text-[10px] text-[#76767E] uppercase">
                Protocol X-Ray
              </div>
              <div className="mt-1 text-xs font-semibold text-[#1A1A1D] group-hover:text-[#A86D10]">
                {relatedProtocol.name}
              </div>
            </Link>
          )}
          <Link
            href="/sandbox"
            className="group rounded-lg border border-[#DCD8CC] bg-[#EEF1FD] p-4 hover:border-[#3F56BA] transition"
          >
            <Cpu className="h-4 w-4 text-[#3F56BA] mb-2" />
            <div className="font-mono text-[10px] text-[#3F56BA] uppercase">
              Browser IDE
            </div>
            <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#1A1A1D] group-hover:text-[#3F56BA]">
              Solidity Sandbox
              <ArrowRight className="h-3 w-3" />
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}

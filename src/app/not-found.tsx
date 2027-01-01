import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Code2,
  Microscope,
  Terminal,
  Wrench,
} from "lucide-react";

const QUICK_LINKS = [
  {
    href: "/learn/theory",
    label: "Theory Modules",
    description: "EVM internals, Solidity, standards & security",
    icon: BookOpen,
  },
  {
    href: "/learn/build",
    label: "Interactive Builder",
    description: "Hands-on EVM-graded smart contract levels",
    icon: Code2,
  },
  {
    href: "/learn/deconstruct",
    label: "Protocol X-Ray",
    description: "Uniswap V2, Safe, Aave V3 & ERC-4626 walkthroughs",
    icon: Microscope,
  },
  {
    href: "/tools",
    label: "EVM Tools",
    description: "9 standalone browser-based developer utilities",
    icon: Wrench,
  },
  {
    href: "/sandbox",
    label: "Solidity Sandbox",
    description: "Zero-setup Solidity 0.8.28 compiler & Cancun EVM",
    icon: Terminal,
  },
];

export default function NotFound() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:py-24">
      <div className="space-y-4">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#3F56BA]">
          HTTP 404 · Page Not Found
        </p>
        <h1 className="font-editorial text-3xl sm:text-5xl font-medium tracking-tight text-[#1A1A1D]">
          That contract path doesn&apos;t exist.
        </h1>
        <p className="max-w-xl text-sm sm:text-base text-[#48484F] leading-relaxed">
          The route you requested could not be found on Kovexi. Return to the
          homepage or jump directly into one of the active tracks below.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md bg-[#1A1A1D] px-4 py-2 text-xs font-medium text-[#FAF9F5] transition-colors hover:bg-[#3F56BA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </div>

      <nav
        aria-label="Suggested destinations"
        className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        {QUICK_LINKS.map(({ href, label, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 transition-colors hover:border-[#3F56BA]"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1A1A1D] group-hover:text-[#3F56BA]">
              <Icon className="h-4 w-4 text-[#11635E]" />
              <span>{label}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#48484F]">
              {description}
            </p>
          </Link>
        ))}
      </nav>
    </div>
  );
}

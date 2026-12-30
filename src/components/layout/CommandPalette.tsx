"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  Code2,
  Cpu,
  Microscope,
  Search,
  Trophy,
  Wrench,
  X,
} from "lucide-react";
import { openOnboardingTutorial } from "@/components/layout/OnboardingModal";
import { BUILD_LEVELS } from "@/data/build/levels";
import { PROTOCOL_DECONSTRUCTIONS } from "@/data/deconstruct/protocols";
import { THEORY_MODULES } from "@/data/theory/modules";
import { EVM_TOOLS } from "@/data/tools/catalog";

interface SearchItem {
  id: string;
  title: string;
  subtitle: string;
  category: "Theory" | "Glossary" | "Builder" | "Deconstruct" | "Tools" | "Platform";
  href: string;
  action?: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<SearchItem[]>(() => {
    const list: SearchItem[] = [
      {
        id: "nav-tools",
        title: "EVM Developer Tools",
        subtitle: "9 standalone calculators, encoders & exploit simulators",
        category: "Tools",
        href: "/tools",
      },
      {
        id: "nav-sandbox",
        title: "Open Sandbox IDE",
        subtitle: "Solidity 0.8.28 Web Worker compiler + Cancun EVM",
        category: "Platform",
        href: "/sandbox",
      },
      {
        id: "nav-playbook",
        title: "Level 7: Testnet & Mainnet Playbook",
        subtitle: "Sepolia deploy, Etherscan verification & Safe Multisig",
        category: "Builder",
        href: "/learn/build/deployment-playbook",
      },
      {
        id: "nav-leaderboard",
        title: "Global Leaderboard",
        subtitle: "Compare XP, developer tiers, and earned badges",
        category: "Platform",
        href: "/leaderboard",
      },
      {
        id: "nav-profile",
        title: "Trophy Room & Saved Workspaces",
        subtitle: "View unlocked badges, cloud drafts, and export JSON",
        category: "Platform",
        href: "/profile",
      },
      {
        id: "nav-onboarding",
        title: "Platform Onboarding Briefing",
        subtitle:
          "Burner wallet OpSec, Sepolia setup, 3-stream workflow & shortcuts",
        category: "Platform",
        href: "#onboarding",
        action: openOnboardingTutorial,
      },
      {
        id: "nav-terms",
        title: "Terms & Conditions",
        subtitle: "Educational use disclaimer, wallet risks, and donation terms",
        category: "Platform",
        href: "/terms",
      },
      {
        id: "nav-privacy",
        title: "Privacy Policy",
        subtitle: "Zero-wallet leaderboard architecture and self-service deletion",
        category: "Platform",
        href: "/privacy",
      },
    ];

    for (const mod of THEORY_MODULES) {
      list.push({
        id: `mod-${mod.id}`,
        title: `Module ${mod.number}: ${mod.title}`,
        subtitle: mod.subtitle,
        category: "Theory",
        href: `/learn/theory/${mod.id}`,
      });
      for (const lesson of mod.lessons) {
        list.push({
          id: `lesson-${mod.id}-${lesson.id}`,
          title: lesson.title,
          subtitle: `Module ${mod.number} · ${lesson.summary}`,
          category: "Theory",
          href: `/learn/theory/${mod.id}?lesson=${lesson.id}`,
        });
        for (const term of lesson.glossary) {
          list.push({
            id: `term-${mod.id}-${lesson.id}-${term.term}`,
            title: term.term.replace(/`/g, ""),
            subtitle: `${lesson.title}: ${term.definition}`,
            category: "Glossary",
            href: `/learn/theory/${mod.id}?lesson=${lesson.id}`,
          });
        }
      }
    }

    for (const lvl of BUILD_LEVELS) {
      list.push({
        id: `build-${lvl.id}`,
        title: `Level ${lvl.number}: ${lvl.title}`,
        subtitle: `${lvl.difficulty} · ${lvl.summary}`,
        category: "Builder",
        href: `/learn/build/${lvl.id}`,
      });
    }

    for (const proto of PROTOCOL_DECONSTRUCTIONS) {
      list.push({
        id: `proto-${proto.id}`,
        title: `${proto.name} (${proto.protocol})`,
        subtitle: proto.summary,
        category: "Deconstruct",
        href: `/learn/deconstruct/${proto.id}`,
      });
    }

    for (const tool of EVM_TOOLS) {
      list.push({
        id: `tool-${tool.id}`,
        title: tool.title,
        subtitle: tool.description,
        category: "Tools",
        href: `/tools/${tool.id}`,
      });
    }

    return list;
  }, []);

  const filtered = useMemo(() => {
    const normalize = (s: string) => s.toLowerCase().replace(/[-_\s]+/g, "");
    const raw = query.trim().toLowerCase();
    const qNorm = normalize(query);
    if (!qNorm) return items.slice(0, 14);
    return items
      .filter(
        (it) =>
          it.title.toLowerCase().includes(raw) ||
          it.subtitle.toLowerCase().includes(raw) ||
          normalize(it.title).includes(qNorm) ||
          normalize(it.subtitle).includes(qNorm) ||
          it.category.toLowerCase().includes(raw)
      )
      .slice(0, 14);
  }, [items, query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("kovexi:open-search", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("kovexi:open-search", onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  if (!open) return null;

  const selectItem = (item: SearchItem) => {
    setOpen(false);
    setQuery("");
    if (item.action) {
      item.action();
      return;
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("kovexi:navigate", { detail: item.href })
      );
    }
    router.push(item.href);
  };

  const renderIcon = (cat: SearchItem["category"]) => {
    switch (cat) {
      case "Theory":
        return <BookOpen className="h-4 w-4 text-[#3F56BA] shrink-0" />;
      case "Glossary":
        return <BookMarked className="h-4 w-4 text-[#627EEA] shrink-0" />;
      case "Builder":
        return <Code2 className="h-4 w-4 text-[#17827C] shrink-0" />;
      case "Deconstruct":
        return <Microscope className="h-4 w-4 text-[#A86D10] shrink-0" />;
      case "Tools":
        return <Wrench className="h-4 w-4 text-[#3F56BA] shrink-0" />;
      default:
        return itIconForPlatform();
    }
  };

  function itIconForPlatform() {
    return <Cpu className="h-4 w-4 text-[#48484F] shrink-0" />;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#1A1A1D]/55 pt-20 px-4 backdrop-blur-xs"
      data-testid="command-palette"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-[#DCD8CC] bg-[#FAF9F5] px-4 py-3">
          <Search className="h-4 w-4 text-[#3F56BA] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((i) => Math.min(i + 1, Math.max(0, filtered.length - 1)));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && filtered[activeIndex]) {
                e.preventDefault();
                selectItem(filtered[activeIndex]);
              }
            }}
            placeholder="Search lessons, EIP/Solidity glossary terms, builds, protocols..."
            aria-label="Global curriculum search"
            className="w-full bg-transparent text-sm text-[#1A1A1D] placeholder:text-[#76767E] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close search"
            className="rounded-md p-1 text-[#76767E] hover:bg-[#F2F0E8] hover:text-[#1A1A1D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-[#E6E2D6]">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[#76767E]">
              No matching lessons, glossary terms, or protocols found.
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectItem(item)}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`w-full flex items-start gap-3 px-4 py-2.5 text-left transition ${
                  idx === activeIndex ? "bg-[#EEF1FD]" : "hover:bg-[#FAF9F5]"
                }`}
              >
                <div className="mt-0.5">{renderIcon(item.category)}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-[#1A1A1D]">
                      {item.title}
                    </span>
                    <span className="shrink-0 rounded border border-[#DCD8CC] bg-[#F2F0E8] px-1.5 py-0.5 font-mono text-[10px] text-[#48484F]">
                      {item.category}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-[#76767E] mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#DCD8CC] bg-[#F2F0E8] px-4 py-2 font-mono text-[10px] text-[#76767E]">
          <span>↑↓ navigate · Enter open · Esc close</span>
          <span className="inline-flex items-center gap-1">
            <Trophy className="h-3 w-3 text-[#A86D10]" />
            {items.length} indexed items
          </span>
        </div>
      </div>
    </div>
  );
}

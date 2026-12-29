"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Code2, Cpu, Home, Microscope } from "lucide-react";

const MOBILE_TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/learn/theory", label: "Theory", icon: BookOpen },
  { href: "/learn/build", label: "Build", icon: Code2 },
  { href: "/learn/deconstruct", label: "Deconstruct", icon: Microscope },
  { href: "/sandbox", label: "Sandbox", icon: Cpu },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      data-testid="mobile-bottom-nav"
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#DCD8CC] bg-[#FAF9F5]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5">
        {MOBILE_TABS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-medium transition ${
                active ? "text-[#3F56BA]" : "text-[#76767E] active:text-[#1A1A1D]"
              }`}
            >
              {active && (
                <span className="absolute top-0 inset-x-4 h-0.5 bg-[#627EEA]" />
              )}
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-[#3F56BA]" : "text-[#76767E]"
                }`}
              />
              <span className="truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

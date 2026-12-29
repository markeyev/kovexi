"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Code2,
  Cpu,
  Flame,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Microscope,
  Search,
  Trophy,
  User,
  Wallet,
} from "lucide-react";
import { ForgeMark } from "@/components/ui/ForgeMark";
import { usePlatform } from "@/context/PlatformContext";
import { shortenAddress } from "@/lib/auth/siwe";
import { computeRank } from "@/lib/gamification/engine";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/learn/theory", label: "Theory", icon: BookOpen },
  { href: "/learn/build", label: "Build", icon: Code2 },
  { href: "/learn/deconstruct", label: "Deconstruct", icon: Microscope },
  { href: "/sandbox", label: "Sandbox", icon: Cpu },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    profile,
    authSession,
    isSigningIn,
    authError,
    connectWalletSignIn,
    disconnectWallet,
    setDonateOpen,
  } = usePlatform();

  const { tier } = computeRank(profile.xp);

  return (
    <header
      data-testid="site-navbar"
      className="sticky top-0 z-40 isolate border-b border-[#DCD8CC] bg-[#FAF9F5]"
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4">
        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2 sm:gap-2.5 whitespace-nowrap"
          >
            <ForgeMark className="h-7 w-7 sm:h-8 sm:w-8 shrink-0" />
            <span className="whitespace-nowrap font-editorial text-lg font-semibold tracking-tight text-[#1A1A1D]">
              Kovexi
            </span>
          </Link>

          <nav
            data-testid="nav-links"
            className="hidden xl:flex shrink-0 items-center gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition ${
                    active
                      ? "border border-[#627EEA]/35 bg-[#EEF1FD] text-[#3F56BA]"
                      : "border border-transparent text-[#48484F] hover:bg-[#F2F0E8] hover:text-[#1A1A1D]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div
          data-testid="nav-actions"
          className="flex shrink-0 items-center gap-1.5 sm:gap-2"
        >
          {/* Command Palette Trigger */}
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("kovexi:open-search"))
            }
            data-testid="open-search-btn"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2 sm:px-2.5 text-xs text-[#48484F] transition hover:border-[#C2BCB0] hover:text-[#1A1A1D]"
            title="Search lessons, glossary & contracts (⌘K)"
            aria-label="Search curriculum"
          >
            <Search className="h-3.5 w-3.5 shrink-0 text-[#3F56BA]" />
            <kbd className="hidden sm:inline rounded border border-[#DCD8CC] bg-[#F2F0E8] px-1 font-mono text-[10px] text-[#76767E]">
              ⌘K
            </kbd>
          </button>

          {/* Gamification XP & Streak Pill */}
          <Link
            href="/profile"
            className="hidden sm:inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCD8CC] bg-[#F2F0E8] px-2.5 text-xs transition hover:border-[#C2BCB0]"
            title={`${tier.title} — Level ${tier.level}`}
          >
            <span
              className="whitespace-nowrap font-mono font-semibold text-[#3F56BA]"
              data-testid="nav-xp"
            >
              {profile.xp} XP
            </span>
            <span className="text-[#C2BCB0]">·</span>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-mono text-[#A86D10]">
              <Flame className="h-3 w-3 shrink-0" />
              {profile.streakDays}d
            </span>
          </Link>

          {/* Donate ETH Button */}
          <button
            type="button"
            onClick={() => setDonateOpen(true)}
            data-testid="open-donate-btn"
            aria-label="Donate ETH"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#627EEA]/35 bg-[#EEF1FD] px-2 sm:px-2.5 text-xs font-medium text-[#3F56BA] transition hover:border-[#627EEA]/60 hover:bg-[#E2E7FB]"
          >
            <HeartHandshake className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Donate</span>
          </button>

          {/* Wallet Sign-In / Profile */}
          {authSession ? (
            <div className="flex shrink-0 items-center gap-1">
              <Link
                href="/profile"
                className="inline-flex h-8 shrink-0 items-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-md border border-[#17827C]/35 bg-[#E6F5F4] px-2 sm:px-2.5 text-xs font-mono font-medium text-[#11635E] hover:bg-[#D5ECEA]"
              >
                <User className="h-3.5 w-3.5 shrink-0" />
                {shortenAddress(authSession.walletAddress)}
              </Link>
              <button
                type="button"
                onClick={disconnectWallet}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex h-8 w-7 sm:w-8 shrink-0 items-center justify-center rounded-md border border-[#DCD8CC] bg-[#FFFFFF] text-[#76767E] hover:border-[#B83232]/40 hover:text-[#B83232]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={connectWalletSignIn}
              disabled={isSigningIn}
              data-testid="connect-wallet-btn"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#1A1A1D] px-3 text-xs font-semibold text-[#FAF9F5] transition hover:bg-[#33333A] disabled:opacity-50"
            >
              <Wallet className="h-3.5 w-3.5 shrink-0" />
              {isSigningIn ? "Signing..." : "Connect Wallet"}
            </button>
          )}
        </div>
      </div>

      {/* Tablet Navigation (Phones use MobileBottomNav) */}
      <div className="hidden md:flex xl:hidden items-center gap-1 overflow-x-auto border-t border-[#DCD8CC] bg-[#F2F0E8] px-3 py-1.5">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? "border border-[#627EEA]/35 bg-[#EEF1FD] text-[#3F56BA]"
                  : "text-[#48484F] hover:text-[#1A1A1D]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      {authError && (
        <div className="border-t border-[#B83232]/30 bg-[#FDECEC] px-4 py-1.5 text-center text-xs text-[#B83232]">
          {authError}
        </div>
      )}
    </header>
  );
}

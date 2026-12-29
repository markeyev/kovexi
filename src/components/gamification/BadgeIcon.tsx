"use client";

import React from "react";
import {
  ArrowLeftRight,
  Award,
  BookOpen,
  Clock,
  Code2,
  Coins,
  Cpu,
  Flame,
  GraduationCap,
  HeartHandshake,
  KeyRound,
  Microscope,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trophy,
  Zap,
} from "lucide-react";
import type { BadgeTier } from "@/lib/gamification/catalog";

const TIER_RING: Record<BadgeTier, { unlocked: string; locked: string }> = {
  bronze: {
    unlocked: "border-[#A86D10]/40 bg-[#F2F0E8] text-[#48484F]",
    locked: "border-[#DCD8CC] bg-[#FAF9F5] text-[#A0A0A8]",
  },
  silver: {
    unlocked: "border-[#627EEA]/45 bg-[#EEF1FD] text-[#3F56BA]",
    locked: "border-[#DCD8CC] bg-[#FAF9F5] text-[#A0A0A8]",
  },
  gold: {
    unlocked: "border-[#A86D10]/55 bg-[#FDF5E6] text-[#A86D10]",
    locked: "border-[#DCD8CC] bg-[#FAF9F5] text-[#A0A0A8]",
  },
  patron: {
    unlocked: "border-[#627EEA]/50 bg-[#EEF1FD] text-[#3F56BA]",
    locked: "border-[#DCD8CC] bg-[#FAF9F5] text-[#A0A0A8]",
  },
};

function renderIconSvg(icon: string, className: string) {
  switch (icon) {
    case "Terminal":
      return <Terminal className={className} />;
    case "Cpu":
      return <Cpu className={className} />;
    case "BookOpen":
      return <BookOpen className={className} />;
    case "Sparkles":
      return <Sparkles className={className} />;
    case "GraduationCap":
      return <GraduationCap className={className} />;
    case "Code2":
      return <Code2 className={className} />;
    case "ShieldCheck":
      return <ShieldCheck className={className} />;
    case "Coins":
      return <Coins className={className} />;
    case "Clock":
      return <Clock className={className} />;
    case "KeyRound":
      return <KeyRound className={className} />;
    case "ArrowLeftRight":
      return <ArrowLeftRight className={className} />;
    case "Zap":
      return <Zap className={className} />;
    case "Rocket":
      return <Rocket className={className} />;
    case "Trophy":
      return <Trophy className={className} />;
    case "Microscope":
      return <Microscope className={className} />;
    case "ShieldAlert":
      return <ShieldAlert className={className} />;
    case "Flame":
      return <Flame className={className} />;
    case "HeartHandshake":
      return <HeartHandshake className={className} />;
    default:
      return <Award className={className} />;
  }
}

export function BadgeIcon({
  icon,
  tier,
  unlocked,
}: {
  icon: string;
  tier: BadgeTier;
  unlocked: boolean;
}) {
  const cls = unlocked ? TIER_RING[tier].unlocked : TIER_RING[tier].locked;
  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${cls}`}
    >
      {renderIconSvg(icon, "h-5 w-5")}
    </div>
  );
}

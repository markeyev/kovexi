"use client";

import React, { useEffect } from "react";
import { Award, X } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";

export function BadgeToast() {
  const { toastQueue, dismissToast } = usePlatform();

  useEffect(() => {
    if (toastQueue.length === 0) return;
    const first = toastQueue[0];
    const timer = setTimeout(() => dismissToast(first.id), 5500);
    return () => clearTimeout(timer);
  }, [toastQueue, dismissToast]);

  if (toastQueue.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toastQueue.map(({ id, badge }) => (
        <div
          key={id}
          data-testid="badge-unlock-toast"
          className="flex items-start gap-3 rounded-md border border-[#DCD8CC] border-l-4 border-l-[#A86D10] bg-[#FFFFFF] p-3.5 shadow-xl shadow-black/10"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#A86D10]/30 bg-[#FDF5E6] text-[#A86D10]">
            <Award className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#A86D10]">
              Badge Unlocked · +{badge.xpBonus} XP
            </div>
            <div className="font-editorial text-base font-semibold text-[#1A1A1D]">
              {badge.name}
            </div>
            <p className="text-xs text-[#48484F] mt-0.5">{badge.description}</p>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(id)}
            className="text-[#76767E] hover:text-[#1A1A1D]"
            aria-label="Dismiss badge notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { Check, Copy, ExternalLink, Share2 } from "lucide-react";

interface ShareAchievementBarProps {
  levelNumber: number;
  levelTitle: string;
  levelId: string;
}

export function ShareAchievementBar({
  levelNumber,
  levelTitle,
  levelId,
}: ShareAchievementBarProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl = `https://kovexi.xyz/learn/build/${levelId}`;
  const shareText = `Just passed Level ${levelNumber} (${levelTitle}) on Kovexi — compiled & graded live in a browser-only Cancun EVM (zero setup). Try it: ${shareUrl}`;
  const xHref = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
  const farcasterHref = `https://warpcast.com/~/compose?text=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  return (
    <div
      data-testid="share-achievement-bar"
      className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#17827C]/20"
    >
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#11635E]">
        <Share2 className="h-3 w-3" />
        Share (no wallet exposed):
      </span>
      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded border border-[#17827C]/30 bg-white px-2 py-1 text-[11px] font-semibold text-[#11635E] hover:bg-[#17827C]/10 transition"
      >
        X
        <ExternalLink className="h-2.5 w-2.5" />
      </a>
      <a
        href={farcasterHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded border border-[#17827C]/30 bg-white px-2 py-1 text-[11px] font-semibold text-[#11635E] hover:bg-[#17827C]/10 transition"
      >
        Farcaster
        <ExternalLink className="h-2.5 w-2.5" />
      </a>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1 rounded border border-[#17827C]/30 bg-white px-2 py-1 text-[11px] font-semibold text-[#11635E] hover:bg-[#17827C]/10 transition cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3" />
            Copied
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            Copy
          </>
        )}
      </button>
    </div>
  );
}

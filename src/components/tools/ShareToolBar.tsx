"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { TOOL_URL_CHANGE_EVENT } from "@/lib/tools/urlState";

interface ShareToolBarProps {
  toolId: string;
  title: string;
}

export function ShareToolBar({ toolId, title }: ShareToolBarProps) {
  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const sync = () => setSearch(window.location.search);
    const id = window.requestAnimationFrame(sync);
    window.addEventListener(TOOL_URL_CHANGE_EVENT, sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener(TOOL_URL_CHANGE_EVENT, sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  const url = `https://kovexi.xyz/tools/${toolId}${search}`;
  const hasState = search.length > 0;
  const shareText = `${title} — free browser-only EVM tool on Kovexi (zero signup, MIT open source): ${url}`;
  const xHref = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
  const farcasterHref = `https://warpcast.com/~/compose?text=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        data-testid="share-tool-copy-btn"
        className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#1A1A1D] hover:bg-[#F2F0E8] transition cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#17827C]" />
            Copied
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 text-[#48484F]" />
            {hasState ? "Copy stateful link" : "Copy link"}
          </>
        )}
      </button>
      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#1A1A1D] hover:bg-[#EEF1FD] hover:text-[#3F56BA] transition"
      >
        Share on X
        <ExternalLink className="h-3 w-3 opacity-70" />
      </a>
      <a
        href={farcasterHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#1A1A1D] hover:bg-[#EEF1FD] hover:text-[#3F56BA] transition"
      >
        Share on Farcaster
        <ExternalLink className="h-3 w-3 opacity-70" />
      </a>
    </div>
  );
}

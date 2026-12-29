"use client";

import React, { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegistrar() {
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Gracefully ignore SW registration failures on restricted origins/private tabs
      });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!installEvent || dismissed) return null;

  const handleInstall = async () => {
    try {
      await installEvent.prompt();
      await installEvent.userChoice;
    } finally {
      setInstallEvent(null);
    }
  };

  return (
    <div
      data-testid="pwa-install-chip"
      className="fixed bottom-20 right-3 z-40 md:bottom-4 md:right-4 flex items-center gap-2 rounded-md border border-[#1A1A1D] bg-[#FFFFFF] px-3 py-1.5 shadow-lg shadow-black/10"
    >
      <button
        type="button"
        onClick={handleInstall}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A1A1D] hover:text-[#3F56BA]"
      >
        <Download className="h-3.5 w-3.5" />
        Install App
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss install prompt"
        className="text-[#76767E] hover:text-[#1A1A1D]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

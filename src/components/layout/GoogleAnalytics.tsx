"use client";

import React, { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { ShieldCheck } from "lucide-react";

const GA_MEASUREMENT_ID = (
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? ""
).trim();
const CONSENT_STORAGE_KEY = "kovexi:analytics-consent";
const CONSENT_CHANGE_EVENT = "kovexi:analytics-consent-changed";
const PRODUCTION_HOSTNAME = "kovexi.xyz";

export type AnalyticsConsentState = "granted" | "denied" | "unset" | "ssr";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function subscribeToConsent(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === CONSENT_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CONSENT_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CONSENT_CHANGE_EVENT, callback);
  };
}

function getConsentSnapshot(): AnalyticsConsentState {
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw === "granted" || raw === "denied") {
      return raw;
    }
    return "unset";
  } catch {
    return "unset";
  }
}

function getServerConsentSnapshot(): AnalyticsConsentState {
  return "ssr";
}

function subscribeNoop(): () => void {
  return () => {};
}

function useAnalyticsConsent(): AnalyticsConsentState {
  return useSyncExternalStore(
    subscribeToConsent,
    getConsentSnapshot,
    getServerConsentSnapshot
  );
}

function useIsProductionHost(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => window.location.hostname === PRODUCTION_HOSTNAME,
    () => false
  );
}

function clearGaCookies(): void {
  if (typeof document === "undefined") return;
  const cookieNames = document.cookie
    .split(";")
    .map((entry) => entry.split("=")[0]?.trim())
    .filter((name): name is string => Boolean(name && /^_ga($|_)/.test(name)));

  const domains = [undefined, window.location.hostname, ".kovexi.xyz"];
  for (const name of cookieNames) {
    for (const domain of domains) {
      const domainAttr = domain ? `; domain=${domain}` : "";
      document.cookie = `${name}=; max-age=0; path=/${domainAttr}; SameSite=Lax`;
    }
  }
}

export function setAnalyticsConsent(next: "granted" | "denied"): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, next);
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }

  window.gtag?.("consent", "update", {
    analytics_storage: next,
  });

  if (next === "denied") {
    clearGaCookies();
  }

  window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
}

export function GoogleAnalytics() {
  const pathname = usePathname();
  const consent = useAnalyticsConsent();
  const isProductionHost = useIsProductionHost();
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (!GA_MEASUREMENT_ID || !isProductionHost) return;
    if (lastTrackedPathRef.current === null) {
      lastTrackedPathRef.current = pathname;
      return;
    }
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;

    window.gtag?.("event", "page_view", {
      page_path: pathname,
      page_location: window.location.href,
    });
  }, [isProductionHost, pathname]);

  if (!GA_MEASUREMENT_ID) {
    return null;
  }

  const initScript = `
window.dataLayer = window.dataLayer || [];
function gtag(){window.dataLayer.push(arguments);}
window.gtag = gtag;
var saved = null;
try { saved = window.localStorage.getItem(${JSON.stringify(CONSENT_STORAGE_KEY)}); } catch (e) {}
gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: saved === 'granted' ? 'granted' : 'denied',
  wait_for_update: 500
});
gtag('set', 'ads_data_redaction', true);
gtag('set', 'url_passthrough', false);
gtag('js', new Date());
gtag('config', ${JSON.stringify(GA_MEASUREMENT_ID)}, {
  anonymize_ip: true,
  allow_google_signals: false,
  allow_ad_personalization_signals: false
});
`;

  return (
    <>
      {isProductionHost && (
        <>
          <Script id="ga4-consent-init" strategy="afterInteractive">
            {initScript}
          </Script>
          <Script
            id="ga4-gtag"
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
              GA_MEASUREMENT_ID
            )}`}
            strategy="afterInteractive"
          />
        </>
      )}

      {consent === "unset" && (
        <aside
          role="dialog"
          aria-label="Analytics preference"
          data-testid="analytics-consent-banner"
          className="fixed bottom-20 md:bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-[300px] rounded-lg border border-[#DCD8CC] bg-[#FFFFFF]/95 p-3 shadow-sm backdrop-blur"
        >
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#17827C]" />
            <div className="space-y-2 text-xs leading-snug text-[#48484F]">
              <p>
                Aggregate analytics only — zero ad tracking, zero wallet data.{" "}
                <Link
                  href="/privacy#local-storage"
                  className="text-[#3F56BA] hover:underline"
                >
                  Details
                </Link>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="analytics-consent-allow"
                  onClick={() => setAnalyticsConsent("granted")}
                  className="rounded-md bg-[#1A1A1D] px-2.5 py-1 text-[11px] font-medium text-[#FAF9F5] hover:bg-[#3F56BA] transition-colors cursor-pointer"
                >
                  Allow
                </button>
                <button
                  type="button"
                  data-testid="analytics-consent-decline"
                  onClick={() => setAnalyticsConsent("denied")}
                  className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-medium text-[#48484F] hover:border-[#1A1A1D] hover:text-[#1A1A1D] transition-colors cursor-pointer"
                >
                  Decline
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}

export function AnalyticsConsentControl() {
  const consent = useAnalyticsConsent();

  const statusLabel =
    consent === "granted"
      ? "Allowed"
      : consent === "denied"
        ? "Declined"
        : "Not yet set";

  const badgeClass =
    consent === "granted"
      ? "border-[#17827C]/30 bg-[#E6F5F4] text-[#11635E]"
      : consent === "denied"
        ? "border-[#DCD8CC] bg-[#FAF9F5] text-[#48484F]"
        : "border-[#B45309]/30 bg-[#FEF3C7]/60 text-[#92400E]";

  return (
    <div
      data-testid="analytics-consent-control"
      className="mt-3 rounded-lg border border-[#DCD8CC] bg-[#FFFFFF] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
    >
      <div className="space-y-1 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#1A1A1D]">
            GA4 Analytics Preference
          </span>
          <span
            data-testid="analytics-consent-status"
            className={`inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${badgeClass}`}
          >
            {statusLabel}
          </span>
        </div>
        <p className="text-[#48484F]">
          Advertising signals are always denied. Change your opt-in analytics
          choice anytime.
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          data-testid="privacy-analytics-allow"
          onClick={() => setAnalyticsConsent("granted")}
          className="rounded-md bg-[#1A1A1D] px-3 py-1.5 text-xs font-medium text-[#FAF9F5] hover:bg-[#3F56BA] transition-colors cursor-pointer"
        >
          Allow Analytics
        </button>
        <button
          type="button"
          data-testid="privacy-analytics-decline"
          onClick={() => setAnalyticsConsent("denied")}
          className="rounded-md border border-[#DCD8CC] bg-[#FAF9F5] px-3 py-1.5 text-xs font-medium text-[#48484F] hover:border-[#1A1A1D] hover:text-[#1A1A1D] transition-colors cursor-pointer"
        >
          Decline &amp; Clear Cookies
        </button>
      </div>
    </div>
  );
}

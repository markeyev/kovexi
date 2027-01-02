"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const TOOL_URL_CHANGE_EVENT = "kovexi:tool-url-change";

const MAX_PARAM_LENGTH = 2048;

export function parseToolParams<T extends Record<string, string>>(
  search: string,
  defaults: T
): T {
  const result = { ...defaults } as Record<string, string>;
  const raw = search.startsWith("?") ? search.slice(1) : search;
  if (!raw) return result as T;

  const params = new URLSearchParams(raw);
  for (const key of Object.keys(defaults)) {
    const val = params.get(key);
    if (val !== null && val.length <= MAX_PARAM_LENGTH) {
      result[key] = val;
    }
  }
  return result as T;
}

export function serializeToolParams<T extends Record<string, string>>(
  state: T,
  defaults: T
): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(defaults)) {
    const val = state[key];
    if (typeof val === "string" && val.length > 0 && val !== defaults[key]) {
      params.set(key, val.slice(0, MAX_PARAM_LENGTH));
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function syncToolParamsToUrl<T extends Record<string, string>>(
  state: T,
  defaults: T
): void {
  if (typeof window === "undefined") return;
  const nextSearch = serializeToolParams(state, defaults);
  if (window.location.search === nextSearch) return;
  const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
  window.history.replaceState(null, "", nextUrl);
  window.dispatchEvent(new Event(TOOL_URL_CHANGE_EVENT));
}

export function useToolUrlState<T extends Record<string, string>>(defaults: T) {
  const defaultsRef = useRef(defaults);
  const [state, setState] = useState<T>(defaults);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const parsed = parseToolParams(window.location.search, defaultsRef.current);
    const hasDiff = Object.keys(defaultsRef.current).some(
      (k) => parsed[k] !== defaultsRef.current[k]
    );
    if (hasDiff) {
      // Hydrate query params strictly after mount so SSG HTML stays deterministic.
      const id = window.requestAnimationFrame(() => setState(parsed));
      return () => window.cancelAnimationFrame(id);
    }
  }, []);

  const updateState = useCallback((patch: Partial<T>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      syncToolParamsToUrl(next, defaultsRef.current);
      return next;
    });
  }, []);

  const resetState = useCallback(() => {
    const next = { ...defaultsRef.current };
    setState(next);
    syncToolParamsToUrl(next, defaultsRef.current);
  }, []);

  return [state, updateState, resetState] as const;
}

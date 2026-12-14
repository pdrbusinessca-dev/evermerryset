"use client";
import { useSyncExternalStore } from "react";

/**
 * The tree size the customer has chosen on this page view, shared by every
 * size selector (the purchase section and the "Find your perfect tree"
 * comparison). It holds a Size option value exactly as the catalog has it
 * ("6 ft" / "7 ft"), so it maps one-to-one onto a real variant. Not persisted:
 * a fresh visit starts from the default (first available) size, or from
 * ?size=6ft / ?size=7ft in the address (for ad links).
 */
let selected: string | null = null;
let fromUrlRead = false;
const listeners = new Set<() => void>();

function readUrl(): string | null {
  try {
    const raw = new URLSearchParams(window.location.search).get("size");
    return raw ? raw.replace(/^(\d+)\s*-?\s*ft$/i, "$1 ft") : null;
  } catch {
    return null;
  }
}

function get(): string | null {
  if (!fromUrlRead && typeof window !== "undefined") {
    fromUrlRead = true;
    selected = selected ?? readUrl();
  }
  return selected;
}

export function selectSize(size: string) {
  if (size === selected) return;
  selected = size;
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** The chosen size if it is one of `valid`, otherwise `fallback`. */
export function useSelectedSize(valid: readonly string[], fallback: string): string {
  const s = useSyncExternalStore(subscribe, get, () => null);
  return s && valid.includes(s) ? s : fallback;
}

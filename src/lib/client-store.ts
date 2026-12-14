"use client";
import { useSyncExternalStore } from "react";

/**
 * Tiny localStorage-backed store shared across tabs and components.
 * Storage can be unavailable (private mode, blocked); every access is guarded.
 */
export function createStore<T>(key: string, fallback: T) {
  const event = `em:store:${key}`;
  let cacheRaw: string | null | undefined;
  let cacheValue: T = fallback;

  function read(): T {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      raw = null;
    }
    if (raw !== cacheRaw) {
      cacheRaw = raw;
      try {
        cacheValue = raw ? (JSON.parse(raw) as T) : fallback;
      } catch {
        cacheValue = fallback;
      }
    }
    return cacheValue;
  }

  function write(value: T) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage unavailable: keep in memory for this page view.
      cacheRaw = JSON.stringify(value);
      cacheValue = value;
    }
    window.dispatchEvent(new Event(event));
  }

  function subscribe(cb: () => void) {
    const onStorage = (e: StorageEvent) => e.key === key && cb();
    window.addEventListener(event, cb);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(event, cb);
      window.removeEventListener("storage", onStorage);
    };
  }

  function useValue(): T {
    return useSyncExternalStore(subscribe, read, () => fallback);
  }

  return { read, write, useValue };
}

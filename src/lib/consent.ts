"use client";
import { createStore } from "./client-store";

/**
 * Visitor consent. Essential storage (cart, this consent record) is always on.
 * Analytics and advertising (Meta Pixel / Conversions API) are off until the
 * visitor opts in. `null` = no choice made yet (treated as no consent).
 */
export type Consent = { analytics: boolean; advertising: boolean; decidedAt: string };

const store = createStore<Consent | null>("em_consent_v1", null);

export const useConsent = store.useValue;
export const readConsent = store.read;

export function saveConsent(choice: Pick<Consent, "analytics" | "advertising">) {
  store.write({ ...choice, decidedAt: new Date().toISOString() });
}

export const OPEN_PREFERENCES_EVENT = "em:open-cookie-preferences";

export function openCookiePreferences() {
  window.dispatchEvent(new Event(OPEN_PREFERENCES_EVENT));
}

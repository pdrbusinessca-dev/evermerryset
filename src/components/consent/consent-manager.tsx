"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { OPEN_PREFERENCES_EVENT, openCookiePreferences, saveConsent, useConsent } from "@/lib/consent";
import { Button } from "@/components/ui/button";

const useHydrated = () => useSyncExternalStore(() => () => {}, () => true, () => false);

export function CookiePreferencesButton({ className = "flex min-h-11 items-center text-left hover:text-pine hover:underline" }: { className?: string }) {
  return (
    <button type="button" onClick={openCookiePreferences} className={className}>
      Cookie preferences
    </button>
  );
}

/**
 * Non-blocking consent banner + preferences dialog.
 * Nothing non-essential runs until the visitor chooses. Reject is as easy as Accept.
 */
export function ConsentManager() {
  const consent = useConsent();
  const hydrated = useHydrated();
  const dialog = useRef<HTMLDialogElement>(null);
  const [analytics, setAnalytics] = useState(false);
  const [advertising, setAdvertising] = useState(false);

  useEffect(() => {
    const open = () => {
      setAnalytics(consent?.analytics ?? false);
      setAdvertising(consent?.advertising ?? false);
      dialog.current?.showModal();
    };
    window.addEventListener(OPEN_PREFERENCES_EVENT, open);
    return () => window.removeEventListener(OPEN_PREFERENCES_EVENT, open);
  }, [consent]);

  const choose = (a: boolean, b: boolean) => {
    saveConsent({ analytics: a, advertising: b });
    dialog.current?.close();
  };

  return (
    <>
      {hydrated && !consent && (
        <section
          aria-label="Cookie choices"
          data-bottom-ui
          className="fixed inset-x-0 bottom-0 z-50 border-t border-ink bg-paper px-5 py-4 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:max-w-md sm:border"
        >
          <p className="text-sm">
            We use essential storage to run your cart. With your permission we also use advertising cookies (Meta Pixel) to
            measure our ads. See our{" "}
            <Link href="/policies/cookies" className="underline underline-offset-4">
              cookie policy
            </Link>
            .
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => choose(false, false)} className="px-3 text-sm">
              Reject non-essential
            </Button>
            <Button variant="secondary" onClick={() => choose(true, true)} className="px-3 text-sm">
              Accept all
            </Button>
            <button type="button" onClick={openCookiePreferences} className="col-span-2 min-h-11 text-sm font-semibold underline underline-offset-4">
              Customize
            </button>
          </div>
        </section>
      )}

      <dialog ref={dialog} aria-labelledby="cookie-prefs-title" className="m-auto w-[min(32rem,92vw)] rounded-(--radius-control) bg-paper p-6 text-ink backdrop:bg-ink/60">
        <h2 id="cookie-prefs-title" className="text-xl font-bold">
          Cookie preferences
        </h2>
        <form
          method="dialog"
          className="mt-4 flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            choose(analytics, advertising);
          }}
        >
          <div className="border-t border-line pt-4">
            <p className="font-semibold">Essential (always on)</p>
            <p className="text-sm text-muted">Keeps your cart and remembers these choices. Required for the store to work.</p>
          </div>
          <label className="flex items-start gap-3 border-t border-line pt-4">
            <input type="checkbox" className="mt-1 size-5 accent-holly" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} />
            <span>
              <span className="block font-semibold">Analytics</span>
              <span className="text-sm text-muted">Helps us understand how the store is used. No analytics tool is currently active.</span>
            </span>
          </label>
          <label className="flex items-start gap-3 border-t border-line pt-4">
            <input type="checkbox" className="mt-1 size-5 accent-holly" checked={advertising} onChange={(e) => setAdvertising(e.target.checked)} />
            <span>
              <span className="block font-semibold">Advertising</span>
              <span className="text-sm text-muted">
                Meta Pixel and Conversions API measure visits and purchases from Facebook and Instagram ads.
              </span>
            </span>
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Button type="submit" className="flex-1">
              Save choices
            </Button>
            <Button type="button" variant="secondary" onClick={() => choose(false, false)} className="flex-1">
              Reject non-essential
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}

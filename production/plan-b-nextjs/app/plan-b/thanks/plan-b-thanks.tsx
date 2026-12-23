"use client";

import { useEffect } from "react";

/** Self-contained on purpose: no imports from the rest of app/plan-b. */
const FORM_ID = "263492018181052";
/** Zorana's booking page. Swap here when she sends the final Plan B Map event link. */
const CALENDLY_URL = "https://calendly.com/d/d256-sj3-dt4/build-your-blueprint-30-min";

type W = Window & {
  dataLayer?: Record<string, unknown>[];
  fbq?: (...args: unknown[]) => void;
  rbly?: { track: (name: string, props?: Record<string, unknown>) => void };
};

/**
 * Sends jotform_submit once per submission, the same three calls as the site's Jotform embed.
 * dataLayer goes right away (GTM queues it). Meta and Rebrandly wait until GTM / the SDK has
 * loaded them (up to 10 s). The "sent" mark is only set once Meta actually got the event,
 * so a reload retries if the pixel never loaded.
 */
export function sendSubmitOnce(win: W, sid: string, params: Record<string, string>, timeoutMs = 10000) {
  const key = `planb_sent_${sid || "nosid"}`;
  const store = {
    get: (k: string) => { try { return win.sessionStorage.getItem(k); } catch { return null; } },
    set: (k: string) => { try { win.sessionStorage.setItem(k, "1"); } catch { /* blocked */ } },
  };
  if (store.get(key)) return () => {};

  if (!store.get(key + "_dl")) {
    win.dataLayer = win.dataLayer || [];
    win.dataLayer.push({ event: "jotform_submit", formId: FORM_ID, ...params });
    store.set(key + "_dl");
  }

  let rblyDone = !!store.get(key + "_rbly");
  let fbqDone = false;
  const started = Date.now();
  const tick = () => {
    if (!rblyDone && win.rbly) {
      win.rbly.track("form_submitted", { formId: FORM_ID });
      rblyDone = true;
      store.set(key + "_rbly");
    }
    if (!fbqDone && win.fbq) {
      win.fbq("trackCustom", "jotform_submit", { form_id: FORM_ID, ...params });
      fbqDone = true;
      store.set(key);
    }
    if (fbqDone && rblyDone) return true;
    return Date.now() - started > timeoutMs;
  };
  if (tick()) return () => {};
  const id = win.setInterval(() => { if (tick()) win.clearInterval(id); }, 250);
  return () => win.clearInterval(id);
}

type Props = { score: string; persona: string; ad: string; sid: string };

/**
 * Jotform redirects here after submit (top window), so the form page never sees
 * "submission-completed". This page sends jotform_submit instead.
 * No name/email in this URL on purpose: it would end up in GA4 and Meta page URLs.
 */
export default function PlanBThanks({ score, persona, ad, sid }: Props) {
  const isC = score === "C";

  useEffect(
    () =>
      sendSubmitOnce(window as W, sid, {
        form: "planb",
        persona: persona || "none",
        ad: ad || "none",
        lead_score: score || "none",
        form_place: "hero",
      }),
    [sid, persona, ad, score],
  );

  const cal = new URL(CALENDLY_URL);
  cal.searchParams.set("hide_gdpr_banner", "1");

  return (
    <main className="font-public-sans bg-background-black text-text-light-primary min-h-[80vh] px-4 py-12">
      <div className="mx-auto max-w-3xl text-center">
        {isC ? (
          <>
            <h1 className="font-iowan mb-4 text-4xl">Thanks for your answers.</h1>
            <p className="mb-8 text-lg">
              The full Blueprint isn&apos;t the right step right now, and that&apos;s fine. We&apos;ve emailed you our
              free guides to start with.
            </p>
            <a
              href="/guides"
              className="bg-accent-dark-gold text-text-dark-primary inline-flex rounded-xs px-6 py-4 font-medium"
            >
              See the free guides
            </a>
          </>
        ) : (
          <>
            <h1 className="font-iowan mb-4 text-4xl">One last step: pick your time.</h1>
            <p className="mb-8 text-lg">Book your free 30-minute Plan B Map call with Zorana.</p>
            <iframe
              title="Book your Plan B Map call"
              src={cal.toString()}
              className="mx-auto block h-[720px] w-full rounded-xs border-none bg-white"
            />
            <p className="mt-4 text-sm opacity-70">Can&apos;t find a time? Zorana will also message you on WhatsApp.</p>
          </>
        )}
      </div>
    </main>
  );
}

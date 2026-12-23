"use client";

import { useEffect } from "react";
import { PLANB_FORM_ID, trackJotformSubmit } from "../_lib/tracking";

/** Zorana's booking page. Swap here when she sends the final Plan B Map event link. */
const CALENDLY_URL = "https://calendly.com/d/d256-sj3-dt4/build-your-blueprint-30-min";

type Props = { score: string; persona: string; ad: string; sid: string };

/**
 * Jotform redirects here after submit (top window), so the form page never sees
 * "submission-completed". This page sends jotform_submit instead, once per submission.
 * No name/email in this URL on purpose: it would end up in GA4 and Meta page URLs.
 */
export default function PlanBThanks({ score, persona, ad, sid }: Props) {
  const isC = score === "C";

  useEffect(() => {
    const key = `planb_sent_${sid || "x"}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // storage blocked: still send once per page load
    }
    trackJotformSubmit(PLANB_FORM_ID, {
      form: "planb",
      persona: persona || "none",
      ad: ad || "none",
      lead_score: score || "none",
      form_place: "hero",
    });
  }, [sid, persona, ad, score]);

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
              className="bg-background-white mx-auto block h-[720px] w-full rounded-xs border-none"
            />
            <p className="text-text-dark-tertiary mt-4 text-sm">Can&apos;t find a time? Zorana will also message you on WhatsApp.</p>
          </>
        )}
      </div>
    </main>
  );
}

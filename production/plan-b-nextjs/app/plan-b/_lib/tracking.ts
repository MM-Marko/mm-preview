/**
 * Plan B tracking. Everything goes through GTM (GTM-5NJLPJWZ, loaded site-wide by
 * <GoogleTagManager /> in the root layout), which also loads the MM Meta pixel
 * (1057799943625685), GA4, Google Ads and Clarity. Rebrandly's SDK is also loaded by the layout.
 * This page never loads the pixel or gtag itself, so nothing is counted twice.
 *
 * jotform_submit is sent exactly the way the site's own Jotform embed sends it
 * (rbly form_submitted + dataLayer jotform_submit + fbq trackCustom jotform_submit),
 * so the existing GTM triggers, Meta optimisation and Rebrandly reports keep working.
 * The Plan B events only add persona / place / ad parameters on top.
 */

export const PLANB_FORM_ID = "263492018181052";

type Params = Record<string, string | number | boolean | undefined>;

type TrackingWindow = Window & {
  dataLayer?: Record<string, unknown>[];
  fbq?: (...args: unknown[]) => void;
  rbly?: { track: (name: string, props?: Record<string, unknown>) => void };
};

function w(): TrackingWindow | null {
  return typeof window === "undefined" ? null : (window as TrackingWindow);
}

function clean(params: Params): Record<string, string | number | boolean> {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== ""),
  ) as Record<string, string | number | boolean>;
}

/** dataLayer event for GTM (GA4 tags read these). */
export function pushEvent(event: string, params: Params = {}) {
  const win = w();
  if (!win) return;
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({ event, ...clean(params) });
}

/** Meta custom event on the pixel GTM loaded. No-op if the pixel isn't there (consent, blockers). */
export function metaCustom(event: string, params: Params = {}) {
  w()?.fbq?.("trackCustom", event, clean(params));
}

/** Same three calls as the site's JotformEmbed, plus Plan B context. */
export function trackJotformSubmit(formId: string, extra: Params = {}) {
  const win = w();
  if (!win) return;
  win.rbly?.track("form_submitted", { formId });
  pushEvent("jotform_submit", { formId, ...extra });
  metaCustom("jotform_submit", { form_id: formId, ...extra });
}

export type PopupTrigger = "timer" | "exit_intent" | "cta";
export type FormPlace = "hero" | "popup";

export const planbEvents = {
  /** Once per page load, so GA4 can split views by persona / ad. */
  view: (p: { persona: string; ad: string }) => pushEvent("planb_view", p),

  /** First click into either form. Funnel step between view and submit. */
  formStart: (p: { persona: string; form_place: FormPlace }) => {
    pushEvent("planb_form_start", p);
    metaCustom("planb_form_start", p);
  },

  popupOpen: (p: { persona: string; trigger: PopupTrigger; button?: string }) => {
    pushEvent("planb_popup_open", p);
    metaCustom("planb_popup_open", { persona: p.persona, trigger: p.trigger });
  },

  popupClose: (p: { persona: string }) => pushEvent("planb_popup_close", p),

  ctaClick: (p: { persona: string; button: string }) => pushEvent("planb_cta_click", p),

  faqOpen: (p: { persona: string; question: string }) => pushEvent("planb_faq_open", p),

  videoPlay: (p: { persona: string }) => pushEvent("planb_video_play", p),

  submit: (p: { persona: string; form_place: FormPlace; ad: string }) =>
    trackJotformSubmit(PLANB_FORM_ID, { form: "planb", ...p }),
};

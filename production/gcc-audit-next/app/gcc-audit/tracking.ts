// Meta pixel + GA4 for the GCC audit page. Same rules as the static version:
// - tracking runs only on CONFIG.LIVE_HOSTS (or with ?track=1), so previews and staging send nothing;
// - if the site's GTM already loads S&P's pixel, set CONFIG.PIXEL_LOADED_BY_GTM = true (no second PageView);
// - every event goes to S&P's pixel only (trackSingle / trackSingleCustom).
import { CONFIG } from "./config";

declare global {
  interface Window { fbq?: any; _fbq?: any; dataLayer: any[]; gccAuditDone?: () => void; }
}

export let TRACK = false;
export let SRC: Record<string, string> = {};

export function gtag(..._args: any[]) {
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

export function px(name: string, params: object = {}, opts: object = {}) {
  if (!TRACK || !window.fbq) return;
  try { window.fbq("trackSingleCustom", CONFIG.PIXEL_ID, name, params, opts); } catch (e) {}
}
export function pxStd(name: string, params: object = {}, opts: object = {}) {
  if (!TRACK || !window.fbq) return;
  try { window.fbq("trackSingle", CONFIG.PIXEL_ID, name, params, opts); } catch (e) {}
}

let started = false;
export function startTracking() {
  window.dataLayer = window.dataLayer || [];
  // Ad source: keep UTMs and fbclid for the whole visit, so they reach Salesforce even after the pop-up.
  const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
  const q = new URLSearchParams(location.search);
  try { SRC = JSON.parse(sessionStorage.getItem("gcc_src") || "{}"); } catch (e) { SRC = {}; }
  keys.forEach((k) => { const v = q.get(k); if (v) SRC[k] = v; });
  try { sessionStorage.setItem("gcc_src", JSON.stringify(SRC)); } catch (e) {}

  TRACK = CONFIG.LIVE_HOSTS.indexOf(location.hostname) > -1 || /[?&]track=1/.test(location.search);
  if (!TRACK) { console.info("GCC audit: tracking off on " + location.hostname); return; }
  if (started) { if (!CONFIG.PIXEL_LOADED_BY_GTM) window.fbq("track", "PageView"); return; } // client-side revisit
  started = true;

  if (!CONFIG.PIXEL_LOADED_BY_GTM) {
    /* Meta's standard pixel loader */
    (function (f: any, b: Document, e: string, v: string) {
      if (f.fbq) return; const n: any = (f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); });
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      const t = b.createElement(e) as HTMLScriptElement; t.async = true; t.src = v;
      const s = b.getElementsByTagName(e)[0]; s.parentNode!.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", CONFIG.PIXEL_ID);
    window.fbq("track", "PageView");
  }
  if (CONFIG.GA4_ID) {
    const g = document.createElement("script"); g.async = true;
    g.src = "https://www.googletagmanager.com/gtag/js?id=" + CONFIG.GA4_ID; document.head.appendChild(g);
    gtag("js", new Date()); gtag("config", CONFIG.GA4_ID);
  }
}

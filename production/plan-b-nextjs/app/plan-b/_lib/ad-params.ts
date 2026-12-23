/** Ad parameters kept for the whole visit, so they still reach the form after a reload. */
export const AD_PARAM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
  "p",
] as const;

export type AdParamKey = (typeof AD_PARAM_KEYS)[number];
export type AdParams = Partial<Record<AdParamKey, string>>;

const PREFIX = "planb_";

export function pickAdParams(
  search: Record<string, string | string[] | undefined>,
): AdParams {
  const out: AdParams = {};
  for (const k of AD_PARAM_KEYS) {
    const v = search[k];
    const s = Array.isArray(v) ? v[0] : v;
    if (s) out[k] = s;
  }
  return out;
}

/** Saves the URL's ad params for the rest of the visit. Client only. */
export function saveAdParams(fromUrl: AdParams) {
  try {
    for (const k of AD_PARAM_KEYS) {
      const v = fromUrl[k];
      if (v) sessionStorage.setItem(PREFIX + k, v);
    }
  } catch {
    // storage blocked: the URL still works
  }
}

/** URL params first, gaps filled from earlier in the visit. Client only. */
export function readAdParams(fromUrl: AdParams): AdParams {
  const merged: AdParams = { ...fromUrl };
  try {
    for (const k of AD_PARAM_KEYS) {
      if (!merged[k]) {
        const kept = sessionStorage.getItem(PREFIX + k);
        if (kept) merged[k] = kept;
      }
    }
  } catch {
    // storage blocked: use the URL only
  }
  return merged;
}

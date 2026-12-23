> **Superseded.** Use the Next.js version in [`../plan-b-nextjs/`](../plan-b-nextjs/) instead. This static page is kept only for reference.

# MM Plan B Map page: what's needed (about 20 to 30 minutes)

Publish `index.html` as a static page at **millionairemigrant.com/plan-b**. No site menu; `noindex` is already set. Ad links add `?p=<persona>` (exit, saas, ecom, retire, property, wealth, expat, creator, remote) and UTMs; the page changes its headline from `p` and passes `p`, the UTMs and fbclid into the Jotform form.

## 1. Form
- The form is a Jotform card form embedded twice (hero + full-screen pop-up). The ID is `CONFIG.FORM_ID` at the top of index.html. Change it only if Marko gives a new final form ID.
- Allow `form.jotform.com` in the site's Content-Security-Policy (frame-src) if the site has one.

## 2. Tracking (built in; about 5 minutes to check)
All settings are in `CONFIG` at the top of index.html.

- **Runs only on the live site.** Tracking switches on only on `millionairemigrant.com` / `www.millionairemigrant.com` (`CONFIG.LIVE_HOSTS`). Anywhere else nothing is sent. To test on staging, add `?track=1`.
- **Pixel:** MM dataset `1057799943625685`. If the site's GTM already loads this pixel on the page, set `PIXEL_LOADED_BY_GTM: true` so PageView isn't counted twice. Page events always go only to this pixel (`trackSingle` / `trackSingleCustom`).
- **GA4:** `G-TE8Z7G4G1Y`. If GTM already loads GA4 on the page, set `GA4_LOADED_BY_GTM: true`; the page then only pushes events to the dataLayer. Please confirm this is the main site's GA4 stream.
- **Standard Lead:** `SEND_STANDARD_LEAD` is off. Turn it on only if nothing else fires Lead for this form.
- **Ad source:** UTMs, fbclid and `p` are kept for the whole visit (sessionStorage), so they still reach the form if the visitor reloads.

| When | Meta event | GA4 / dataLayer |
|---|---|---|
| Page load | PageView (unless GTM loads the pixel) | page_view |
| Pop-up opens (20 s or exit intent) | planb_popup_open {persona} | planb_popup_open |
| Form submitted (Jotform `submission-completed` message) | jotform_submit {form, persona, ad} + eventID | generate_lead |

The Meta campaign optimises on `jotform_submit`, so that event must fire. Test: open the live page with `?p=exit&utm_content=test`, submit the form once, and check Events Manager > Test events shows PageView and jotform_submit.

## 3. Optional
- `YOUTUBE_ID`: the VSL's YouTube ID once it's ready; empty hides the video block.

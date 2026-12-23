> **This is the version to use for millionairemigrant.com/plan-b.** Copy `app/plan-b/` into the site's `app/` folder. The older static page in `../plan-b/` is superseded; don't deploy it.

# Plan B Map page for the MM Next.js site (millionairemigrant.com/plan-b)

Built to match the live site as it runs today (checked 21 Dec 2026): Next.js 16.1 App Router, TypeScript,
Tailwind v4 with the site's own colour tokens (`accent-dark-gold`, `background-black`, `text-dark-secondary`…),
`font-iowan` headings, `section-title`, and GTM loaded site-wide by `<GoogleTagManager gtmId="GTM-5NJLPJWZ" />`.
Build and lint pass on Next 16.1.6 / React 19.

## 1. Drop in
Copy `app/plan-b/` into the repo's `app/` folder (or `src/app/` if the repo uses `src`). No new packages,
no imports from the rest of the codebase, nothing else changes.

```
app/plan-b/page.tsx                      server: metadata (noindex, persona title), reads ?p= and UTMs
app/plan-b/_components/plan-b-landing.tsx  the page (client)
app/plan-b/_components/plan-b-jotform.tsx  Jotform iframe, same pattern as the site's JotformEmbed
app/plan-b/_lib/personas.ts              9 persona headlines + the Jotform answer each one prefills
app/plan-b/_lib/tracking.ts              every event (see 3)
app/plan-b/_lib/ad-params.ts             keeps UTMs / fbclid / p for the visit
```

## 2. Two settings on the site
- **Welcome pop-up:** add `/plan-b` to the welcome pop-up's *hidden paths* in Sanity, or visitors get two pop-ups.
- **Header/footer:** the page renders inside the root layout, so the site header, footer and WhatsApp button show.
  The page is laid out to work with them (sticky bar leaves room for WhatsApp). For a menu-free ad page,
  move the header/footer into a route group layout; optional.
- If the site has a Content-Security-Policy, allow `form.jotform.com` in `frame-src`.

## 3. Tracking
The page loads **no pixel and no gtag of its own**. Everything goes through GTM-5NJLPJWZ, which loads the MM Meta
pixel 1057799943625685, GA4 G-TE8Z7G4G1Y, Google Ads and Clarity. So consent handling and PageView stay as on the
rest of the site and nothing is counted twice.

`jotform_submit` is sent with the same three calls as the site's own Jotform component
(`rbly.track("form_submitted")`, `dataLayer {event:"jotform_submit", formId}`, `fbq("trackCustom","jotform_submit",{form_id})`),
so existing GTM triggers on `jotform_submit` and the Meta optimisation keep working. Plan B only adds parameters.

| Event | When | dataLayer (GTM / GA4) | Meta custom event |
|---|---|---|---|
| PageView | page load | GTM, as site-wide | GTM, as site-wide |
| `planb_view` | once per load | persona, ad | – |
| `planb_form_start` | first click into either form | persona, form_place | yes |
| `planb_popup_open` | pop-up opens | persona, trigger (timer / exit_intent / cta), button | yes |
| `planb_popup_close` | pop-up closed | persona | – |
| `planb_cta_click` | any "Get my Plan B Map" button | persona, button (map / faq / sticky) | – |
| `planb_faq_open` | a question opened | persona, question | – |
| `planb_video_play` | VSL play (only once `YOUTUBE_ID` is set) | persona | – |
| `jotform_submit` | form submitted (once, even with two embeds) | formId, form=planb, persona, form_place, ad | yes: form_id, form, persona, form_place, ad |

`ad` = utm_content. `persona` = ?p= (exit, saas, ecom, retire, property, wealth, expat, creator, remote) or `none`.

**GTM (~5 min):** GA4 Event tag with event name `{{Event}}`, trigger *Custom Event*, regex `^planb_`,
parameters persona, ad, form_place, trigger, button, question (Data Layer Variables). Publish.
`jotform_submit` already has its tags.

**Form prefill:** the Jotform URL gets utm_*, fbclid, p, `whatBest` (persona answer) and `form_place` (hero / popup).

## 4. Test after deploy
1. Open `https://www.millionairemigrant.com/plan-b?p=exit&utm_content=test` with GTM Preview on.
2. Headline reads "Plan your exit before you sign"; the form's first answer is preselected.
3. Click into the form → `planb_form_start`. Click a CTA → `planb_popup_open`. Submit once → one `jotform_submit`.
4. Meta Events Manager > Test events shows PageView, planb_form_start, planb_popup_open, jotform_submit.

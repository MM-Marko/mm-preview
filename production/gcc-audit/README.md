# GCC audit page: what's needed (about 30 to 45 minutes)

> **Use the Next.js version instead: [`../gcc-audit-next`](../gcc-audit-next).** Same page and tracking. This static copy is kept only as a reference.

Publish this folder as a static page at **savoryandpartners.com/gcc-audit** (index.html, logo.png, report-cover.jpg, GCC-Mobility-Risk-Audit-2026.pdf). No site menu; `noindex` is already set.

## 1. The Salesforce form
- Put S&P's Salesforce Marketing Form inside `<div id="sfForm">` (bottom of the page, inside `#sfParking`). The page moves that div into the self-check at the last step, so the form must live inside it.
- Visible fields: First name, Last name, Email, Mobile (WhatsApp, with country code). Button text: **Show my score**.
- Keep the usual hidden fields the site already fills (gclid__c, utm_*__c, event_id).
- Add these hidden fields (Tom creates them in Salesforce; names can change, then update `CONFIG.FIELDS` at the top of index.html):
  `gcc_summary__c` (long text), `gcc_risk_score__c`, `gcc_lead_grade__c`, `gcc_answers__c`, `gcc_passport__c`, `gcc_residence__c`, `gcc_family__c`, `gcc_budget__c`, `gcc_timeline__c`, `gcc_persona__c`.
  If Tom can't add fields today: map only `gcc_summary__c` to the Lead's Description field. It carries everything in one line.
- The page writes the hidden values just before submit, by the field's HTML `name` (or id).
- Set `SF_FORM_READY: true` in CONFIG once the form is in. While false, a red preview form shows instead.

## 2. Success signal
- The page listens for the site's existing dataLayer push `hubspot-form-success` (form_provider salesforce) and then shows the score. If that push doesn't fire on this page, call `window.gccAuditDone()` from the form's success handler instead.
- The form must not redirect away on success, or the score never shows.

## 3. Tracking (already built in, about 5 minutes to check)
All tracking settings are in `CONFIG` at the top of index.html.

- **Runs only on the live site.** Tracking switches on only when the page is served from `savoryandpartners.com` or `www.savoryandpartners.com` (`CONFIG.LIVE_HOSTS`). On any other host (preview, staging, localhost) nothing is sent. To test tracking on staging, add `?track=1` to the URL.
- **Pixel:** S&P's Pixel `390803777935080`. Keep the site's GTM container on the page.
  - If GTM already loads S&P's Pixel on this page, set `PIXEL_LOADED_BY_GTM: true`. The page then skips its own pixel code and PageView, so nothing is counted twice, and still sends its own events.
  - Either way, every page event uses `trackSingle` / `trackSingleCustom` to S&P's pixel only, even if GTM loads other pixels.
- **Standard Lead:** `SEND_STANDARD_LEAD` is off by default. If GTM already fires Lead when the Salesforce form succeeds (the `hubspot-form-success` push), leave it off, or each lead counts twice. If GTM doesn't, set it to true.
- **Ad source into Salesforce:** UTMs and fbclid from the ad link are kept for the whole visit (sessionStorage) and written to `gcc_utm_source__c`, `gcc_utm_medium__c`, `gcc_utm_campaign__c`, `gcc_utm_content__c`, `gcc_fbclid__c`. They're also in `gcc_summary__c`. If the form's existing `utm_*__c` fields are already filled by the site, those five can be skipped: delete them from `CONFIG.FIELDS`.
- **Events sent** (all custom events carry useful parameters):

| When | Meta event | GA4 (dataLayer) |
|---|---|---|
| Page load | PageView (unless GTM loads the pixel) | page_view via GTM |
| First answer | gcc_quiz_start {persona} | gcc_quiz_start |
| Pop-up opens (15 s or exit intent) | gcc_popup_open | |
| Reaches the form | gcc_quiz_gate {risk_score} | gcc_quiz_gate |
| Form submitted, score shown | gcc_audit_submit {lead_score, risk_score, persona, ad} + eventID | generate_lead |
| Same, grade A or B | gcc_audit_qualified + eventID | |
| WhatsApp button | gcc_whatsapp_click {lead_score} | whatsapp_click |
| Call button (result or header) | gcc_call_click | phone_call_click |
| PDF download | gcc_report_download | file_download |
| Scroll 50% / 90% | gcc_scroll_50 / gcc_scroll_90 | |

- **Event names start with gcc_ on purpose.** The site's own code already sends `salesforce_form_submission`, `whatsapp_click` and `phone_call_click` to S&P's pixel site-wide. Those keep working on this page as usual and still count in the existing "Lead | Salesforce form" and "Contact | …" conversions. Using new names means this page never sends a second copy of them.
- **eventID** is set on the submit events, so a server-side (Conversions API) copy can be deduplicated later if S&P adds one.

## 4. Test before ads go live (10 minutes)
1. Open savoryandpartners.com/gcc-audit?utm_source=meta&utm_campaign=sp-gcc-audit&utm_content=test with the Meta Pixel Helper extension, or Events Manager → S&P's Pixel → Test events.
2. Check PageView appears once (not twice).
3. Do the self-check, submit the real form with a test name. You should see gcc_quiz_start, gcc_quiz_gate, gcc_audit_submit and the score page.
4. Check the Salesforce Lead has the gcc_* fields (or the Description line) with utm_content = test.
5. Tap WhatsApp: gcc_whatsapp_click appears (and the site's own whatsapp_click, if its code covers this page).

## 5. In Meta (Marko)
Nothing to create. S&P's ad sets optimise straight on a pixel custom event sent from code (AdSet_WhatsAppClick_GCC_EN uses `whatsapp_click`), and the GCC ad sets work the same way: in each ad set choose Conversion location Website, dataset S&P's Pixel, conversion event **gcc_audit_submit**. It shows in that list once it has fired at least once on the live page, so do the test in step 4 first.

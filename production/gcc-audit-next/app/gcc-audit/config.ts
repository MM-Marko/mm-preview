// All settings for the GCC audit page. Same values and meaning as the CONFIG block in the static version.
export const CONFIG = {
  PIXEL_ID: "390803777935080",      // S&P's Meta pixel (dataset "S&P's Pixel")
  // Tracking only runs on these hosts, so preview copies and test servers never send data.
  // To test on a staging host, open the page with ?track=1.
  LIVE_HOSTS: ["savoryandpartners.com", "www.savoryandpartners.com"],
  // true if the site's GTM already loads S&P's pixel on this page: the page then skips its own
  // pixel code and PageView (no duplicates) but still sends its events to the same pixel.
  PIXEL_LOADED_BY_GTM: false,
  GA4_ID: "",                       // leave "" when the site's GTM loads GA4
  WHATSAPP: "9718007879",           // same number as in the PDF
  PHONE: "+97144301717",            // Dubai office, as in the PDF
  PDF_URL: "/gcc-audit/GCC-Mobility-Risk-Audit-2026.pdf",
  POPUP_SECONDS: 15,
  // Salesforce form: Nayan puts S&P's Marketing Form inside <div id="sfForm"> and sets this to true.
  // While false, a red PREVIEW form stands in so the page can be tested end to end.
  SF_FORM_READY: false,
  // Also send Meta's standard Lead event on submit. Leave false if the site's GTM already sends Lead
  // when the Salesforce form succeeds (otherwise leads are counted twice).
  SEND_STANDARD_LEAD: false,
  // Hidden fields on the Salesforce form, by their HTML name. The page writes these before submit.
  FIELDS: {
    summary:   "gcc_summary__c",     // one line with everything; fallback if only a Description field exists
    score:     "gcc_risk_score__c",
    grade:     "gcc_lead_grade__c",
    answers:   "gcc_answers__c",
    passport:  "gcc_passport__c",
    residence: "gcc_residence__c",
    family:    "gcc_family__c",
    budget:    "gcc_budget__c",
    timeline:  "gcc_timeline__c",
    persona:   "gcc_persona__c",
    utm_source:   "gcc_utm_source__c",    // ad source (all five can be left out if the form already has UTM fields)
    utm_medium:   "gcc_utm_medium__c",
    utm_campaign: "gcc_utm_campaign__c",
    utm_content:  "gcc_utm_content__c",  // = the ad name, e.g. travel-question
    fbclid:       "gcc_fbclid__c"
  }
};
export type Config = typeof CONFIG;

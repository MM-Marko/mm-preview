// Self-check logic, ported 1:1 from the static page. Runs once in the browser (see GccAudit.tsx).
import { CONFIG } from "./config";
import { TRACK, px, pxStd, SRC, gtag } from "./tracking";

export function initAudit() {

  var q = new URLSearchParams(location.search);
  var persona = (q.get("p") || "").toLowerCase();

  /* ---------- persona headlines ---------- */
  var P = {
    sponsor:  {h:"Your Career Is in the Gulf. Is Your Plan B Ready?", s:"When your family's residence comes through one employer, a second residence keeps your options open through any career move. Two minutes, 7 yes/no questions."},
    renewal:  {h:"Built Your Life in the Gulf? Give It a Second Base", s:"Many long-term residents and Golden Visa holders add a second residence or citizenship, so their family always has a second option. See where you stand in 2 minutes."},
    kids:     {h:"A Child on Your Sponsorship Turns 18 Soon?", s:"As your children approach 18 and university, the residence and passport they hold start to shape their choices. Plan it early and they'll have more of them."},
    travel:   {h:"Your Life Is in the Gulf. Your Visa Queue Isn't.", s:"UK, Schengen and US visas depend on the passport you hold, wherever you live. See your score, and which second passports remove the queue."},
    founder:  {h:"You Diversify Your Business. Do the Same for Your Family.", s:"Company, visa, property and accounts in one jurisdiction is a single base. A second residence or citizenship gives your family and your structure a second one. See your score in 2 minutes."},
    wealth:   {h:"Diversified Assets. One Jurisdiction.", s:"Property, a company, several currencies, all in one place. Holding part of it in a second jurisdiction is standard wealth planning. Take the 2-minute self-check."}
  };
  if (P[persona]) { document.getElementById("headline").textContent = P[persona].h; document.getElementById("subline").textContent = P[persona].s; }

  /* ---------- questions ---------- */
  var Q7 = [
    "Is the Gulf the only place where your whole family has the right to live?",
    "Does your residence visa depend on one employer, sponsor or company?",
    "Does your long-term stay depend on renewing a permit rather than a permanent right?",
    "Will a child on your sponsorship turn 18, or start university or a first job, in the next five years?",
    "Does anyone in your family need a visa for the UK, the Schengen area or the US?",
    "Would it take more than three months to free up the money to relocate your family?",
    "Are most of your bank accounts, property and company assets in one country?"
  ];
  var COUNTRIES = "Afghanistan,Algeria,Australia,Bahrain,Bangladesh,Canada,China,Egypt,France,Germany,Ghana,India,Indonesia,Iran,Iraq,Ireland,Italy,Jordan,Kenya,Kuwait,Lebanon,Libya,Malaysia,Morocco,Nepal,Netherlands,Nigeria,Oman,Pakistan,Palestine,Philippines,Qatar,Russia,Saudi Arabia,South Africa,Sri Lanka,Sudan,Syria,Tunisia,Turkey,Ukraine,United Arab Emirates,United Kingdom,United States,Yemen".split(",");
  var EXTRA = [
    {k:"passport", t:"Your score is almost ready. Which passport do you travel on?", type:"country"},
    {k:"residence", t:"Where do you live now?", o:["UAE","Saudi Arabia","Qatar","Kuwait","Bahrain","Oman","Other"]},
    {k:"family", t:"Who would a second option need to cover?", o:["Just me","Me and my spouse","My family with children"]},
    {k:"budget", t:"If a route fits, roughly how much could you put into it?", o:["Under US$100k","US$100k to 250k","US$250k to 1M","Over US$1M"], note:"Second residency starts from about US$100k and second citizenship from about US$200k, plus fees. This keeps your results to routes you can use."},
    {k:"timeline", t:"When would you want a second option in place?", o:["Within 6 months","6 to 12 months","1 to 2 years","Just exploring"]}
  ];
  var TOTAL = Q7.length + EXTRA.length;
  var S = {ans:[], step:0};
  var stepEl = document.getElementById("qStep"), countEl = document.getElementById("qCount"), barEl = document.getElementById("qBar");
  var startedQuiz = false;

  function esc(x){ return String(x).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function progress(i){ countEl.textContent = Math.min(i+1, TOTAL) + " / " + TOTAL; barEl.style.width = Math.round(i / TOTAL * 100) + "%"; }

  function render(){
    var i = S.step, h = "";
    progress(i);
    if (i < Q7.length) {
      h = '<p class="qn">Question ' + (i+1) + ' of 7</p><p class="qt">' + Q7[i] + '</p><div class="opts two"><button class="opt" data-v="Yes">Yes</button><button class="opt" data-v="No">No</button></div>';
    } else if (i < TOTAL) {
      var e = EXTRA[i - Q7.length];
      h = '<p class="qn">About you</p><p class="qt">' + e.t + '</p>';
      if (e.type === "country") {
        h += '<input type="text" id="cIn" list="cList" placeholder="Start typing a country" autocomplete="off"><datalist id="cList">' + COUNTRIES.map(function(c){return '<option value="'+c+'">';}).join("") + '</datalist><button class="cta next" id="cNext">Next</button>';
      } else {
        h += '<div class="opts">' + e.o.map(function(o){ return '<button class="opt" data-v="'+esc(o)+'">'+esc(o)+'</button>'; }).join("") + '</div>';
      }
      if (e.note) h += '<p class="note">' + e.note + '</p>';
    } else {
      return gate();
    }
    if (i > 0) h += '<button class="back" id="qBack">← Back</button>';
    stepEl.innerHTML = h;
    stepEl.querySelectorAll(".opt").forEach(function(b){ b.onclick = function(){ answer(b.getAttribute("data-v")); }; });
    var cn = document.getElementById("cNext");
    if (cn) { var ci = document.getElementById("cIn"); cn.onclick = function(){ if (ci.value.trim().length > 1) answer(ci.value.trim()); else ci.focus(); }; ci.onkeydown = function(ev){ if (ev.key === "Enter") cn.click(); }; }
    var bk = document.getElementById("qBack"); if (bk) bk.onclick = function(){ S.step--; render(); };
  }
  function answer(v){
    if (!startedQuiz) { startedQuiz = true; px('gcc_quiz_start', {persona: persona || 'none'}); gtag('event','gcc_quiz_start'); }
    if (S.step < Q7.length) S.ans[S.step] = v; else S[EXTRA[S.step - Q7.length].k] = v;
    S.step++; render();
  }

  function score(){ return S.ans.filter(function(a){ return a === "Yes"; }).length; }
  function grade(){
    var sc = score();
    if (S.budget === "Under US$100k") return "C";
    var big = (S.budget === "US$250k to 1M" || S.budget === "Over US$1M");
    var soon = (S.timeline === "Within 6 months" || S.timeline === "6 to 12 months");
    return (big && soon && sc >= 2) ? "A" : "B";
  }
  function level(sc){ return sc <= 1 ? "Low" : (sc <= 4 ? "Medium" : "High"); }

  /* ---------- gate: the Salesforce form ---------- */
  function setField(name, val){
    var box = document.getElementById("sfForm");
    var el = box.querySelector('[name="' + name + '"]') || box.querySelector('#' + CSS.escape(name));
    if (el) el.value = val;
  }
  function fillHidden(){
    var sc = score(), gr = grade(), F = CONFIG.FIELDS;
    var answers = S.ans.map(function(a,i){ return (i+1) + (a === "Yes" ? "Y" : "N"); }).join(" ");
    setField(F.score, sc); setField(F.grade, gr); setField(F.answers, answers);
    setField(F.passport, S.passport || ""); setField(F.residence, S.residence || ""); setField(F.family, S.family || "");
    setField(F.budget, S.budget || ""); setField(F.timeline, S.timeline || ""); setField(F.persona, persona || "");
    ["utm_source","utm_medium","utm_campaign","utm_content","fbclid"].forEach(function(k){ if (F[k]) setField(F[k], SRC[k] || ""); });
    setField(F.summary, "GCC audit | grade " + gr + " | score " + sc + "/7 (" + level(sc) + ") | " + answers + " | passport " + S.passport + " | lives " + S.residence + " | " + S.family + " | budget " + S.budget + " | " + S.timeline + " | ad " + (SRC.utm_content || "none") + " | source " + (SRC.utm_source || "direct") + "/" + (SRC.utm_campaign || "-"));
  }
  function gate(){
    progress(TOTAL);
    barEl.style.width = "100%";
    countEl.textContent = "Last step";
    stepEl.innerHTML = '<div class="gate"><div class="locked"><b>' + score() + '/7</b><span>Your score is ready. Add your details to see it and get the full report.</span></div><div id="sfSlot"></div><button class="back" id="qBack">← Back</button></div>';
    var form = document.getElementById("sfForm");
    document.getElementById("sfSlot").appendChild(form);
    if (!CONFIG.SF_FORM_READY && !form.querySelector("form")) previewForm(form);
    fillHidden();
    // Keep the hidden fields current right before any submit
    form.addEventListener("submit", fillHidden, true);
    form.addEventListener("click", function(e){ if (e.target.closest('button,input[type=submit]')) fillHidden(); }, true);
    document.getElementById("qBack").onclick = function(){ document.getElementById("sfParking").appendChild(form); S.step--; render(); };
    px('gcc_quiz_gate', {risk_score: score()}); gtag('event','gcc_quiz_gate');
  }
  function previewForm(box){
    box.innerHTML = '<div class="preview"><p class="warn">PREVIEW FORM: Nayan replaces this with the Salesforce form</p><input placeholder="Full name"><input placeholder="Email"><input placeholder="WhatsApp number"><button class="cta next" id="pvSubmit">Show my score</button></div>';
    document.getElementById("pvSubmit").onclick = function(){ window.gccAuditDone(); };
  }

  /* ---------- success: listen for the site's existing Salesforce form event ---------- */
  var done = false;
  window.gccAuditDone = function(){
    if (done) return; done = true;
    showResult();
  };
  var origPush = window.dataLayer.push;
  window.dataLayer.push = function(){
    for (var i = 0; i < arguments.length; i++) {
      var ev = arguments[i];
      if (ev && (ev.event === "hubspot-form-success" || ev.event === "salesforce_form_submission" || ev.event === "sf_form_success")) {
        var box = document.getElementById("sfForm");
        if (box && box.closest("#sfSlot")) setTimeout(window.gccAuditDone, 0);
      }
    }
    return origPush.apply(window.dataLayer, arguments);
  };

  function showResult(){
    var sc = score(), gr = grade(), lv = level(sc), sid = "gcc-" + Date.now();
    closeModal();
    document.getElementById("landing").style.display = "none";
    document.getElementById("sticky").classList.remove("show");
    document.getElementById("result").style.display = "block";
    window.scrollTo(0,0);
    document.getElementById("rScore").textContent = sc;
    document.getElementById("rLevel").textContent = lv + " risk";
    document.getElementById("rText").textContent = {
      Low: "Well diversified. Review once a year, and again whenever your job, sponsor or family situation changes.",
      Medium: "A few gaps. Each one is easier to close now, while nothing is forcing your hand.",
      High: "Several of your family's plans rest on one country. Adding a second option early gives you the most routes and the best terms."
    }[lv];
    var wa = "https://wa.me/" + CONFIG.WHATSAPP + "?text=" + encodeURIComponent("Hi, I just did the GCC Mobility Risk self-check (score " + sc + "/7, grade " + gr + "). I'd like to speak to an adviser.");
    var h = "";
    if (gr === "A" || gr === "B") {
      h += '<a class="cta" id="callBtn" href="tel:' + CONFIG.PHONE + '">Call an adviser now</a>';
      h += '<a class="cta wa" id="waBtn" href="' + wa + '" target="_blank" rel="noopener">WhatsApp an adviser</a>';
      h += '<a class="cta ghost" id="pdfBtn" href="' + CONFIG.PDF_URL + '" target="_blank" rel="noopener">Download the full report</a>';
    } else {
      h += '<a class="cta" id="pdfBtn" href="' + CONFIG.PDF_URL + '" target="_blank" rel="noopener">Download the full report</a>';
      h += '<a class="cta ghost" id="waBtn" href="' + wa + '" target="_blank" rel="noopener">Ask an adviser on WhatsApp</a>';
      h += '<a class="cta ghost" id="callBtn" href="tel:' + CONFIG.PHONE + '">Call us</a>';
    }
    document.getElementById("rActions").innerHTML = h;
    document.getElementById("rNote").textContent = (gr === "A" || gr === "B") ? "An adviser has your answers and will call you shortly. Prefer to talk now? Call or WhatsApp us." : "";
    var R = [
      ["One home base","If your family's only right of residence is in one country, a second option gives you choice whenever you need it: for study, work, health or family."],
      ["One sponsor","When your visa comes through one employer or company, your family's plans follow that one relationship. A second residence keeps options open through any career move."],
      ["Renewable status","Most residence routes, here and abroad, are renewable permits. A permanent residence or second citizenship elsewhere adds a status that never needs renewing."],
      ["Your children's next step","As children turn 18 or leave for university, their own residence and passport start to shape their choices. Planning early gives them more of them."],
      ["Visa queues","UK, Schengen and US visas depend on the passport you hold, wherever you live. The right second passport removes the appointments and paperwork."],
      ["Funds you can reach","Property and business assets take time to sell or refinance anywhere. Keeping part of your wealth reachable in a second jurisdiction gives you flexibility."],
      ["One jurisdiction","Accounts, property and companies in one place follow one set of rules and one market. Spreading them is standard wealth planning."]
    ];
    var out = "";
    R.forEach(function(r,i){ if (S.ans[i] === "Yes") out += '<div class="card" style="background:rgba(255,255,255,.04);border-left-color:var(--gold);color:#fff"><span class="n" style="color:var(--gold)">Your "yes" on question ' + (i+1) + '</span><b>' + r[0] + '</b><p style="color:#d6dde6">' + r[1] + '</p></div>'; });
    if (out) document.getElementById("rRisks").innerHTML = '<h2>What your answers mean</h2>' + out;

    var ev = {lead_score: gr, risk_score: sc, persona: persona || 'none', ad: SRC.utm_content || 'none'};
    px('gcc_audit_submit', ev, {eventID: sid});
    if (gr === "A" || gr === "B") px('gcc_audit_qualified', ev, {eventID: sid + "-q"});
    if (CONFIG.SEND_STANDARD_LEAD) pxStd('Lead', {content_name: 'gcc_audit', content_category: 'grade_' + gr}, {eventID: sid + "-lead"});
    gtag('event', 'generate_lead', {form_name: 'gcc_audit', lead_score: gr, risk_score: sc});
    document.getElementById("rActions").addEventListener("click", function(e){
      var t = e.target.closest("a"); if (!t) return;
      if (t.id === "waBtn") { px('gcc_whatsapp_click', {lead_score: gr}); gtag('event','whatsapp_click',{form_name:'gcc_audit'}); }
      if (t.id === "callBtn") { px('gcc_call_click', {lead_score: gr}); gtag('event','phone_call_click',{form_name:'gcc_audit'}); }
      if (t.id === "pdfBtn") { px('gcc_report_download', {lead_score: gr}); gtag('event','file_download',{file_name:'gcc-audit-pdf'}); }
    });
  }

  /* ---------- pop-up and sticky button (the self-check moves into the pop-up and back) ---------- */
  var modal = document.getElementById("modal"), quiz = document.getElementById("quiz"), home = document.getElementById("quizHome"), shown = false;
  function openModal(){ if (done) return; document.getElementById("modalBody").appendChild(quiz); modal.classList.add("open"); shown = true; px('gcc_popup_open'); }
  function closeModal(){ if (!modal.classList.contains("open")) return; home.appendChild(quiz); modal.classList.remove("open"); }
  document.getElementById("closeModal").onclick = closeModal;
  modal.addEventListener("click", function(e){ if (e.target === modal) closeModal(); });
  document.querySelectorAll("[data-open]").forEach(function(b){ b.addEventListener("click", function(e){ e.preventDefault(); if (window.innerWidth > 860) { document.getElementById("formTop").scrollIntoView({behavior:"smooth"}); } else { openModal(); } }); });
  setTimeout(function(){ if (!startedQuiz && !shown) openModal(); }, CONFIG.POPUP_SECONDS * 1000);
  document.addEventListener("mouseout", function(e){ if (!e.relatedTarget && e.clientY < 10 && !shown && !done) openModal(); });
  var sticky = document.getElementById("sticky");
  new IntersectionObserver(function(es){ es.forEach(function(en){ sticky.classList.toggle("show", !en.isIntersecting && !done); }); }).observe(document.getElementById("formTop"));

  render();

  // header call click + scroll depth
document.getElementById("hdrCall").addEventListener("click", function(){ px('gcc_call_click', {place: 'header'}); gtag('event','phone_call_click',{form_name:'gcc_audit',place:'header'}); });
var scrolled = {};
function onScroll(){ var p = (scrollY + innerHeight) / document.body.scrollHeight; [50, 90].forEach(function(t){ if (p * 100 >= t && !scrolled[t]) { scrolled[t] = 1; px('gcc_scroll_' + t); } }); }
window.addEventListener("scroll", onScroll, {passive: true});
  // cleanup when the page unmounts (client-side navigation)
  return function(){ window.removeEventListener("scroll", onScroll); window.dataLayer.push = origPush; };

}

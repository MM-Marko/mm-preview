"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import PlanBJotform from "./plan-b-jotform";
import { DEFAULT_HEADLINE, DEFAULT_SUBLINE, getPersona } from "../_lib/personas";
import { readAdParams, saveAdParams, type AdParams } from "../_lib/ad-params";
import { PLANB_FORM_ID, planbEvents, type FormPlace, type PopupTrigger } from "../_lib/tracking";

const POPUP_SECONDS = 20;
/** VSL's YouTube ID once it's ready; "" hides the video block. */
const YOUTUBE_ID = "";

const btnGold =
  "inline-flex cursor-pointer font-public-sans items-center justify-center gap-2 whitespace-nowrap rounded-xs text-base font-medium transition-all duration-300 ease-linear outline-none px-6 py-4 bg-accent-dark-gold hover:bg-accent-light-gold text-text-dark-primary";

const noopSubscribe = () => () => {};

function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-360 px-4 md:px-6 lg:px-10 xl:px-12 ${className}`}>{children}</div>;
}

const FAQS = [
  {
    q: "Is this a sales call?",
    a: "Partly, and we'll be upfront about it. You get your Plan B Map either way. If you want help to carry it out, we'll explain the Blueprint at the end.",
  },
  {
    q: "Who will I talk to?",
    a: "A member of our advisory team who works with people in your situation every week.",
  },
  { q: "What if no route fits me?", a: "We'll tell you, and what would need to change for one to fit." },
  {
    q: "Why do you ask about money and budget?",
    a: "Every residency and passport route has a minimum cost. Knowing your range means we only spend your 30 minutes on routes you can actually use.",
  },
];

export default function PlanBLanding({ initialParams }: { initialParams: AdParams }) {
  // Server renders with the URL's params; in the browser, gaps are filled from earlier in the visit
  // (same useSyncExternalStore pattern the site's JotformEmbed uses for location.search).
  const paramsJson = useSyncExternalStore(
    noopSubscribe,
    () => JSON.stringify(readAdParams(initialParams)),
    () => JSON.stringify(initialParams),
  );
  const params = useMemo(() => JSON.parse(paramsJson) as AdParams, [paramsJson]);
  useEffect(() => saveAdParams(initialParams), [initialParams]);

  const persona = useMemo(() => getPersona(params.p), [params.p]);
  const personaKey = persona?.key ?? "none";
  const ad = params.utm_content ?? "none";

  const heroRef = useRef<HTMLIFrameElement | null>(null);
  const modalRef = useRef<HTMLIFrameElement | null>(null);
  const formStarted = useRef(false);
  const submitted = useRef(false);
  const popupShown = useRef(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalLoaded, setModalLoaded] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);
  const [done, setDone] = useState(false);
  const formBoxRef = useRef<HTMLDivElement | null>(null);

  const formSrc = useCallback(
    (place: FormPlace) => {
      const q = new URLSearchParams();
      (["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"] as const).forEach(
        (k) => params[k] && q.set(k, params[k]!),
      );
      if (persona) {
        q.set("p", persona.key);
        q.set("whatBest", persona.formAnswer);
      }
      q.set("form_place", place);
      return `https://form.jotform.com/${PLANB_FORM_ID}?${q.toString()}`;
    },
    [params, persona],
  );
  const heroSrc = useMemo(() => formSrc("hero"), [formSrc]);

  // planb_view: once, after stored params are merged
  const viewSent = useRef(false);
  useEffect(() => {
    if (viewSent.current) return;
    viewSent.current = true;
    planbEvents.view({ persona: personaKey, ad });
  }, [personaKey, ad]);

  // Keep the persona in the tab title when it came from storage, not the URL
  useEffect(() => {
    if (persona) document.title = `${persona.headline} | Millionaire Migrant`;
  }, [persona]);

  const openModal = useCallback(
    (trigger: PopupTrigger, button?: string) => {
      if (submitted.current) return;
      setModalLoaded(true);
      setModalOpen(true);
      popupShown.current = true;
      planbEvents.popupOpen({ persona: personaKey, trigger, button });
    },
    [personaKey],
  );

  const closeModal = useCallback(() => {
    setModalOpen(false);
    planbEvents.popupClose({ persona: personaKey });
  }, [personaKey]);

  const onCta = (button: string) => {
    planbEvents.ctaClick({ persona: personaKey, button });
    openModal("cta", button);
  };

  // Timer + exit intent, but never on someone already filling in the hero form
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!formStarted.current && !popupShown.current) openModal("timer");
    }, POPUP_SECONDS * 1000);
    const onMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget && e.clientY < 10 && !formStarted.current && !popupShown.current) openModal("exit_intent");
    };
    document.addEventListener("mouseout", onMouseOut);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mouseout", onMouseOut);
    };
  }, [openModal]);

  // Form start: focus moves into one of the iframes (window blurs)
  useEffect(() => {
    const onBlur = () =>
      setTimeout(() => {
        if (formStarted.current) return;
        const el = document.activeElement;
        const place: FormPlace | null =
          el === heroRef.current ? "hero" : el === modalRef.current ? "popup" : null;
        if (!place) return;
        formStarted.current = true;
        planbEvents.formStart({ persona: personaKey, form_place: place });
      }, 0);
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [personaKey]);

  // Submission: one listener for both embeds (same rules as the site's JotformEmbed)
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!e.origin.endsWith("jotform.com")) return;
      const d = e.data as unknown;
      const isDone =
        (typeof d === "object" &&
          d !== null &&
          (d as { action?: string }).action === "submission-completed" &&
          (d as { formID?: string }).formID === PLANB_FORM_ID) ||
        (typeof d === "string" && d.includes("submission-completed") && d.includes(PLANB_FORM_ID));
      if (!isDone || submitted.current) return;
      submitted.current = true;
      setDone(true);
      const place: FormPlace = e.source === modalRef.current?.contentWindow ? "popup" : "hero";
      planbEvents.submit({ persona: personaKey, form_place: place, ad });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [personaKey, ad]);

  // Sticky button once the hero form scrolls out of view
  useEffect(() => {
    const el = formBoxRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => setHeroVisible(en.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Popup: Escape closes, page doesn't scroll behind it
  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeModal();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [modalOpen, closeModal]);

  const [videoOn, setVideoOn] = useState(false);

  return (
    <main className="font-public-sans bg-background-white text-text-dark-primary">
      {/* Hero */}
      <section className="bg-background-black text-text-light-primary py-10 lg:py-16">
        <Container className="grid items-start gap-10 lg:grid-cols-[1.05fr_.95fr]">
          <div>
            <p className="text-accent-accent-gold mb-3 text-sm font-semibold tracking-widest uppercase">
              Free 30-minute call
            </p>
            <h1 className="font-iowan mb-5 text-4xl leading-tight font-normal md:text-5xl lg:text-6xl">
              {persona?.headline ?? DEFAULT_HEADLINE}
            </h1>
            <p className="text-text-light-secondary mb-6 max-w-xl text-lg">{persona?.subline ?? DEFAULT_SUBLINE}</p>
            <ul className="mb-6 space-y-2">
              {[
                "Where to live, and what it means for your tax",
                "Which residency or passport routes fit you, with rough cost and timeline",
                "Where your money and business should sit",
              ].map((t) => (
                <li key={t} className="flex gap-3">
                  <span className="text-accent-accent-gold font-bold">✓</span>
                  {t}
                </li>
              ))}
            </ul>
            {YOUTUBE_ID && (
              <div className="bg-background-charcoal aspect-video overflow-hidden rounded-xs">
                {videoOn ? (
                  <iframe
                    className="size-full border-none"
                    src={`https://www.youtube-nocookie.com/embed/${YOUTUBE_ID}?rel=0&autoplay=1`}
                    title="Jeremy Savory"
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <button
                    type="button"
                    className="group relative size-full cursor-pointer"
                    onClick={() => {
                      setVideoOn(true);
                      planbEvents.videoPlay({ persona: personaKey });
                    }}
                    aria-label="Play video"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://i.ytimg.com/vi/${YOUTUBE_ID}/hqdefault.jpg`}
                      alt=""
                      className="size-full object-cover opacity-80 group-hover:opacity-100"
                    />
                    <span className="bg-accent-dark-gold absolute inset-0 m-auto flex size-16 items-center justify-center rounded-full text-2xl">
                      ▶
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div
            id="plan-b-form"
            ref={formBoxRef}
            className="bg-background-white text-text-dark-primary scroll-mt-28 overflow-hidden rounded-xs shadow-2xl"
          >
            <div className="bg-accent-dark-gold px-5 py-3 font-semibold">
              Get your free Plan B Map: 6 quick questions
            </div>
            <PlanBJotform formId={PLANB_FORM_ID} src={heroSrc} title="Plan B Map form" iframeRef={heroRef} />
          </div>
        </Container>
      </section>

      {/* How it works */}
      <section className="bg-background-light-gray py-14 lg:py-20">
        <Container>
          <h2 className="section-title mb-10">How it works</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              ["1", "Answer 6 questions", "Two minutes. It tells us where you are and where you want to be."],
              ["2", "Pick a time", "Choose a 30-minute slot that suits you. Most people talk to us within 3 days."],
              [
                "3",
                "Get your Map",
                "We walk you through your options on the call and send your one-page Plan B Map the same day.",
              ],
            ].map(([n, t, d]) => (
              <div key={n} className="bg-background-white rounded-xs p-6">
                <span className="font-iowan text-accent-dark-gold mb-2 block text-4xl">{n}</span>
                <b className="mb-2 block text-lg">{t}</b>
                <p className="text-text-dark-secondary">{d}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Sample map */}
      <section className="py-14 lg:py-20">
        <Container className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="section-title mb-5 text-left!">What your Plan B Map looks like</h2>
            <p className="mb-4">One page. Five parts. Written for your situation, not a brochure.</p>
            <p className="text-text-dark-secondary mb-8">
              It shows where you&apos;re exposed today, which routes fit, what each one costs and how long it takes,
              and the one next step we&apos;d take in your shoes.
            </p>
            <button type="button" className={btnGold} onClick={() => onCta("map")}>
              Get my Plan B Map
            </button>
          </div>
          <div aria-hidden className="border-accent-light-gold rounded-xs border bg-white p-6 text-sm shadow-xl">
            <h4 className="font-iowan mb-3 text-lg">Plan B Map: sample</h4>
            {[
              ["1. Where you're exposed today", "One passport, one tax residence, all accounts in one bank"],
              ["2. Routes that fit", "Residency by investment in two countries, citizenship route"],
              ["3. Cost and timeline for each", "From $X, 4 to 9 months"],
              ["4. Where your money should sit", "Second banking relationship, holding structure"],
              ["5. Your next step", "Start with residency, apply for second passport after"],
            ].map(([t, d]) => (
              <div key={t} className="border-background-light-gray border-t py-2.5">
                <b className="block">{t}</b>
                <span className="text-text-dark-secondary blur-[4px] select-none">{d}</span>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Why us */}
      <section className="bg-background-light-gray py-14 lg:py-20">
        <Container>
          <h2 className="section-title mb-10">Why talk to us</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              [
                "We've done it ourselves",
                "Jeremy Savory has moved his own life, residency and business across borders. The advice comes from doing it, not reading about it.",
              ],
              [
                "We don't sell one country",
                "No favourite programme to push. We start from your situation and work out which routes fit.",
              ],
              ["Straight answers", "If nothing fits you right now, we'll tell you on the call."],
            ].map(([t, d]) => (
              <div key={t} className="bg-background-white rounded-xs p-6">
                <b className="mb-2 block text-lg">{t}</b>
                <p className="text-text-dark-secondary">{d}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Price */}
      <section className="py-14 lg:py-20">
        <Container>
          <h2 className="section-title mb-6">What it costs</h2>
          <p className="border-accent-dark-gold mx-auto max-w-3xl border-l-4 py-1 pl-5 text-lg">
            The call and your Plan B Map are free. If you want us to plan and run it with you, our Blueprint starts at
            $9,000. No pressure either way.
          </p>
        </Container>
      </section>

      {/* FAQ */}
      <section className="bg-background-light-gray py-14 lg:py-20">
        <Container className="max-w-4xl!">
          <h2 className="section-title mb-8">Questions</h2>
          {FAQS.map(({ q, a }) => (
            <details
              key={q}
              className="border-text-dark-tertiary/30 border-b py-4"
              onToggle={(e) => {
                if ((e.currentTarget as HTMLDetailsElement).open) planbEvents.faqOpen({ persona: personaKey, question: q });
              }}
            >
              <summary className="cursor-pointer text-lg font-semibold">{q}</summary>
              <p className="text-text-dark-secondary mt-3">{a}</p>
            </details>
          ))}
          <div className="mt-10 text-center">
            <button type="button" className={btnGold} onClick={() => onCta("faq")}>
              Get my free Plan B Map
            </button>
          </div>
        </Container>
      </section>

      <footer className="text-text-dark-secondary py-8 pb-28 text-center text-sm">
        <Container>Information on this page is general and not tax or legal advice for your situation.</Container>
      </footer>

      {/* Sticky bar (leaves room for the site's WhatsApp button on the right) */}
      {!heroVisible && !done && (
        <div className="bg-background-black/95 fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 py-3 pr-20 md:pr-24">
          <button type="button" className={`${btnGold} w-full max-w-lg`} onClick={() => onCta("sticky")}>
            Get my free Plan B Map
          </button>
        </div>
      )}

      {/* Full-screen pop-up: iframe loads on first open and stays mounted after */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Plan B Map form"
        className={`fixed inset-0 z-[60] items-center justify-center bg-black/80 p-4 ${modalOpen ? "flex" : "hidden"}`}
        onClick={(e) => e.target === e.currentTarget && closeModal()}
      >
        <div className="bg-background-white relative max-h-[94vh] w-full max-w-xl overflow-auto rounded-xs">
          <div className="bg-accent-dark-gold px-5 py-4 pr-12 font-semibold">
            Before you go: get your free Plan B Map
            <small className="block font-normal">6 quick questions. Takes 2 minutes.</small>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={closeModal}
            className="absolute top-2 right-3 cursor-pointer text-3xl leading-none"
          >
            ×
          </button>
          <PlanBJotform
            formId={PLANB_FORM_ID}
            src={modalLoaded ? formSrc("popup") : null}
            title="Plan B Map form (pop-up)"
            iframeRef={modalRef}
          />
        </div>
      </div>
    </main>
  );
}

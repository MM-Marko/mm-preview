"use client";

import { useEffect, useState, type RefObject } from "react";

type Props = {
  formId: string;
  /** Full form URL with prefill params; null = don't load yet (popup before first open). */
  src: string | null;
  title: string;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  defaultHeight?: number;
};

/**
 * Same pattern as the site's JotformEmbed (loader, setHeight resize), but:
 * - takes a ready-made src, so persona answer + UTMs + fbclid are prefilled;
 * - resizes only from its own iframe's messages (hero and popup are the same form);
 * - does NOT fire jotform_submit: the page listens once, so two embeds of the
 *   same form can't double-count a submission.
 */
export default function PlanBJotform({ formId, src, title, iframeRef, defaultHeight = 540 }: Props) {
  const [height, setHeight] = useState<number>();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!e.origin.endsWith("jotform.com")) return;
      if (e.source !== iframeRef.current?.contentWindow) return;
      if (typeof e.data === "string" && e.data.startsWith("setHeight") && e.data.includes(formId)) {
        const h = Number(e.data.split(":")[1]);
        if (Number.isFinite(h) && h > 200) setHeight(h);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [formId, iframeRef]);

  useEffect(() => {
    if (!src) return;
    const t = setTimeout(() => setLoaded(true), 6000);
    return () => clearTimeout(t);
  }, [src]);

  return (
    <div className="relative w-full" style={{ minHeight: loaded ? undefined : 400 }}>
      {!loaded && (
        <div className="bg-background-white absolute inset-0 z-1 flex items-center justify-center">
          <span
            aria-hidden
            className="border-text-dark-tertiary size-8 animate-spin rounded-full border-2 border-t-transparent"
          />
        </div>
      )}
      {src && (
        <iframe
          ref={iframeRef}
          id={`JotFormIFrame-${formId}-${title.toLowerCase().replace(/\W+/g, "-")}`}
          title={title}
          src={src}
          onLoad={() => setLoaded(true)}
          allow="geolocation; microphone; camera; fullscreen; payment"
          className="block w-full border-none"
          style={{ height: height ?? defaultHeight }}
        />
      )}
    </div>
  );
}

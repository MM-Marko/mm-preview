"use client";
// Client wrapper: injects the page markup once, then starts tracking and the self-check.
// React never re-renders the inside of #gcc-root, so the script can safely move the quiz and
// the Salesforce form between containers (pop-up, gate step), exactly as on the static page.
import { useEffect, useRef } from "react";
import { MARKUP } from "./markup";
import { startTracking } from "./tracking";
// @ts-ignore - plain JS port of the original script
import { initAudit } from "./audit";

export default function GccAudit({ fontVars }: { fontVars: string }) {
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return; // React strict mode runs effects twice in dev
    ran.current = true;
    startTracking();
    const cleanup = initAudit();
    return () => { if (typeof cleanup === "function") cleanup(); };
  }, []);
  return <div id="gcc-root" className={"gcc-audit " + fontVars} dangerouslySetInnerHTML={{ __html: MARKUP }} suppressHydrationWarning />;
}

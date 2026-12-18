import type { Metadata } from "next";
import { Vollkorn, PT_Sans } from "next/font/google";
import GccAudit from "./GccAudit";
import "./gcc-audit.css";

const serif = Vollkorn({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--gcc-serif", display: "swap" });
const sans = PT_Sans({ subsets: ["latin"], weight: ["400", "700"], variable: "--gcc-sans", display: "swap" });

export const metadata: Metadata = {
  title: "GCC Mobility Risk Audit 2026 | Savory & Partners",
  description: "A 2-minute self-check for Gulf-based families: 7 yes/no questions, your risk score, and the full GCC Mobility Risk Audit 2026 report.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <GccAudit fontVars={serif.variable + " " + sans.variable} />;
}

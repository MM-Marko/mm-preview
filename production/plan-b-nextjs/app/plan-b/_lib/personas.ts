export type PersonaKey =
  | "exit"
  | "saas"
  | "ecom"
  | "retire"
  | "property"
  | "wealth"
  | "expat"
  | "creator"
  | "remote";

export type Persona = {
  headline: string;
  subline: string;
  /** Answer pre-filled in the Jotform "whatBest" question */
  formAnswer: string;
};

export const DEFAULT_HEADLINE = "Your Plan B, mapped in 30 minutes";
export const DEFAULT_SUBLINE =
  "Tell us where you stand. On a free call, our team maps your options and you leave with a one-page Plan B Map, yours to keep whether or not you work with us.";

export const PERSONAS: Record<PersonaKey, Persona> = {
  exit: {
    headline: "Plan your exit before you sign",
    subline:
      "Your tax residency on closing day can change what you take home. Get a one-page Plan B Map for your sale, free.",
    formAnswer: "Selling my company in 2 yrs",
  },
  saas: {
    headline: "Your clients are global. Your paperwork isn't.",
    subline:
      "If your company, bank and passport all sit in one country, one rule change hits all three. Map your Plan B in 30 minutes.",
    formAnswer: "$1M+ agency or SaaS owner",
  },
  ecom: {
    headline: "Your store runs from anywhere. So can you.",
    subline:
      "Customers in 30 countries, profits taxed in one. See which residency routes fit an online business, free.",
    formAnswer: "Online store owner",
  },
  retire: {
    headline: "Retire abroad on your terms",
    subline:
      "Where you become tax resident decides how much of your pension and savings you keep. Plan it before you move.",
    formAnswer: "Retiring abroad",
  },
  property: {
    headline: "One plan for property in many countries",
    subline:
      "Property in three countries usually means tax returns in three countries. We'll map a cleaner setup in 30 minutes.",
    formAnswer: "Property in 3+ countries",
  },
  wealth: {
    headline: "Don't keep everything in one country",
    subline:
      "Home, bank, company, passport. If one country changes the rules, all of it changes at once. Map your second base.",
    formAnswer: "Wealth mostly in one country",
  },
  expat: {
    headline: "Make your move abroad permanent",
    subline:
      "Visas get refused and tax deals end. Check if your setup still holds and what a permanent option would take.",
    formAnswer: "Abroad on a visa or tax deal",
  },
  creator: {
    headline: "Built for creators who live everywhere",
    subline:
      "You earn from 20 countries and travel most of the year. Your tax residency should be a choice, not an accident.",
    formAnswer: "Creator with global income",
  },
  remote: {
    headline: "Your laptop goes anywhere. So can your tax residency.",
    subline:
      "If you earn in dollars from a laptop, where you live is a choice, and so is a big part of your tax bill.",
    formAnswer: "Remote worker paid in USD",
  },
};

export function getPersona(key?: string | null): (Persona & { key: PersonaKey }) | null {
  const k = (key ?? "").toLowerCase() as PersonaKey;
  return k in PERSONAS ? { key: k, ...PERSONAS[k] } : null;
}

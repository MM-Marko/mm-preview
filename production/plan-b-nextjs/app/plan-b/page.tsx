import type { Metadata } from "next";
import PlanBLanding from "./_components/plan-b-landing";
import { DEFAULT_HEADLINE, getPersona } from "./_lib/personas";
import { pickAdParams } from "./_lib/ad-params";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { p } = await searchParams;
  const persona = getPersona(Array.isArray(p) ? p[0] : p);
  return {
    title: { absolute: `${persona?.headline ?? DEFAULT_HEADLINE} | Millionaire Migrant` },
    description: "A free 30-minute call. You leave with a one-page Plan B Map for your situation.",
    robots: { index: false, follow: false },
  };
}

export default async function PlanBPage({ searchParams }: Props) {
  const initialParams = pickAdParams(await searchParams);
  return <PlanBLanding initialParams={initialParams} />;
}

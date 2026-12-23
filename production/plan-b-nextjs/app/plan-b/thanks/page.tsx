import type { Metadata } from "next";
import PlanBThanks from "./plan-b-thanks";

export const metadata: Metadata = {
  title: { absolute: "Your Plan B Map | Millionaire Migrant" },
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PlanBThanksPage({ searchParams }: Props) {
  const sp = await searchParams;
  const get = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v) ?? "";
  };
  return (
    <PlanBThanks
      score={get("score").toUpperCase()}
      persona={get("p")}
      ad={get("ad")}
      sid={get("sid")}
    />
  );
}

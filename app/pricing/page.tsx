import type { Metadata } from "next";
import { PricingContent } from "@/components/pages/PricingContent";
import { pageAlternates } from "@/lib/seo-helpers";

const PAGE_URL = `${process.env.NEXT_PUBLIC_APP_URL ?? "https://www.hootling.com"}/pricing`;

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Hootling pricing — a single query, a Trip Pass, or currently free. No subscription, no account required.",
  alternates: { canonical: PAGE_URL, ...pageAlternates(PAGE_URL) },
};

export default function PricingPage() {
  return <PricingContent />;
}

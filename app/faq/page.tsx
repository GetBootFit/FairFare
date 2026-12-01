import type { Metadata } from "next";
import { FaqContent } from "@/components/pages/FaqContent";
import { getUSDPrices } from "@/lib/currency";
import { pageAlternates } from "@/lib/seo-helpers";

const PAGE_URL = `${process.env.NEXT_PUBLIC_APP_URL ?? "https://www.hootling.com"}/faq`;

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Frequently asked questions about Hootling — free taxi fare checks, accuracy, city coverage, tipping guides, and privacy.",
  alternates: { canonical: PAGE_URL, ...pageAlternates(PAGE_URL) },
};

// JSON-LD schema stays server-side for SEO — uses English source strings
function buildJsonLd() {
  const { single, pass } = getUSDPrices();
  const paywallOn = process.env.NEXT_PUBLIC_PAYWALL_ENABLED !== "false";
  const faqs = [
    {
      q: "Is Hootling free to use?",
      a: paywallOn
        ? `Each result costs ${single} as a single query, or ${pass} for a 14-day Trip Pass covering one country. No subscription, no account required — pay only when you need an answer.`
        : "Yes — Hootling is currently free. No payment, account, or sign-up required.",
    },
    {
      q: "How does Hootling make money?",
      a: paywallOn
        ? "Hootling earns revenue from single-query and Trip Pass purchases, plus small optional commissions from affiliate partner links (airport transfers, hotels, eSIMs) shown after your result. Clicking affiliate links is always optional."
        : "Hootling earns small commissions from optional affiliate links — partner services like airport transfers, hotels, and eSIMs shown after your result. Clicking is entirely optional.",
    },
    {
      q: "How accurate are the fare estimates?",
      a: "Calculated from local taxi rates + Google Maps distance. ±15% range applied.",
    },
    {
      q: "Which cities are covered for taxi fares?",
      a: "160+ cities across every continent.",
    },
    {
      q: "Which countries are covered for tipping?",
      a: "50+ countries, 10 scenarios each.",
    },
    {
      q: "What are the scam warnings based on?",
      a: "Researched and tailored to each city, covering destination-specific patterns. Updated every 90 days.",
    },
    {
      q: "Is there a limit to how many searches I can do?",
      a: paywallOn
        ? "No subscription and no artificial limit — buy a single query or a Trip Pass whenever you need one. A Trip Pass covers unlimited checks for one country for 14 days."
        : "No — searches are unlimited and free.",
    },
    {
      q: "Do I need to create an account?",
      a: "No accounts, no sign-up, no login.",
    },
    {
      q: "Is my data private?",
      a: "No accounts or personal profiles. No GPS tracking. Only the city and country name are sent to our AI provider for scam warnings and tipping advice.",
    },
    {
      q: "Is my payment data stored?",
      a: "No. Payment is processed entirely by Stripe. Hootling never sees, handles, or stores card numbers, CVC, or banking details.",
    },
    {
      q: "Does Hootling track my location?",
      a: "No GPS used. Addresses typed manually.",
    },
    {
      q: "What data is sent to Anthropic?",
      a: 'Only the city and country name of your pickup location (e.g. "Bangkok, Thailand") is sent to the Claude API to generate scam warnings, tipping notes, and driver phrases.',
    },
    {
      q: "Is Hootling affiliated with any taxi company?",
      a: "No. Hootling is an independent travel reference tool with no affiliation with any taxi company, driver, dispatch service, or transportation authority.",
    },
    {
      q: "What languages is the app available in?",
      a: "14 languages: English, Spanish, French, German, Portuguese, Italian, Indonesian, Vietnamese, Thai, Simplified Chinese, Traditional Chinese, Japanese, Korean, Hindi.",
    },
  ];
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

export default function FaqPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd()) }}
        suppressHydrationWarning
      />
      <FaqContent />
    </>
  );
}

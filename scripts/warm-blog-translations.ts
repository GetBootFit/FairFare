/**
 * warm-blog-translations.ts
 *
 * Pre-populates the KV cache with translated blog content for every slug in
 * TRANSLATED_SLUGS (lib/blog-translation.ts), across all 14 non-English locales.
 *
 * Usage:
 *   npm run warm-blog-translations               # live run against production
 *   BASE_URL=http://localhost:3000 npm run warm-blog-translations   # local dev
 *   npm run warm-blog-translations:dry           # list what would be called, no requests
 *
 * Prerequisites:
 *   - Server must be running (dev or production)
 *   - KV must be configured so translations persist (no-op locally without KV)
 *   - Cost: ~$0.02 per new translation (skips already-cached entries — safe to re-run)
 *
 * IMPORTANT: this list is deliberately derived from TRANSLATED_SLUGS, not the
 * full set of published posts. /api/translate/blog rejects any slug not in
 * TRANSLATED_SLUGS (it's the same whitelist the live page route enforces), so
 * warming anything outside it would just fail -- and previously, before that
 * gate existed, this script's own header listed all 218 published posts,
 * which meant a full run would translate ~195 posts no visitor could ever see
 * (TRANSLATED_SLUGS only had 23 entries) -- pure wasted Claude spend and a
 * ~3,052-request burst against production. Add a slug to TRANSLATED_SLUGS
 * first if you want it included here.
 */

import * as dotenv from "dotenv";
import * as path from "path";
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import { TRANSLATED_SLUGS } from "../lib/blog-translation";

const ALL_SLUGS = Array.from(TRANSLATED_SLUGS);

// ── All 14 non-English locales ────────────────────────────────────────────────
const ALL_LOCALES = [
  "es",
  "fr",
  "de",
  "pt",
  "it",
  "id",
  "vi",
  "th",
  "zh",
  "tw",
  "ja",
  "ko",
  "hi",
  "ar",
] as const;

const LOCALE_NAMES: Record<string, string> = {
  es: "Spanish",
  fr: "French",
  de: "German",
  pt: "Portuguese (BR)",
  it: "Italian",
  id: "Indonesian",
  vi: "Vietnamese",
  th: "Thai",
  zh: "Simplified Chinese",
  tw: "Traditional Chinese",
  ja: "Japanese",
  ko: "Korean",
  hi: "Hindi",
  ar: "Arabic",
};

// ── Resolve base URL ──────────────────────────────────────────────────────────

function resolveBaseUrl(): string {
  const argIdx = process.argv.indexOf("--base-url");
  if (argIdx !== -1 && process.argv[argIdx + 1])
    return process.argv[argIdx + 1];
  if (process.env.BASE_URL) return process.env.BASE_URL;
  if (process.env.NEXT_PUBLIC_BASE_URL) return process.env.NEXT_PUBLIC_BASE_URL;
  return "http://localhost:3000";
}

const isDryRun = process.argv.includes("--dry-run");
const baseUrl = resolveBaseUrl();
const TOTAL = ALL_SLUGS.length * ALL_LOCALES.length;

// Rate-limit: 1 request per 1.5 s — avoids hammering Claude's API
const DELAY_MS = 1500;

async function sleep(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

async function warmOne(
  slug: string,
  locale: string,
  index: number,
): Promise<"cached" | "translated" | "error"> {
  const url = `${baseUrl}/api/translate/blog?slug=${slug}&locale=${locale}`;
  const label = `[${String(index).padStart(4)}/${TOTAL}] ${locale.padEnd(2)} (${LOCALE_NAMES[locale]?.padEnd(20)})  ${slug}`;

  if (isDryRun) {
    console.log(`  DRY RUN  ${label}`);
    return "cached";
  }

  try {
    const start = Date.now();
    const res = await fetch(url);
    const elapsed = Date.now() - start;

    if (!res.ok) {
      console.error(`  ✗ FAIL   ${label} — HTTP ${res.status}`);
      return "error";
    }

    // Heuristic: KV/CDN cache hit is typically < 200 ms; Claude call is ≥ 200 ms
    const wasCached = elapsed < 200;
    console.log(
      `  ${wasCached ? "✓ cached" : "✓ fresh "} ${label}  (${elapsed} ms)`,
    );
    return wasCached ? "cached" : "translated";
  } catch (err) {
    console.error(
      `  ✗ ERROR  ${label} —`,
      err instanceof Error ? err.message : err,
    );
    return "error";
  }
}

async function main() {
  const costEstimate = (TOTAL * 0.02).toFixed(2);
  const timeEstimateMins = Math.ceil((TOTAL * DELAY_MS) / 60000);

  console.log();
  console.log(
    "╔══════════════════════════════════════════════════════════════════╗",
  );
  console.log(
    "║        Hootling — Blog Translation Cache Warmer (Full)          ║",
  );
  console.log(
    "╚══════════════════════════════════════════════════════════════════╝",
  );
  console.log();
  console.log(`  Base URL  : ${baseUrl}`);
  console.log(
    `  Mode      : ${isDryRun ? "DRY RUN (no requests sent)" : "LIVE"}`,
  );
  console.log(`  Posts     : ${ALL_SLUGS.length}`);
  console.log(`  Locales   : ${ALL_LOCALES.join(", ")}`);
  console.log(
    `  Tasks     : ${TOTAL} (${ALL_SLUGS.length} posts × ${ALL_LOCALES.length} locales)`,
  );
  console.log(`  Est. cost : ~$${costEstimate} USD max (cached hits are free)`);
  console.log(`  Est. time : ~${timeEstimateMins} minutes`);
  console.log();
  console.log("  Note: Already-cached entries (from previous warm-up run) are");
  console.log("  skipped automatically — only NEW translations incur cost.");
  console.log(
    "  Safe to Ctrl+C and re-run — progress is saved to KV instantly.",
  );
  console.log();

  if (!isDryRun) {
    console.log("  Starting in 5 seconds… (Ctrl+C to abort)");
    await sleep(5000);
    console.log();
  }

  const results = { cached: 0, translated: 0, error: 0 };
  let index = 0;

  for (const slug of ALL_SLUGS) {
    const shortSlug = slug.length > 50 ? slug.slice(0, 49) + "…" : slug;
    console.log(
      `\n  ── ${shortSlug} ${"─".repeat(Math.max(0, 55 - shortSlug.length))}`,
    );
    for (const locale of ALL_LOCALES) {
      index++;
      const outcome = await warmOne(slug, locale, index);
      results[outcome]++;
      if (!isDryRun && index < TOTAL) await sleep(DELAY_MS);
    }
  }

  const actualCost = (results.translated * 0.02).toFixed(2);

  console.log();
  console.log(
    "╔══════════════════════════════════════════════════════════════════╗",
  );
  console.log(
    `║  Done  — ✓ cached: ${String(results.cached).padEnd(4)}  ✓ fresh: ${String(results.translated).padEnd(4)}  ✗ errors: ${String(results.error).padEnd(4)}      ║`,
  );
  console.log(
    `║  Actual cost: ~$${actualCost.padEnd(8)} (${results.translated} new translations × $0.02)  ║`,
  );
  console.log(
    "╚══════════════════════════════════════════════════════════════════╝",
  );
  console.log();

  if (results.error > 0) {
    console.error(
      `  ⚠  ${results.error} translation(s) failed — check server logs above.`,
    );
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Unexpected error:", err);
  process.exit(1);
});

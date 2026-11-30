import { getBlogPost } from "@/lib/blog-posts";
import { kvGet } from "@/lib/kv";
import {
  getTranslatedBlogContent,
  TRANSLATED_SLUGS,
} from "@/lib/blog-translation";
import { isRateLimited, getClientIp } from "@/lib/rate-limit";
import type { BlogPost } from "@/lib/blog-posts";

const SUPPORTED_LOCALES = new Set([
  "ar",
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
]);

const RATE_LIMIT = 60;
const RATE_WINDOW = 3600;

/**
 * GET /api/translate/blog?slug=...&locale=...
 *
 * Returns translated blog content for a given post slug and locale.
 * Checks KV cache first (365-day TTL); calls Claude on miss.
 * Falls back to English content on error.
 *
 * Gated on TRANSLATED_SLUGS -- the same whitelist the live page route
 * (app/[locale]/blog/[slug]/page.tsx) enforces. Without this, any of the
 * (at the time of writing) 218 posts x 14 locales could be translated by
 * calling this endpoint directly, incurring real Claude spend for content
 * no visitor can actually reach (TRANSLATED_SLUGS is a much smaller set).
 * This endpoint has no other caller in the app besides
 * scripts/warm-blog-translations.ts, which only ever targets this same set.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");
  const locale = searchParams.get("locale");

  if (!slug || !locale) {
    return Response.json(
      { error: "slug and locale are required" },
      { status: 400 },
    );
  }
  if (!SUPPORTED_LOCALES.has(locale)) {
    return Response.json({ error: "Unsupported locale" }, { status: 400 });
  }
  if (!TRANSLATED_SLUGS.has(slug)) {
    return Response.json(
      { error: "Slug not whitelisted for translation" },
      { status: 404 },
    );
  }

  const ip = getClientIp(req);
  const limited = await isRateLimited(
    "translate-blog",
    ip,
    RATE_LIMIT,
    RATE_WINDOW,
  );
  if (limited) {
    return Response.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(RATE_WINDOW) } },
    );
  }

  const post: BlogPost | undefined =
    getBlogPost(slug) ??
    (await kvGet<BlogPost>(`blog:published:${slug}`)) ??
    undefined;

  if (!post) {
    return Response.json({ error: "Post not found" }, { status: 404 });
  }

  const content = await getTranslatedBlogContent(post, locale);

  return Response.json(content, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

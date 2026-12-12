/**
 * Shared between app/api/translate/page/route.ts (server KV cache key) and
 * the page components that cache translations client-side in sessionStorage
 * (AboutContent.tsx, FaqContent.tsx, BusinessContent.tsx). Both sides must
 * use the same value, or a server-side bump (done whenever the English
 * source content changes) won't invalidate a visitor's already-cached
 * sessionStorage entry -- they'd keep seeing stale translated copy for the
 * rest of that browser tab's life.
 *
 * Bump this string any time the English source content changes.
 * Format: 'vYYYYMMDD' — e.g. 'v20260320' for 20 March 2026.
 */
export const PAGE_CONTENT_VERSION = "v20261201";

/**
 * The headers of what the Worker answers itself: an address nothing lives at. Every page and every
 * other file is answered without the Worker, with the same headers from `public/_headers`;
 * `test/site.test.ts` holds the two together.
 */
import { SITE } from "./site.ts"

/** Every answer's, as `_headers` gives them to all paths. */
export const RESPONSE_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy":
    "frame-ancestors 'self' https://kirana.style https://*.kirana.style https://*.kirana-style.workers.dev",
} as const

/** The headers for an address: at any but the site's own, search engines are told to look there. */
export function headersFor(url: string): Record<string, string> {
  return new URL(url).host === new URL(SITE).host
    ? RESPONSE_HEADERS
    : { ...RESPONSE_HEADERS, "X-Robots-Tag": "noindex" }
}

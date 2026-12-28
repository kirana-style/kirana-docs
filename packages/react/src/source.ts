/**
 * Where a docs page comes from: the address its source is edited at, and the day it last changed
 * as a reader sees it.
 */
import type { PageMeta } from "@kirana-docs/core/types"

import type { DocsConfig } from "./provider.tsx"

/**
 * The address a page's source is edited at, from the provider's `editUrl`: its `file` under a
 * base, or what the site's own function says. None without an `editUrl`, or under a base for a
 * page that names no file.
 */
export function editHref(
  page: PageMeta,
  editUrl: DocsConfig["editUrl"]
): string | undefined {
  if (typeof editUrl === "function") return editUrl(page)
  if (!editUrl || !page.file) return undefined
  const path = page.file.split("/").map(encodeURIComponent).join("/")
  return `${editUrl.replace(/\/+$/, "")}/${path}`
}

/**
 * A day, `YYYY-MM-DD`, as a page says it: "December 28, 2026". In UTC and in a language that is
 * given, never the reader's own, so a server and the browser write the same words.
 */
export function dayText(day: string, locale = "en"): string {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(day))
}

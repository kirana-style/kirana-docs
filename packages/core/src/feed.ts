/**
 * RSS 2.0 feeds, written beside the pages after a build: the releases of a `CHANGELOG.md` and the
 * posts of a blog. A feed's text depends on its entries alone, never on when it was built, so a deploy
 * that adds none leaves it as it was.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"

import { sectionTitle, sentence } from "./changelog.ts"
import type { Change, Release } from "./changelog.ts"

export type FeedEntry = {
  title: string
  /** Its address, which is also what a reader knows it by: one that moves is a new entry. */
  url: string
  /** ISO date, `2026-10-15`. */
  date: string
  /** What a reader shows under the title, as HTML. */
  html: string
  categories?: readonly string[]
}

export type Feed = {
  title: string
  description: string
  /** The page the feed is of. */
  page: string
  /** The feed's own address. */
  address: string
  /** Newest first. */
  entries: readonly FeedEntry[]
}

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
}

/** Text as both HTML and XML write it. */
export function escape(text: string): string {
  return text.replace(/[&<>"]/g, (character) => ESCAPES[character]!)
}

/** A date as RSS writes one (RFC 822): `Wed, 16 Dec 2026 00:00:00 GMT`. */
const rfc822 = (date: string) => new Date(`${date}T00:00:00Z`).toUTCString()

export function rss(feed: Feed): string {
  const [newest] = feed.entries
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escape(feed.title)}</title>`,
    `    <link>${escape(feed.page)}</link>`,
    `    <description>${escape(feed.description)}</description>`,
    "    <language>en</language>",
    ...(newest
      ? [`    <lastBuildDate>${rfc822(newest.date)}</lastBuildDate>`]
      : []),
    `    <atom:link href="${escape(feed.address)}" rel="self" type="application/rss+xml"/>`,
    ...feed.entries.flatMap((entry) => [
      "    <item>",
      `      <title>${escape(entry.title)}</title>`,
      `      <link>${escape(entry.url)}</link>`,
      `      <guid isPermaLink="true">${escape(entry.url)}</guid>`,
      `      <pubDate>${rfc822(entry.date)}</pubDate>`,
      ...(entry.categories ?? []).map(
        (category) => `      <category>${escape(category)}</category>`
      ),
      // The HTML is text to the XML around it.
      `      <description>${escape(entry.html)}</description>`,
      "    </item>",
    ]),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n")
}

function changeHtml({ scope, text, pr, commit }: Change): string {
  const source = pr
    ? { href: pr.href, label: `#${pr.number}` }
    : commit && { href: commit.href, label: commit.sha }
  return [
    scope ? `<strong>${escape(scope)}:</strong> ` : "",
    escape(sentence(text)),
    source
      ? ` (<a href="${escape(source.href)}">${escape(source.label)}</a>)`
      : "",
  ].join("")
}

/** A release's changes, grouped as the changelog groups them. */
export function releaseHtml(release: Release): string {
  return release.sections
    .map(
      ({ title, changes }) =>
        `<h3>${escape(sectionTitle(title))}</h3><ul>${changes
          .map((change) => `<li>${changeHtml(change)}</li>`)
          .join("")}</ul>`
    )
    .join("")
}

/** Writes each feed in a build's `folder`, at the path its address has on the site. */
export function writeFeeds(folder: string, feeds: readonly Feed[]): void {
  for (const feed of feeds) {
    const file = join(folder, new URL(feed.address).pathname)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, rss(feed))
  }
}

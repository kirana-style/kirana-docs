import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { describe, expect, it, onTestFinished } from "vite-plus/test"

import { parseChangelog } from "../src/changelog.ts"
import { releaseHtml, rss, writeFeeds } from "../src/feed.ts"
import type { Feed } from "../src/feed.ts"

const FEED: Feed = {
  title: "Example releases",
  description: "What changed & when",
  page: "https://example.com/changelog",
  address: "https://example.com/changelog/rss.xml",
  entries: [
    {
      title: "Example 0.2.0",
      url: "https://example.com/changelog#v0.2.0",
      date: "2026-12-16",
      html: "<ul><li>A &amp; B</li></ul>",
      categories: ["release"],
    },
    {
      title: "Example 0.1.0",
      url: "https://example.com/changelog#v0.1.0",
      date: "2026-10-15",
      html: "<p>The first</p>",
    },
  ],
}

describe("feed", () => {
  it("writes RSS 2.0, dated by its newest entry", () => {
    expect(rss({ ...FEED, entries: FEED.entries.slice(0, 1) })).toBe(
      `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Example releases</title>
    <link>https://example.com/changelog</link>
    <description>What changed &amp; when</description>
    <language>en</language>
    <lastBuildDate>Wed, 16 Dec 2026 00:00:00 GMT</lastBuildDate>
    <atom:link href="https://example.com/changelog/rss.xml" rel="self" type="application/rss+xml"/>
    <item>
      <title>Example 0.2.0</title>
      <link>https://example.com/changelog#v0.2.0</link>
      <guid isPermaLink="true">https://example.com/changelog#v0.2.0</guid>
      <pubDate>Wed, 16 Dec 2026 00:00:00 GMT</pubDate>
      <category>release</category>
      <description>&lt;ul&gt;&lt;li&gt;A &amp;amp; B&lt;/li&gt;&lt;/ul&gt;</description>
    </item>
  </channel>
</rss>
`
    )
  })

  it("writes a feed with no entry, and gives it no date", () => {
    const empty = rss({ ...FEED, entries: [] })
    expect(empty).not.toContain("lastBuildDate")
    expect(empty).not.toContain("<item>")
  })

  it("sets a release's changes by section, each with where it came from", () => {
    const [release] = parseChangelog(`# Changelog

## [0.2.0](https://example.com/compare) (2026-12-16)


### ⚠ BREAKING CHANGES

* **site:** a <b> is text & stays so ([#12](https://example.com/issues/12)) ([abcdef1](https://example.com/commit/abcdef1234))


### Bug fixes

* one without a pull request ([abcdef1](https://example.com/commit/abcdef1234))
* one without either
`)
    expect(releaseHtml(release!)).toBe(
      [
        "<h3>Breaking changes</h3><ul>",
        '<li><strong>site:</strong> A &lt;b&gt; is text &amp; stays so (<a href="https://example.com/pull/12">#12</a>)</li>',
        "</ul><h3>Bug fixes</h3><ul>",
        '<li>One without a pull request (<a href="https://example.com/commit/abcdef1234">abcdef1</a>)</li>',
        "<li>One without either</li></ul>",
      ].join("")
    )
  })

  it("writes each feed at the path of its address", () => {
    const folder = mkdtempSync(join(tmpdir(), "kirana-docs-feed-"))
    onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
    writeFeeds(folder, [FEED])
    expect(readFileSync(join(folder, "changelog/rss.xml"), "utf8")).toBe(
      rss(FEED)
    )
  })
})

import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"

import { describe, expect, it, onTestFinished } from "vite-plus/test"

import { addressOf, canonicalOf, writeSitemap } from "../src/sitemap.ts"

const ORIGIN = "https://example.com"

/** A built site of these files, each with a canonical link to this path, or none. */
function built(files: Record<string, string | undefined>) {
  const folder = mkdtempSync(join(tmpdir(), "kirana-docs-sitemap-"))
  onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
  for (const [file, path] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, file)), { recursive: true })
    const link = path
      ? `<link rel="canonical" href="${ORIGIN}${path}"/>`
      : '<link rel="icon" href="/favicon.svg"/>'
    writeFileSync(join(folder, file), `<html><head>${link}</head></html>`)
  }
  return folder
}

describe("sitemap", () => {
  it("reads a page's address from its file", () => {
    expect(addressOf("index.html")).toBe("/")
    expect(addressOf("docs/cli.html")).toBe("/docs/cli")
    expect(addressOf("blog/index.html")).toBe("/blog")
    expect(addressOf("docs\\cli.html")).toBe("/docs/cli")
  })

  it("reads a canonical link whatever the order of its attributes", () => {
    expect(canonicalOf('<link href="/a" rel="canonical">')).toBe("/a")
    expect(canonicalOf('<link rel="canonical">')).toBeUndefined()
    expect(canonicalOf("<p>rel=canonical</p>")).toBeUndefined()
  })

  it("lists each page once, also one the build wrote as a file and as a folder", () => {
    const folder = built({
      "index.html": "/",
      "docs/cli.html": "/docs/cli",
      "blog.html": "/blog",
      "blog/index.html": "/blog",
    })
    expect(writeSitemap(folder, ORIGIN)).toBe(3)
    const text = readFileSync(join(folder, "sitemap.xml"), "utf8")
    expect([...text.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual([
      `${ORIGIN}/`,
      `${ORIGIN}/blog`,
      `${ORIGIN}/docs/cli`,
    ])
  })

  it("fails on a page with no canonical link, or with another's", () => {
    expect(() =>
      writeSitemap(built({ "why.html": undefined }), ORIGIN)
    ).toThrow(`${ORIGIN}/why: none`)
    expect(() => writeSitemap(built({ "why.html": "/ui" }), ORIGIN)).toThrow(
      `${ORIGIN}/why: ${ORIGIN}/ui`
    )
  })
})

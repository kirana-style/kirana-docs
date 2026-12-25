/**
 * `/sitemap.xml`, from the pages a build wrote: every HTML file, by the address it answers at. Each
 * page is read for its canonical link, which must be that address: a search engine leaves out a page
 * that names another's, and takes one reachable at two addresses for two, so either fails the build.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

/** A page's address from its file: `docs/cli.html` is `/docs/cli`, and so is `docs/cli/index.html`. */
export function addressOf(file: string): string {
  return `/${file
    .replaceAll("\\", "/")
    .replace(/\.html$/, "")
    .replace(/(?:^|\/)index$/, "")}`
}

/** The canonical link a page gives. */
export function canonicalOf(html: string): string | undefined {
  const link = /<link\b[^>]*\brel="canonical"[^>]*>/.exec(html)?.[0]
  return link && /\bhref="([^"]*)"/.exec(link)?.[1]
}

/** Writes `sitemap.xml` beside the pages in `folder`, and says how many it lists. */
export function writeSitemap(folder: string, origin: string): number {
  const pages = readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".html"))
    .map((file) => ({
      address: `${origin}${addressOf(file)}`,
      canonical: canonicalOf(readFileSync(join(folder, file), "utf8")),
    }))
  const wrong = pages.filter((page) => page.canonical !== page.address)
  if (wrong.length > 0)
    throw new Error(
      `sitemap: ${wrong.length} page(s) whose canonical link is not their own address:\n${wrong
        .slice(0, 20)
        .map((page) => `  ${page.address}: ${page.canonical ?? "none"}`)
        .join("\n")}`
    )
  const addresses = [...new Set(pages.map((page) => page.address))].sort()
  writeFileSync(
    join(folder, "sitemap.xml"),
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...addresses.map((address) => `  <url><loc>${address}</loc></url>`),
      "</urlset>",
      "",
    ].join("\n")
  )
  return addresses.length
}

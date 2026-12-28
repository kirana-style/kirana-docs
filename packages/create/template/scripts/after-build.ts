/**
 * The last step of `npm run build`: the files beside the pages in `dist/client`.
 */
import { writeFileSync } from "node:fs"
import path from "node:path"
import { writeSitemap } from "@kirana-docs/core/sitemap"

import { site } from "../site.config.ts"

const folder = path.join(import.meta.dirname, "../dist/client")

const count = writeSitemap(folder, site.url)
writeFileSync(
  path.join(folder, "robots.txt"),
  `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`
)

// The page a static host answers a missing address with, drawn by the built site itself. It is
// written after the sitemap, which lists every other page.
const { default: server } = (await import(
  new URL("../dist/server/server.js", import.meta.url).href
)) as { default: { fetch: (request: Request) => Promise<Response> } }
const missing = await server.fetch(new Request("http://localhost/404"))
writeFileSync(path.join(folder, "404.html"), await missing.text())

console.log(`site: ${count} pages in dist/client`)
if (site.url === "https://example.com")
  console.warn(
    "site: the address in site.config.ts is still https://example.com; change it before you publish"
  )

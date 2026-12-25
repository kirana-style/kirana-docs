import { readFileSync } from "node:fs"

import { describe, expect, it } from "vite-plus/test"

import config from "../cloudflare.config.ts"
import { RESPONSE_HEADERS, headersFor } from "../src/headers.ts"
import { SITE } from "../src/site.ts"

const read = (path: string) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8")

describe("the site's address", () => {
  it("is the only one a search engine may keep", () => {
    expect(headersFor(`${SITE}/`)).not.toHaveProperty("X-Robots-Tag")
    for (const other of [config.worker.name, `pr-31-${config.worker.name}`])
      expect(
        headersFor(`https://${other}.kirana-style.workers.dev/`)
      ).toHaveProperty("X-Robots-Tag", "noindex")
  })
})

it("gives a static file the headers the Worker gives its own answers", () => {
  const block = /^\/\*\n((?: {2}.+\n)+)/m.exec(read("public/_headers"))?.[1]
  expect(block).toBe(
    Object.entries(RESPONSE_HEADERS)
      .map(([name, value]) => `  ${name}: ${value}\n`)
      .join("")
  )
})

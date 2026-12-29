/**
 * What an entry brings with it. A site's every page reads the reader's combination, its home page
 * too, so what `components` imports is paid for where no document is drawn.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { expect, it } from "vite-plus/test"

const SRC = join(import.meta.dirname, "..", "..", "src")

/** The packages a module of `src` loads, through every module of `src` it imports; not its types. */
function loaded(file: string, seen = new Set<string>()): string[] {
  if (seen.has(file)) return []
  seen.add(file)
  const source = readFileSync(join(SRC, file), "utf8")
  return [
    ...source.matchAll(/^(?:import|export) (?!type\b)[^"]*?from "([^"]+)"/gm),
  ].flatMap(([, from]) =>
    from!.startsWith("./") ? loaded(from!.slice(2), seen) : [from!]
  )
}

const RENDERER = "@tanstack/markdown/react"

it.each(["components.tsx", "matrix.ts", "registry-item.ts", "demo-code.ts"])(
  "%s loads no Markdown renderer",
  (entry) => {
    expect(loaded(entry)).toContain("react")
    expect(loaded(entry)).not.toContain(RENDERER)
  }
)

it("finds it where a document is drawn", () => {
  expect(loaded("document.tsx")).toContain(RENDERER)
})

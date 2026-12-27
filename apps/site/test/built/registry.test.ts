/**
 * The registry `@kirana-docs` as the built site serves it: the documents `kirana-style ui` asks
 * for at /r/{name}.json, which the `registry` task wrote before the build.
 */
import { createHash } from "node:crypto"

import { expect, inject, it } from "vite-plus/test"

const origin = inject("origin")

type RegistryFile = { path: string; content: string; hash: string }

async function document<T>(name: string) {
  const response = await fetch(`${origin}/r/${name}.json`)
  return { response, body: (await response.json()) as T }
}

it("answers with the index: the registry's name and every item", async () => {
  const { response, body } = await document<{
    name: string
    items: { name: string; frameworks: Record<string, string[]> }[]
  }>("index")
  expect(response.status).toBe(200)
  expect(response.headers.get("content-type")).toContain("application/json")
  // Not a page to find in a search.
  expect(response.headers.get("x-robots-tag")).toBe("noindex")
  expect(body.name).toBe("Kirana Docs")
  expect(body.items.map((item) => item.name)).toContain("toc")
})

it("answers with each item the index lists, its files as they were hashed", async () => {
  const { body: index } = await document<{ items: { name: string }[] }>("index")
  for (const { name } of index.items) {
    const { response, body } = await document<{
      name: string
      registryDependencies?: string[]
      styles?: RegistryFile[]
      frameworks?: Record<string, Record<string, { files: RegistryFile[] }>>
    }>(name)
    expect(response.status, name).toBe(200)
    expect(body.name).toBe(name)
    const files = [
      ...(body.styles ?? []),
      ...Object.values(body.frameworks ?? {}).flatMap((bases) =>
        Object.values(bases).flatMap((base) => base.files)
      ),
    ]
    expect(files.length, name).toBeGreaterThan(0)
    for (const file of files)
      expect(file.hash, `${name}: ${file.path}`).toBe(
        `sha256-${createHash("sha256").update(file.content).digest("base64")}`
      )
    // Drawn with the site's own design system: named in full, from its own registry.
    for (const needed of body.registryDependencies ?? [])
      expect(needed, name).toMatch(/^@kirana\//)
  }
})

it("answers an item it does not have with the site's missing page", async () => {
  const response = await fetch(`${origin}/r/nothing-lives-here.json`)
  expect(response.status).toBe(404)
})

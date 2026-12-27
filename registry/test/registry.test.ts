import { readFileSync } from "node:fs"

import { expect, it } from "vite-plus/test"

import { built, recorded, unraised } from "../versions.ts"

const json = (path: string) =>
  JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"))

const registry = json("package.json") as {
  peerDependencies: Record<string, string>
}

/**
 * An installed frame file calls a hook of the release it came with. `ui build` gives an item each
 * package at the range this workspace's `package.json` names, and a workspace link has none to
 * give, so the docs packages are named as peers: the least release an installed item runs on.
 */
it("names each docs package its items import at the version the repository holds", () => {
  const packages = ["core", "react"].map(
    (folder) =>
      json(`../packages/${folder}/package.json`) as {
        name: string
        version: string
      }
  )
  expect(registry.peerDependencies).toEqual(
    Object.fromEntries(
      packages.map(({ name, version }) => [name, `^${version}`])
    )
  )
})

it("gives every item a version, a title and a description for the index", () => {
  const { items } = json("registry.json") as {
    items: Record<string, unknown>[]
  }
  expect(items.length).toBeGreaterThan(0)
  for (const item of items) {
    expect(item.version, String(item.name)).toMatch(/^\d+\.\d+\.\d+$/)
    expect(item.title, String(item.name)).toEqual(expect.any(String))
    expect(item.description, String(item.name)).toEqual(expect.any(String))
  }
})

it("holds every built item to the version and the files recorded for it", () => {
  const now = built()
  // A site's `ui update` refuses files that changed under the version it installed.
  expect(unraised(recorded(), now)).toEqual([])
  expect(recorded(), "run: bun run --cwd registry record").toEqual(now)
})

it("stops a record of files that changed under the same version, and nothing else", () => {
  const before = { toc: { version: "0.1.0", files: "sha256-a" } }
  expect(
    unraised(before, { toc: { version: "0.1.0", files: "sha256-b" } })
  ).toEqual([
    expect.stringContaining("toc: its files changed under version 0.1.0"),
  ])
  expect(
    unraised(before, {
      toc: { version: "0.1.1", files: "sha256-b" },
      pager: { version: "0.1.0", files: "sha256-c" },
    })
  ).toEqual([])
  expect(unraised(before, {})).toEqual([])
})

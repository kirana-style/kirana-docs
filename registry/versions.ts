/**
 * Each item's version beside one hash over its files, as last recorded (`versions.json`). A site's
 * `kirana-style ui update` refuses an item whose files changed under the version it installed, so
 * a change to an item's files raises its version: the registry's tests hold the built registry to
 * this record, and `bun run --cwd registry record` writes it again once the version is raised.
 */
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.dirname(fileURLToPath(import.meta.url))

export const RECORD = path.join(root, "versions.json")

export type Versions = Record<string, { version: string; files: string }>

type BuiltFile = { path: string; type: string; hash: string }
type BuiltItem = {
  name: string
  version: string
  styles?: BuiltFile[]
  files?: BuiltFile[]
  frameworks?: Record<string, Record<string, { files: BuiltFile[] }>>
}

/** Every file an item installs, by where it goes: the same file for two bases is said twice. */
function filesOf(item: BuiltItem): string[] {
  const place = (group: string, files: BuiltFile[] = []) =>
    files.map((file) => `${group} ${file.type} ${file.path} ${file.hash}`)
  return [
    ...place("styles", item.styles),
    ...place("files", item.files),
    ...Object.entries(item.frameworks ?? {}).flatMap(([framework, bases]) =>
      Object.entries(bases).flatMap(([base, { files }]) =>
        place(`${framework}/${base}`, files)
      )
    ),
  ].sort()
}

/** The registry as `kirana-style ui build` writes it now, built into a folder of its own. */
export function built(): Versions {
  const require = createRequire(import.meta.url)
  const manifest = require.resolve("kirana-style/package.json")
  const { bin } = require(manifest) as { bin: Record<string, string> }
  const out = mkdtempSync(path.join(tmpdir(), "kirana-docs-registry-"))
  try {
    execFileSync(
      process.execPath,
      [
        path.resolve(path.dirname(manifest), bin["kirana-style"]!),
        "ui",
        "build",
        "registry.json",
        "--out",
        out,
      ],
      { cwd: root, stdio: "pipe" }
    )
    const read = (name: string) =>
      JSON.parse(readFileSync(path.join(out, `${name}.json`), "utf8"))
    const { items } = read("index") as { items: { name: string }[] }
    return Object.fromEntries(
      items.map(({ name }) => {
        const item = read(name) as BuiltItem
        const files = createHash("sha256")
          .update(filesOf(item).join("\n"))
          .digest("base64")
        return [name, { version: item.version, files: `sha256-${files}` }]
      })
    )
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
}

export const recorded = (): Versions =>
  JSON.parse(readFileSync(RECORD, "utf8")) as Versions

/**
 * What stops a record: an item whose files changed under the version recorded for it. A new item,
 * a raised version and a removed item are what a record is for.
 */
export function unraised(before: Versions, now: Versions): string[] {
  return Object.entries(now).flatMap(([name, item]) => {
    const was = before[name]
    return was && was.version === item.version && was.files !== item.files
      ? [
          `${name}: its files changed under version ${item.version}. Raise "version" in registry.json, then: bun run --cwd registry record`,
        ]
      : []
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const now = built()
  const stopped = unraised(recorded(), now)
  if (stopped.length > 0) {
    console.error(stopped.join("\n"))
    process.exit(1)
  }
  writeFileSync(RECORD, `${JSON.stringify(now, null, 2)}\n`)
  console.log(`versions.json: ${Object.keys(now).length} item(s) recorded`)
}

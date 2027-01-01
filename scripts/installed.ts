/**
 * Installs the registry's items as a site does, once for every React base an item lists: a new
 * Kirana UI project on that base (`kirana-style ui init`), every item added from the built
 * registry (`ui add`, which draws the icons and checks what it wrote), then Kirana's check over
 * the whole project and the type checker over the frame's files. Kirana UI's components differ
 * from base to base, so a frame file that type-checks where it is written (Kirana Primitives)
 * can still stop on another.
 *
 *   bun scripts/installed.ts               # every base the built registry lists
 *   bun scripts/installed.ts --base aria   # one base, or a comma list
 *   … --oldest                             # on the oldest Kirana the items say they compile on
 *   … --keep                               # leave the projects, and print where they are
 *
 * `--oldest` (`vp run test:installed:oldest`) holds `kirana` in registry/registry.json: where it
 * fails, a file needs something a later release added. Write the file so that the oldest compiles
 * it, or raise the range, which stops every project behind the new one until it updates Kirana.
 *
 * It needs the registry built (`vp run registry`) and the network. How a project is made is in
 * `scripts/kirana-project.ts`.
 */
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { json, kiranaProject, registryIndex, run } from "./kirana-project.ts"

const option = (name: string) => {
  const index = process.argv.indexOf(`--${name}`)
  return index < 0 ? undefined : process.argv[index + 1]
}
const keep = process.argv.includes("--keep")
const index = registryIndex()

/** The release every item's `kirana` starts at: the registry's test holds them to one. */
const oldest = json<{ items: { kirana: string }[] }>(
  path.join(import.meta.dirname, "../registry/registry.json")
).items[0]!.kirana.replace(/^>=/, "")
const release = process.argv.includes("--oldest") ? oldest : undefined
const on = release === undefined ? "" : ` on Kirana ${release}`

/** Whether an item installs on a base: one that lists no framework is plain files, for all. */
const installsOn = (item: (typeof index.items)[number], base: string) =>
  item.frameworks === undefined ||
  (item.frameworks.react?.includes(base) ?? false)

const asked = option("base")?.split(",")
const bases = [
  ...new Set(index.items.flatMap((item) => item.frameworks?.react ?? [])),
].filter((base) => !asked || asked.includes(base))
if (bases.length === 0) throw new Error("no base to install on")

/** One base: what stopped it, each with the output that says why; none when it is sound. */
async function install(base: string, folder: string): Promise<string[]> {
  const { app, problem } = await kiranaProject(
    folder,
    base,
    index.items
      .filter((item) => installsOn(item, base))
      .map(({ name }) => name),
    release
  )
  if (problem) return [problem]

  // The type checker, for the frame's files alone: Kirana UI's own are its registry's to hold.
  const types = await run(
    path.join(app, "node_modules/.bin/tsrs"),
    ["-p", "tsconfig.json", "--pretty", "false"],
    app
  )
  const ours = types.output
    .split("\n")
    .filter((line) => /^src\/components\/docs\/.*: error TS\d+/.test(line))
  if (ours.length > 0) return [`types\n${ours.join("\n")}`]
  if (types.code !== 0 && !/error TS\d+/.test(types.output))
    return [`types stopped (${types.code})\n${types.output}`]
  return []
}

const home = mkdtempSync(path.join(tmpdir(), "kirana-docs-installed-"))
let failed = false
try {
  const results = await Promise.all(
    bases.map(async (base) => ({
      base,
      problems: await install(base, path.join(home, base)),
    }))
  )
  for (const { base, problems } of results) {
    const items = index.items.filter((item) => installsOn(item, base)).length
    if (problems.length === 0) {
      console.log(
        `ok    react/${base}: ${items} item(s) installed and checked${on}`
      )
      continue
    }
    failed = true
    console.log(`FAIL  react/${base}${on}`)
    for (const problem of problems) console.log(problem)
  }
} finally {
  if (keep) console.log(`kept: ${home}`)
  else rmSync(home, { recursive: true, force: true })
}

if (failed) process.exit(1)
console.log(`installed${on}: passed`)

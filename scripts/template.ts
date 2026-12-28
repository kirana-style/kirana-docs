/**
 * Completes the scaffolder's template (`packages/create/template`) as the package is packed. The
 * folder holds what is written by hand; the docs frame and Kirana UI's components are installed
 * into a new project by `kirana-style ui add`, from the registry as it is built here, and copied
 * beside it, so a site starts with the files of its own release and `ui update` finds them as
 * the registry has them. The result is a build product: it is in the tarball, never in git.
 *
 * It then has real versions in its `package.json`, the published registry's address where the
 * local one was, and no path of the machine that packed it.
 */
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { homedir, tmpdir } from "node:os"
import path from "node:path"

import { BUILT_REGISTRY, json, kiranaProject } from "./kirana-project.ts"

const root = path.resolve(import.meta.dirname, "..")
const source = path.join(root, "packages/create/template")
/** Where a site reads the registry: the product's site, which serves it. */
const PUBLISHED_REGISTRY = "https://docs.kirana-style.workers.dev/r/{name}.json"

/** What a site is drawn with; each brings the items it needs (the search comes with the layout). */
const ITEMS = [
  "layout",
  "page",
  "theme-menu",
  "prose",
  "callout",
  "code-block",
  "markdown-tabs",
  "install-tabs",
  "section-cards",
  "cards",
  "file-tree",
  "details",
  "image-zoom",
]

type Dependencies = Record<string, string>
type Manifest = {
  dependencies: Dependencies
  devDependencies: Dependencies
  [key: string]: unknown
}

const filesOf = (folder: string) =>
  readdirSync(folder, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(folder, path.join(entry.parentPath, entry.name))
    )

/** A configuration as what it says beside its registry, whatever its quotes and line breaks. */
const said = (text: string) =>
  text
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/["'\s]|,(?=\s*[}\]])/g, "")
    .replace(/registries:\{@kirana-docs:[^}]*\}\.json\},?/, "")

/** Writes the whole template to `to`; `resolved` gives a dependency its published range. */
export async function completeTemplate(
  to: string,
  resolved: (dependencies: Dependencies) => Dependencies
): Promise<void> {
  const work = mkdtempSync(path.join(tmpdir(), "kirana-docs-template-"))
  try {
    const { app, problem } = await kiranaProject(work, "kirana", ITEMS)
    if (problem) throw new Error(`the template's components: ${problem}`)

    cpSync(source, to, { recursive: true })
    const own = new Set(filesOf(source))
    for (const file of filesOf(path.join(app, "src"))) {
      const at = path.join("src", file)
      if (own.has(at))
        throw new Error(`${at} is in the template and in the registry`)
      cpSync(path.join(app, at), path.join(to, at))
    }

    // Written by hand to say what it is for, and held to what `ui init` writes today.
    const config = "kirana.config.ts"
    const [written, today] = [source, app].map((folder) =>
      said(readFileSync(path.join(folder, config), "utf8"))
    )
    if (written !== today)
      throw new Error(
        `the template's ${config} is not what \`ui init\` writes:\n${written}\n${today}`
      )

    const lock = "kirana-style.lock.json"
    writeFileSync(
      path.join(to, lock),
      readFileSync(path.join(app, lock), "utf8").replaceAll(
        JSON.stringify(BUILT_REGISTRY),
        JSON.stringify(PUBLISHED_REGISTRY)
      )
    )

    const manifest = json<Manifest>(path.join(source, "package.json"))
    const named = { ...manifest.dependencies, ...manifest.devDependencies }
    const installed = json<Manifest>(path.join(app, "package.json"))
    const missing = Object.keys(installed.dependencies).filter(
      (name) => !(name in named)
    )
    if (missing.length > 0)
      throw new Error(
        `the template's package.json lacks what its components import: ${missing.join(", ")}`
      )
    writeFileSync(
      path.join(to, "package.json"),
      `${JSON.stringify(
        {
          ...manifest,
          dependencies: resolved(manifest.dependencies),
          devDependencies: resolved(manifest.devDependencies),
        },
        null,
        2
      )}\n`
    )
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

/** Stops when a file of `folder` names a place on this machine. */
export function refuseLocalPaths(folder: string): void {
  const places = [root, homedir(), tmpdir(), "file://"].filter(
    (place) => place.length > 1
  )
  const found = filesOf(folder).flatMap((file) => {
    const text = readFileSync(path.join(folder, file), "utf8")
    return places
      .filter((place) => text.includes(place))
      .map((place) => `${file} names ${place}`)
  })
  if (found.length > 0)
    throw new Error(`a path of this machine is in it:\n${found.join("\n")}`)
}

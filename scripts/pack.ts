/**
 * Packs the packages the way they would be published, without publishing them.
 *
 *   bun scripts/pack.ts                     # into dist-packages/
 *   bun scripts/pack.ts --version <version> # as another version, for a rehearsal
 *
 * The workspace keeps reading TypeScript source. Each package is compiled in a staging copy, file
 * for file (no bundle: an entry per module stays a file per module, and an import of another
 * package stays an import), with its declarations and source maps beside the code; its manifest
 * is rewritten to name the compiled files and real versions; then `npm pack` makes the tarball.
 * Every export is then checked: its code and its declarations are in the tarball's files.
 *
 * The scaffolder carries a whole site: its template is completed here (`scripts/template.ts`), from
 * the registry as built, which `vp run pack` builds first, and with the versions packed beside it.
 *
 * The declarations are written by the workspace's own TypeScript compiler (`tsrs`), the one
 * `vp check` type-checks with, so what a project is told the types are is what was checked.
 */
import { spawnSync } from "node:child_process"
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import path from "node:path"

import { completeTemplate, refuseLocalPaths } from "./template.ts"

const root = path.resolve(import.meta.dirname, "..")
const out = path.join(root, "dist-packages")
/** The packages a release publishes, each a folder of `packages/`. */
export const PUBLISHED = ["core", "create", "react"]
const INSTALL_SCRIPTS = ["preinstall", "install", "postinstall", "prepare"]
const REPOSITORY = "kirana-style/kirana-docs"

interface Manifest {
  name: string
  version: string
  private?: boolean
  exports?: Record<string, string | Record<string, string>>
  /** Commands, each the file that runs. */
  bin?: Record<string, string>
  dependencies?: Record<string, string> | undefined
  peerDependencies?: Record<string, string> | undefined
  devDependencies?: Record<string, string>
  scripts?: Record<string, string>
  [key: string]: unknown
}

// `--version 0.1.0-rehearsal.1`: every package as that version, whatever the manifests say. For
// a rehearsal against a registry of one's own; a release's version is in the manifests.
const override = process.argv.includes("--version")
  ? process.argv[process.argv.indexOf("--version") + 1]
  : undefined
const read = (file: string) => {
  const manifest = JSON.parse(readFileSync(file, "utf8")) as Manifest
  return override &&
    /^(@kirana-docs\/|kirana-docs$|create-kirana-docs$)/.test(manifest.name)
    ? { ...manifest, version: override }
    : manifest
}
const workspace = read(path.join(root, "package.json")) as unknown as {
  workspaces: { catalog: Record<string, string> }
}

function files(directory: string): string[] {
  if (!existsSync(directory)) return []
  return readdirSync(directory, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(directory, path.join(entry.parentPath, entry.name))
    )
}

/** `workspace:*` is the version this package is released with; `catalog:` the catalog's range. */
function resolved(dependencies: Record<string, string>, version: string) {
  return Object.fromEntries(
    Object.entries(dependencies).map(([name, range]) => {
      if (range.startsWith("workspace:")) return [name, version]
      if (range === "catalog:") {
        const from = workspace.workspaces.catalog[name]
        if (!from) throw new Error(`${name} is not in the catalog`)
        return [name, from]
      }
      return [name, range]
    })
  )
}

const compiled = (source: string) => source.replace(/\.tsx?$/, ".js")
const declared = (source: string) => source.replace(/\.tsx?$/, ".d.ts")

function run(command: string, args: string[], cwd: string) {
  const done = spawnSync(command, args, { cwd, encoding: "utf8" })
  if (done.status !== 0)
    throw new Error(
      `${command} ${args.join(" ")} failed\n${done.stdout}\n${done.stderr}`
    )
  return done.stdout
}

/** One package: compiled file for file, its manifest rewritten, its exports checked, packed. */
async function pack(name: string): Promise<string> {
  const source = path.join(root, "packages", name)
  const stage = path.join(out, "stage", name)
  rmSync(stage, { recursive: true, force: true })
  mkdirSync(stage, { recursive: true })
  const manifest = read(path.join(source, "package.json"))
  const scripts = INSTALL_SCRIPTS.filter((each) => manifest.scripts?.[each])
  if (scripts.length)
    throw new Error(
      `${manifest.name} has ${scripts.join(", ")}: no package may`
    )

  const sources = files(path.join(source, "src")).filter(
    (file) =>
      /\.tsx?$/.test(file) &&
      !/\.test\.tsx?$/.test(file) &&
      !file.endsWith(".d.ts")
  )
  const { build } = await import("vite-plus/pack")
  await build({
    config: false,
    cwd: source,
    entry: sources.map((file) => path.join("src", file)),
    unbundle: true,
    root: source,
    outDir: stage,
    clean: false,
    format: "esm",
    fixedExtension: false,
    platform: "neutral",
    target: "es2022",
    deps: { neverBundle: true },
    tsconfig: path.join(root, "tsconfig.pack.json"),
    dts: false,
    sourcemap: true,
    report: false,
    logLevel: "warn",
  })

  // The declarations, beside the code. A settings file of this package's own, so the files land
  // as `src/<module>.d.ts` whatever else the workspace holds.
  const settings = path.join(out, "stage", `${name}.tsconfig.json`)
  writeFileSync(
    settings,
    JSON.stringify({
      extends: path.join(root, "tsconfig.pack.json"),
      compilerOptions: {
        rootDir: source,
        outDir: stage,
        emitDeclarationOnly: true,
      },
      include: [path.join(source, "src")],
      exclude: [path.join(source, "src/**/*.test.ts")],
    })
  )
  run(path.join(root, "node_modules/.bin/tsrs"), ["-p", settings], root)
  rmSync(settings)
  // A declaration names another by the file a project will find: `./types.js`, never the
  // `./types.ts` the source imports.
  for (const file of files(path.join(stage, "src")).filter((each) =>
    each.endsWith(".d.ts")
  )) {
    const at = path.join(stage, "src", file)
    const text = readFileSync(at, "utf8")
    const renamed = text.replace(
      /((?:from|import)\s*\(?\s*["'])(\.{1,2}\/[^"']+)\.ts(["'])/g,
      "$1$2.js$3"
    )
    if (renamed !== text) writeFileSync(at, renamed)
  }

  const exports: NonNullable<Manifest["exports"]> = {}
  for (const [entry, target] of Object.entries(manifest.exports ?? {})) {
    if (typeof target !== "string")
      throw new Error(`${manifest.name} ${entry}: not a file`)
    exports[entry] = { types: declared(target), default: compiled(target) }
  }

  const bin = manifest.bin
    ? Object.fromEntries(
        Object.entries(manifest.bin).map(([command, target]) => [
          command,
          compiled(target),
        ])
      )
    : undefined
  for (const [command, file] of Object.entries(bin ?? {}))
    if (!readFileSync(path.join(stage, file), "utf8").startsWith("#!"))
      throw new Error(`${manifest.name}: ${command} does not say what runs it`)

  const carriesTemplate = existsSync(path.join(source, "template"))
  if (carriesTemplate)
    await completeTemplate(path.join(stage, "template"), (dependencies) =>
      resolved(dependencies, manifest.version)
    )

  // Its page on npm: a package with no README has an empty one.
  if (!existsSync(path.join(source, "README.md")))
    throw new Error(
      `packages/${name} has no README.md, which is its page on npm`
    )
  cpSync(path.join(source, "README.md"), path.join(stage, "README.md"))
  cpSync(path.join(root, "LICENSE"), path.join(stage, "LICENSE"))
  // The repository's changelog, the same in every package: they share one version. It exists
  // from the first release on.
  const changelog = path.join(root, "CHANGELOG.md")
  if (existsSync(changelog)) cpSync(changelog, path.join(stage, "CHANGELOG.md"))

  const {
    private: _private,
    devDependencies: _dev,
    scripts: _scripts,
    ...kept
  } = manifest
  const published: Manifest = {
    ...kept,
    homepage: `https://github.com/${REPOSITORY}#readme`,
    repository: {
      type: "git",
      url: `git+https://github.com/${REPOSITORY}.git`,
      directory: `packages/${name}`,
    },
    bugs: { url: `https://github.com/${REPOSITORY}/issues` },
    publishConfig: { access: "public" },
    files: [
      "src",
      ...(carriesTemplate ? ["template"] : []),
      "README.md",
      "LICENSE",
      "CHANGELOG.md",
    ],
    ...(bin ? { bin } : {}),
    exports: { ...exports, "./package.json": "./package.json" },
    dependencies:
      manifest.dependencies &&
      resolved(manifest.dependencies, manifest.version),
    peerDependencies: manifest.peerDependencies,
  }
  writeFileSync(
    path.join(stage, "package.json"),
    `${JSON.stringify(published, null, 2)}\n`
  )

  // Every export names files that are there, and no TypeScript source is shipped as code.
  for (const [entry, target] of Object.entries(exports)) {
    for (const file of Object.values(target as Record<string, string>)) {
      if (!existsSync(path.join(stage, file)))
        throw new Error(
          `${manifest.name} ${entry}: ${file} is not in the package`
        )
    }
  }
  const left = files(path.join(stage, "src")).filter(
    (file) => /\.tsx?$/.test(file) && !file.endsWith(".d.ts")
  )
  if (left.length)
    throw new Error(`${manifest.name} ships source: ${left.join(", ")}`)
  // A dependency still written for the workspace would not install anywhere else.
  for (const [dependency, range] of Object.entries(
    published.dependencies ?? {}
  ))
    if (/^(workspace|catalog):/.test(range))
      throw new Error(`${manifest.name} depends on ${dependency} as ${range}`)

  refuseLocalPaths(stage)

  const [{ filename, size, entryCount, files: packed }] = JSON.parse(
    run("npm", ["pack", "--pack-destination", out, "--json"], stage)
  ) as [
    {
      filename: string
      size: number
      entryCount: number
      files: { path: string }[]
    },
  ]
  // npm leaves files out by rules of its own (a `.gitignore` and what it names, an `.npmrc`): what
  // is staged is what a project gets, or nothing is.
  const inside = new Set(packed.map((file) => file.path))
  const lost = files(stage).filter(
    (file) => !inside.has(file.split(path.sep).join("/"))
  )
  if (lost.length > 0)
    throw new Error(`${manifest.name}: npm leaves out ${lost.join(", ")}`)
  console.log(
    `packed  ${manifest.name}@${manifest.version}  ${Object.keys(exports).length} exports, ${entryCount} files, ${(size / 1024).toFixed(1)} KB  ${filename}`
  )
  return filename
}

if (import.meta.main) {
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  for (const name of PUBLISHED) await pack(name)
}

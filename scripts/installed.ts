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
 *   … --keep                               # leave the projects, and print where they are
 *
 * It needs the registry built (`vp run registry`) and the network: Kirana UI's items come from
 * their own registry, the packages from npm. The docs packages are not on npm yet, so each
 * project is the app of a small workspace that holds their sources.
 */
import { spawn } from "node:child_process"
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const built = path.join(root, "apps/site/public/r")
/** The docs packages a frame file imports, each a folder of `packages/`. */
const PACKAGES = ["core", "react"]

const option = (name: string) => {
  const index = process.argv.indexOf(`--${name}`)
  return index < 0 ? undefined : process.argv[index + 1]
}
const keep = process.argv.includes("--keep")

if (!existsSync(path.join(built, "index.json")))
  throw new Error("the registry is not built: `vp run registry` first")

const json = <T>(file: string) => JSON.parse(readFileSync(file, "utf8")) as T
const write = (file: string, value: unknown) => {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

const { catalog } = json<{
  workspaces: { catalog: Record<string, string> }
}>(path.join(root, "package.json")).workspaces
const index = json<{
  items: { name: string; frameworks?: { react?: string[] } }[]
}>(path.join(built, "index.json"))

/** Whether an item installs on a base: one that lists no framework is plain files, for all. */
const installsOn = (item: (typeof index.items)[number], base: string) =>
  item.frameworks === undefined ||
  (item.frameworks.react?.includes(base) ?? false)

const asked = option("base")?.split(",")
const bases = [
  ...new Set(index.items.flatMap((item) => item.frameworks?.react ?? [])),
].filter((base) => !asked || asked.includes(base))
if (bases.length === 0) throw new Error("no base to install on")

type Done = { code: number; output: string }

function run(command: string, args: string[], cwd: string): Promise<Done> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
    })
    let output = ""
    child.stdout.on("data", (chunk) => (output += String(chunk)))
    child.stderr.on("data", (chunk) => (output += String(chunk)))
    child.once("error", reject)
    child.once("exit", (code) => resolve({ code: code ?? 1, output }))
  })
}

/** One base: what stopped it, each with the output that says why; none when it is sound. */
async function install(base: string, folder: string): Promise<string[]> {
  const app = path.join(folder, "app")
  write(path.join(folder, "package.json"), {
    name: "installed",
    private: true,
    workspaces: { packages: ["app", "packages/*"], catalog },
  })
  for (const name of PACKAGES) {
    const from = path.join(root, "packages", name)
    const to = path.join(folder, "packages", name)
    cpSync(path.join(from, "src"), path.join(to, "src"), { recursive: true })
    cpSync(path.join(from, "package.json"), path.join(to, "package.json"))
  }
  write(path.join(app, "package.json"), {
    name: "app",
    private: true,
    type: "module",
    dependencies: {
      "@kirana-docs/core": "workspace:*",
      "@kirana-docs/react": "workspace:*",
      "@kirana-style/core": "catalog:",
      react: "catalog:",
      "react-dom": "catalog:",
    },
    devDependencies: {
      "@kirana-style/registry": "catalog:",
      "@types/react": "catalog:",
      "@types/react-dom": "catalog:",
      "kirana-style": "catalog:",
      tsrs: "catalog:",
    },
  })
  // A folder for sources, as an app has: `ui init` then points `@/*` at it.
  mkdirSync(path.join(app, "src"), { recursive: true })
  // As strict as where the items are written (registry/tsconfig.json).
  write(path.join(app, "tsconfig.json"), {
    include: ["src", "*.ts"],
    compilerOptions: {
      target: "ES2022",
      jsx: "react-jsx",
      module: "ESNext",
      lib: ["ES2022", "DOM", "DOM.Iterable"],
      types: ["@kirana-style/core/react"],
      moduleResolution: "bundler",
      allowImportingTsExtensions: true,
      verbatimModuleSyntax: true,
      noEmit: true,
      skipLibCheck: true,
      strict: true,
      noUnusedLocals: true,
      noUnusedParameters: true,
      noFallthroughCasesInSwitch: true,
      noUncheckedSideEffectImports: true,
    },
  })

  const steps: [name: string, command: string, args: string[]][] = [
    ["install", "bun", ["install"]],
    [
      "ui init",
      "bun",
      [
        "x",
        "kirana-style",
        "ui",
        "init",
        "--framework",
        "react",
        "--base",
        base,
      ],
    ],
    [
      "ui add",
      "bun",
      [
        "x",
        "kirana-style",
        "ui",
        "add",
        ...index.items
          .filter((item) => installsOn(item, base))
          .map((item) => `@kirana-docs/${item.name}`),
      ],
    ],
    // The whole project, after the files of every item are there: a warning is not an error.
    ["check", "bun", ["x", "kirana-style", "check"]],
  ]
  for (const [name, command, args] of steps) {
    const done = await run(command, args, name === "install" ? folder : app)
    if (done.code !== 0)
      return [`${name} stopped (${done.code})\n${done.output}`]
    if (name === "ui init") {
      // The registry as built here, named as a site names the published one.
      const config = path.join(app, "kirana.config.ts")
      const settings = readFileSync(config, "utf8")
      const named = settings.replace(
        "ui: {",
        `ui: {\n    registries: { "@kirana-docs": ${JSON.stringify(`${built}/{name}.json`)} },`
      )
      if (named === settings) return ["ui init wrote no ui settings to add to"]
      writeFileSync(config, named)
    }
  }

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
      console.log(`ok    react/${base}: ${items} item(s) installed and checked`)
      continue
    }
    failed = true
    console.log(`FAIL  react/${base}`)
    for (const problem of problems) console.log(problem)
  }
} finally {
  if (keep) console.log(`kept: ${home}`)
  else rmSync(home, { recursive: true, force: true })
}

if (failed) process.exit(1)
console.log("installed: passed")

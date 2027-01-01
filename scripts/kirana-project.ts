/**
 * A new Kirana UI project with the registry's items in it, made as a site makes one:
 * `kirana-style ui init`, then `ui add` from the registry as it is built here. What
 * `scripts/installed.ts` checks on every React base, and what `scripts/template.ts` completes the
 * scaffolder's template with.
 *
 * It needs the registry built (`vp run registry`) and the network: Kirana UI's items come from
 * their own registry, the packages from npm. The docs packages an item asks for may not be on npm
 * yet, so the project is the app of a small workspace that holds their sources.
 */
import { spawn } from "node:child_process"
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const built = path.join(root, "apps/site/public/r")
/** The registry as built here, as a project's settings name one. */
export const BUILT_REGISTRY = `${built}/{name}.json`
/** The docs packages a frame file imports, each a folder of `packages/`. */
const PACKAGES = ["core", "react"]

export const json = <T>(file: string) =>
  JSON.parse(readFileSync(file, "utf8")) as T
const write = (file: string, value: unknown) => {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

const { catalog } = json<{
  workspaces: { catalog: Record<string, string> }
}>(path.join(root, "package.json")).workspaces

/** Whether a package is one of Kirana's own, which are released together at one version. */
const isKirana = (name: string) =>
  name === "kirana-style" || name.startsWith("@kirana-style/")

export type RegistryIndex = {
  items: { name: string; frameworks?: { react?: string[] } }[]
}

/** The built registry's list of items; it stops where nothing is built. */
export function registryIndex(): RegistryIndex {
  const index = path.join(built, "index.json")
  if (!existsSync(index))
    throw new Error("the registry is not built: `vp run registry` first")
  return json<RegistryIndex>(index)
}

export type Done = { code: number; output: string }

export function run(
  command: string,
  args: string[],
  cwd: string
): Promise<Done> {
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

/** The Kirana packages a project has at another release than the one it is made to try. */
function strayKirana(app: string, release: string): string[] {
  const { dependencies, devDependencies } = json<{
    dependencies: Record<string, string>
    devDependencies: Record<string, string>
  }>(path.join(app, "package.json"))
  return Object.keys({ ...dependencies, ...devDependencies })
    .filter(isKirana)
    .map((name) => {
      const { version } = json<{ version: string }>(
        path.join(app, "node_modules", name, "package.json")
      )
      return `${name}@${version}`
    })
    .filter((installed) => !installed.endsWith(`@${release}`))
}

/**
 * Makes the project in `folder` with `items` of this registry, and checks it with Kirana: at
 * `release`, or at this repository's. The app's own folder, and what stopped it, with the output
 * that says why.
 */
export async function kiranaProject(
  folder: string,
  base: string,
  items: readonly string[],
  release?: string
): Promise<{ app: string; problem?: string }> {
  registryIndex()
  const app = path.join(folder, "app")
  write(path.join(folder, "package.json"), {
    name: "installed",
    private: true,
    workspaces: {
      packages: ["app", "packages/*"],
      catalog: Object.fromEntries(
        Object.entries(catalog).map(([name, range]) => [
          name,
          release !== undefined && isKirana(name) ? release : range,
        ])
      ),
    },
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
      // What the design system brings, listed first: `ui add` of an earlier Kirana installs them at
      // the release the items were built with.
      "@kirana-style/core": "catalog:",
      "@kirana-style/preset-scales": "catalog:",
      "@kirana-style/states": "catalog:",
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

  const ui = ["x", "kirana-style", "ui"]
  const steps: [name: string, args: string[], cwd: string][] = [
    ["install", ["install"], folder],
    ["ui init", [...ui, "init", "--framework", "react", "--base", base], app],
    [
      "ui add",
      [...ui, "add", ...items.map((item) => `@kirana-docs/${item}`)],
      app,
    ],
    // The whole project, after the files of every item are there: a warning is not an error.
    ["check", ["x", "kirana-style", "check"], app],
  ]
  for (const [name, args, cwd] of steps) {
    const done = await run("bun", args, cwd)
    if (done.code !== 0)
      return { app, problem: `${name} stopped (${done.code})\n${done.output}` }
    if (name === "ui init") {
      // The registry as built here, named as a site names the published one.
      const config = path.join(app, "kirana.config.ts")
      const settings = readFileSync(config, "utf8")
      const named = settings.replace(
        "ui: {",
        `ui: {\n    registries: { "@kirana-docs": ${JSON.stringify(BUILT_REGISTRY)} },`
      )
      if (named === settings)
        return { app, problem: "ui init wrote no ui settings to add to" }
      writeFileSync(config, named)
    }
  }
  const mixed = strayKirana(app, release ?? catalog["kirana-style"]!)
  return mixed.length > 0
    ? { app, problem: `another Kirana was installed: ${mixed.join(", ")}` }
    : { app }
}

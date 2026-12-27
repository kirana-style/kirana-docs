/**
 * Uses the packed packages as a project would: installs the tarballs `scripts/pack.ts` made into
 * an empty folder, loads every export in Node, runs the generator on a small site and reads what
 * it wrote, type-checks a file against the packages' declarations, and builds a small TanStack
 * Start app on the behaviour package, to see its adapter split into the server's half and the
 * browser's when it comes from `node_modules`.
 *
 *   bun scripts/pack.ts && bun scripts/consume.ts   # the tarballs in dist-packages/
 *   bun scripts/consume.ts --version 0.1.0          # that release, from the registry
 *   … --version <version> --registry <url>          # from another registry (a rehearsal)
 *
 * From the registry it first waits until the edge it reaches lists the version for every package:
 * a release ends when the registry has accepted it, and an edge may serve its older list for
 * as long as the registry's own `max-age` says. The wait is bounded by that age.
 */
import { spawnSync } from "node:child_process"
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { PUBLISHED } from "./pack.ts"

const root = path.resolve(import.meta.dirname, "..")
const packed = path.join(root, "dist-packages")
const option = (name: string) => {
  const index = process.argv.indexOf(`--${name}`)
  return index < 0 ? undefined : process.argv[index + 1]
}
const released = option("version")
const NPM = "https://registry.npmjs.org"
const registry = (option("registry") ?? NPM).replace(/\/$/, "")
const tarballs = released
  ? []
  : readdirSync(packed).filter((file) => file.endsWith(".tgz"))
if (!released && tarballs.length === 0)
  throw new Error("nothing is packed: run `bun scripts/pack.ts` first")

const catalog = (
  JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as {
    workspaces: { catalog: Record<string, string> }
  }
).workspaces.catalog
const nameOf = (folder: string) =>
  (
    JSON.parse(
      readFileSync(path.join(root, "packages", folder, "package.json"), "utf8")
    ) as { name: string }
  ).name
/** A tarball's own name, read without unpacking it. */
const packedName = (file: string) => {
  const read = spawnSync(
    "tar",
    ["-xzOf", path.join(packed, file), "package/package.json"],
    { encoding: "utf8" }
  )
  if (read.status !== 0) throw new Error(`cannot read ${file}: ${read.stderr}`)
  return (JSON.parse(read.stdout) as { name: string }).name
}
// What the project depends on: each tarball, or each package at the released version.
const names = released
  ? PUBLISHED.map((folder) => ({ name: nameOf(folder), spec: released }))
  : tarballs.map((file) => ({
      name: packedName(file),
      spec: `file:${path.join(packed, file)}`,
    }))

/** Waits until this edge lists the released version of every package, for the cache's age at most. */
async function served(version: string) {
  const started = Date.now()
  for (;;) {
    let maxAge = 0
    const missing: string[] = []
    await Promise.all(
      names.map(async ({ name }) => {
        const response = await fetch(
          `${registry}/${name.replaceAll("/", "%2f")}`,
          {
            headers: { Accept: "application/vnd.npm.install-v1+json" },
            signal: AbortSignal.timeout(15_000),
          }
        ).catch(() => undefined)
        const age = /max-age=(\d+)/.exec(
          response?.headers.get("cache-control") ?? ""
        )
        if (age) maxAge = Math.max(maxAge, Number(age[1]))
        const json = response?.ok
          ? ((await response.json()) as { versions?: Record<string, unknown> })
          : undefined
        if (!json?.versions?.[version]) missing.push(name)
      })
    )
    if (missing.length === 0) return
    if (Date.now() - started > (maxAge + 120) * 1000) {
      throw new Error(
        `${missing.join(", ")} did not list ${version} within the cache's age (${maxAge} s) and two minutes`
      )
    }
    console.log(`waiting  not listed here yet: ${missing.sort().join(", ")}`)
    await new Promise((resolve) => setTimeout(resolve, 15_000))
  }
}
if (released) await served(released)

const project = mkdtempSync(path.join(tmpdir(), "kirana-docs-consume-"))
function run(command: string, args: string[]) {
  const done = spawnSync(command, args, { cwd: project, encoding: "utf8" })
  if (done.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed\n${done.stdout}\n${done.stderr}`
    )
  }
  return done.stdout
}
const write = (file: string, text: string) => {
  mkdirSync(path.dirname(path.join(project, file)), { recursive: true })
  writeFileSync(path.join(project, file), text)
}

try {
  write(
    "package.json",
    JSON.stringify(
      {
        name: "consumer",
        private: true,
        type: "module",
        dependencies: {
          ...Object.fromEntries(names.map((each) => [each.name, each.spec])),
          // What the behaviour package asks its project for, and what the app below is built on.
          "@kirana-style/core": catalog["@kirana-style/core"],
          "@tanstack/react-router": catalog["@tanstack/react-router"],
          "@tanstack/react-start": catalog["@tanstack/react-start"],
          react: catalog.react,
          "react-dom": catalog["react-dom"],
        },
        devDependencies: {
          "@types/node": catalog["@types/node"],
          "@types/react": catalog["@types/react"],
          "@types/react-dom": catalog["@types/react-dom"],
          "@vitejs/plugin-react": catalog["@vitejs/plugin-react"],
          tsrs: catalog.tsrs,
          // A project's own Vite, not this workspace's.
          vite: "^8.0.0",
        },
      },
      null,
      2
    )
  )
  // Another registry holds this family's packages alone: everything else is npm's.
  if (registry !== NPM)
    write(
      ".npmrc",
      `@kirana-docs:registry=${registry}/\n//${new URL(registry).host}/:_authToken=rehearsal\n`
    )
  run("npm", ["install", "--no-audit", "--no-fund", "--loglevel", "error"])

  // 1. Every export of every package loads, and none ships its source.
  const entries: string[] = []
  for (const { name } of names) {
    const manifest = JSON.parse(
      readFileSync(
        path.join(project, "node_modules", name, "package.json"),
        "utf8"
      )
    ) as { version: string; exports: Record<string, unknown> }
    if (released && manifest.version !== released)
      throw new Error(
        `${name} installed as ${manifest.version}, not ${released}`
      )
    for (const entry of Object.keys(manifest.exports))
      if (entry !== "./package.json") entries.push(`${name}${entry.slice(1)}`)
  }
  write(
    "load.mjs",
    `${entries.map((entry, index) => `import * as m${index} from ${JSON.stringify(entry)}`).join("\n")}\n` +
      `const empty = [${entries.map((entry, index) => `[${JSON.stringify(entry)}, m${index}]`).join(", ")}]` +
      `.filter(([name, module]) => name !== "@kirana-docs/core/types" && Object.keys(module).length === 0)\n` +
      `if (empty.length) throw new Error("exports nothing: " + empty.map(([name]) => name).join(", "))\n`
  )
  run("node", ["load.mjs"])
  console.log(`ok    ${entries.length} exports load in Node`)

  // 2. The generator on a small site, with a page per variant, and what it wrote.
  write(
    "content/docs/sections.json",
    JSON.stringify([{ slug: "start", label: "Start" }])
  )
  write(
    "content/docs/index.md",
    '---\ntitle: Home\ndescription: "The start: read this first."\nsection: start\norder: 1\nkeywords: [intro]\n---\n\n# Home\n\nRun `acme init`, then see [the button](/guide/start/button).\n\n```ts\nconst a = 1\n```\n'
  )
  write(
    "content/docs/start/button.md",
    "---\ntitle: Button\ndescription: Press it.\nsection: start\norder: 2\nvariants: [react, vue]\n---\n\n# Button\n\n<!-- ::start:only vue -->\n\nOnly in Vue.\n\n<!-- ::end:only -->\n"
  )
  write(
    "content/blog/hello.md",
    "---\ntitle: Hello\nsummary: First.\ndate: 2026-09-01\nauthor: Someone\n---\n\n# Hello\n\nText.\n"
  )
  write(
    "use.mjs",
    `import { readFileSync } from "node:fs"
import { generate } from "@kirana-docs/core/generate"
import { createPages } from "@kirana-docs/core/pages"
import { search } from "@kirana-docs/core/search"

const root = process.cwd()
await generate({
  root,
  typesImport: "@kirana-docs/core/types",
  generatedBy: "use.mjs",
  regenerateCommand: "node use.mjs",
  basePath: "/guide",
  highlight: { commands: ["acme"] },
  variants: [
    { id: "react", label: "React", name: "React" },
    { id: "vue", label: "Vue", name: "Vue" },
  ],
  site: { url: "https://example.test", fullTitle: "Docs", llms: ["# Docs", ""] },
})
const read = (file) => readFileSync(root + "/" + file, "utf8")
const expect = (condition, message) => {
  if (!condition) throw new Error("not so: " + message)
}
const manifest = read("src/generated/content.gen.ts")
expect(manifest.includes('"/guide/start/vue/button"'), "a page per variant, under the site's address")
expect(manifest.includes('"/blog/hello"'), "the blog's post")
expect(read("src/generated/pages/index.json").includes("th-command"), "the site's own command coloured")
expect(read("src/generated/pages/start/vue/button.json").includes("Only in Vue."), "the Vue page has its block")
expect(!read("src/generated/pages/start/react/button.json").includes("Only in Vue."), "the React page has not")
expect(read("src/generated/links.gen.ts").includes('"/guide/start/button"'), "the variants' links")
expect(read("src/generated/highlight.css").includes("--th-"), "the code colours")
expect(read("public/llms.txt").includes("https://example.test/guide/index.md"), "llms.txt")
expect(read("public/guide/index.md").includes("https://example.test/guide/start/button.md"), "a twin's link to another twin")
// What the manifest holds is what the page lookup and search read.
const records = JSON.parse(read("src/generated/search.gen.ts").split("= ")[1])
expect(search(records, "intro")[0]?.record.href === "/guide", "search finds a page by its keyword")
const pages = createPages({ pages: [{ href: "/guide" }, { href: "/guide/a" }], basePath: "/guide" })
expect(pages.neighbours("/guide").next?.href === "/guide/a", "the pager")
expect(pages.pageHref("a/") === "/guide/a", "a route's splat")
`
  )
  run("node", ["use.mjs"])
  console.log(
    "ok    the generator writes a small site, and its output reads back"
  )

  // 3. The declarations, as a project's own TypeScript reads them, under both resolutions.
  write(
    "types.ts",
    `import { generate } from "@kirana-docs/core/generate"
import type { DocsConfig } from "@kirana-docs/core/generate"
import { createDocuments, createPages } from "@kirana-docs/core/pages"
import { search } from "@kirana-docs/core/search"
import type { PageMeta, SearchRecord } from "@kirana-docs/core/types"
import { variantHref } from "@kirana-docs/core/variants"
import { installLines } from "@kirana-docs/core/package-managers"
import { createInline } from "@kirana-docs/core/highlight"
import { useActiveHeading } from "@kirana-docs/react/headings"
import { trailOf } from "@kirana-docs/react/navigation"
import type { Crumb, LinkedTab } from "@kirana-docs/react/navigation"
import type { DocsConfig as FrameConfig } from "@kirana-docs/react/provider"
import { readThemeMode } from "@kirana-docs/react/tanstack-start"
import type { ThemeMode } from "@kirana-docs/react/theme"

const config: DocsConfig = {
  root: ".",
  typesImport: "x",
  generatedBy: "x",
  regenerateCommand: "x",
  site: { url: "https://example.test", fullTitle: "x", llms: [] },
}
const done: Promise<void> = generate(config)
const pages: readonly PageMeta[] = []
const found: PageMeta | undefined = createPages({ pages }).findPage("/docs")
const load: (href: string) => Promise<unknown> = createDocuments({ documents: {}, prefix: "" })
const records: readonly SearchRecord[] = []
const hits: readonly { record: SearchRecord; score: number }[] = search(records, "x")
const href: string = variantHref("/docs/button", "vue")
const lines: string[] = installLines("npm", { packages: "x" })
const lang: string = createInline({ commands: ["acme"] }).inlineLang("acme")
// @ts-expect-error a configuration needs its site
const wrong: DocsConfig = { root: ".", typesImport: "x", generatedBy: "x", regenerateCommand: "x" }
// The behaviour package's, which name the engine's types and React's.
const tabs: readonly LinkedTab[] = [{ id: "learn", label: "Learn", href: "/docs", sections: ["start"] }]
const crumbs: Crumb[] = trailOf([], tabs, "start")
const mode: ThemeMode = readThemeMode("theme")
const heading: (headings: readonly { id: string }[]) => string | undefined = useActiveHeading
const site: FrameConfig["site"] = { url: "https://example.test", name: "Docs" }
// @ts-expect-error a tab names its sections
const tab: LinkedTab = { id: "learn", label: "Learn", href: "/docs" }
export { done, found, load, hits, href, lines, lang, wrong, crumbs, mode, heading, site, tab }
`
  )
  for (const [module, resolution] of [
    ["ESNext", "bundler"],
    ["NodeNext", "nodenext"],
  ] as const) {
    write(
      "tsconfig.json",
      JSON.stringify({
        compilerOptions: {
          target: "ES2022",
          module,
          moduleResolution: resolution,
          strict: true,
          noEmit: true,
          types: ["node"],
        },
        include: ["types.ts"],
      })
    )
    run(path.join(project, "node_modules/.bin/tsrs"), ["-p", "tsconfig.json"])
  }
  console.log(
    "ok    the declarations type-check, resolved as a bundler and as Node does"
  )
  // 4. A TanStack Start app on the behaviour package as installed. Its adapter is one function
  // TanStack Start's compiler writes twice, and it compiles an installed package only when the
  // package names it as a peer: seen here from `node_modules`, which a workspace link is not.
  // Not minified, so each half can be read by name.
  write(
    "vite.config.ts",
    `import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [tanstackStart(), react()],
  build: { minify: false },
})
`
  )
  write(
    "src/router.tsx",
    `import { createRouter } from "@tanstack/react-router"
import { routeTree } from "./routeTree.gen"

export function getRouter() {
  return createRouter({ routeTree })
}
`
  )
  write(
    "src/routes/__root.tsx",
    `import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router"
import { readThemeMode } from "@kirana-docs/react/tanstack-start"
import { ThemeProvider } from "@kirana-docs/react/theme"

export const Route = createRootRoute({
  beforeLoad: () => ({ mode: readThemeMode("theme") }),
  component: Root,
})

function Root() {
  const { mode } = Route.useRouteContext()
  return (
    <html data-mode={mode}>
      <head>
        <HeadContent />
      </head>
      <body>
        <ThemeProvider defaultMode={mode} cookie="theme">
          <Outlet />
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  )
}
`
  )
  write(
    "src/routes/index.tsx",
    `import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/")({ component: () => <h1>Home</h1> })
`
  )
  run(path.join(project, "node_modules/.bin/vite"), ["build"])
  const bundle = (side: string) =>
    readdirSync(path.join(project, "dist", side), {
      withFileTypes: true,
      recursive: true,
    })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".js"))
      .map((entry) =>
        readFileSync(path.join(entry.parentPath, entry.name), "utf8")
      )
      .join("\n")
  const client = bundle("client")
  const server = bundle("server")
  const must = (condition: boolean, message: string) => {
    if (!condition) throw new Error(`not so: ${message}`)
  }
  must(
    client.includes("readThemeCookie(document.cookie"),
    "the browser reads the page's own cookie"
  )
  must(
    !client.includes("getCookie("),
    "the browser's build has none of the half that reads a request"
  )
  must(
    server.includes("getCookie(cookie)"),
    "the server's build reads the request's cookie"
  )
  write(
    "serve.mjs",
    `const server = (await import("./dist/server/server.js")).default
const tags = []
for (const cookie of ["theme=dark", "theme=light", "other=1", ""]) {
  const response = await server.fetch(
    new Request("http://localhost/", { headers: cookie ? { cookie } : {} })
  )
  tags.push(response.status + " " + (/<html[^>]*>/.exec(await response.text())?.[0] ?? ""))
}
console.log(JSON.stringify(tags))
`
  )
  const answered = JSON.parse(
    run("node", ["serve.mjs"]).trim().split("\n").at(-1)!
  ) as string[]
  must(
    JSON.stringify(answered) ===
      JSON.stringify([
        '200 <html data-mode="dark">',
        '200 <html data-mode="light">',
        '200 <html data-mode="system">',
        '200 <html data-mode="system">',
      ]),
    `the built server writes a page in the mode its cookie names: ${answered.join(", ")}`
  )
  console.log(
    "ok    a TanStack Start app builds on the behaviour package, its adapter split in two"
  )
  console.log(
    `consumed ${names.map((each) => each.name).join(", ")}${released ? `@${released} from ${registry}` : " from the tarballs"}`
  )
} finally {
  rmSync(project, { recursive: true, force: true })
}

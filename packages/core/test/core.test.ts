import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { StandardSchemaV1 } from "@standard-schema/spec"
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test"

import { ownData, readFrontmatter } from "../src/frontmatter.ts"
import {
  generate,
  plainBlocks,
  plainComponents,
  plainInstall,
  plainLinks,
  plainRuntimes,
  runtimeBlocks,
  stripNotes,
  withoutTitle,
} from "../src/generate.ts"
import type { DocsConfig } from "../src/generate.ts"
import {
  PACKAGE_MANAGERS,
  PACKAGE_MANAGER_NAMES,
  installLines,
} from "../src/package-managers.ts"
import { createDocuments, createPages, pageHeadings } from "../src/pages.ts"
import { search } from "../src/search.ts"
import { flattenNav, isBranch } from "../src/types.ts"
import type { NavGroup, PageMeta, SearchRecord } from "../src/types.ts"

describe("readFrontmatter", () => {
  const FIELDS = {
    title: { type: "text", required: true },
    order: { type: "number" },
    draft: { type: "boolean" },
    status: { type: "text", oneOf: ["planned", "partial"] },
    tags: { type: "list" },
    keywords: { type: "list" },
  } as const
  const read = (lines: string[], partial = false) =>
    readFrontmatter(lines.join("\n"), "page.md", FIELDS, { partial })

  it("reads text, numbers, booleans, inline lists and dashed lists", () => {
    expect(
      read([
        "title: Hello",
        "order: 3",
        "draft: true",
        "status: planned",
        "tags: [one, two]",
        "keywords:",
        "- alpha",
        "- beta",
      ]).values
    ).toEqual({
      title: "Hello",
      order: 3,
      draft: true,
      status: "planned",
      tags: ["one", "two"],
      keywords: ["alpha", "beta"],
    })
  })

  it("reads all of YAML: quotes, comments, a list over several lines, a folded line", () => {
    expect(
      read([
        "# a note for writers",
        'title: "Styles: how they merge"',
        "tags: [",
        "  one,",
        "  two,",
        "]",
        "keywords: # what search finds it by",
        "  - 'a: b'",
      ]).values
    ).toEqual({
      title: "Styles: how they merge",
      tags: ["one", "two"],
      keywords: ["a: b"],
    })
    expect(read(["title: >-", "  one line", "  of two"]).values.title).toBe(
      "one line of two"
    )
  })

  it("keeps a word a word: a number, null or a date in text stays as written", () => {
    expect(
      read(["title: 404", "keywords: [null, 1, 1.0, true, 2026-09-01]"]).values
    ).toEqual({
      title: "404",
      keywords: ["null", "1", "1.0", "true", "2026-09-01"],
    })
  })

  it("takes a key with nothing after it as not set, and as an empty list", () => {
    expect(read(["title: x", "order:", "tags:"]).values).toEqual({
      title: "x",
      tags: [],
    })
  })

  it("says what to write for a value that YAML reads another way", () => {
    expect(() => read(["title: Styles: how they merge"])).toThrow(
      'page.md:2: a value with ": " in it is written in quotes: title: "Styles: how they merge"'
    )
    expect(() => read(["title: x", "keywords: [a, @layer]"])).toThrow(
      'page.md:3: a value that starts with @ is written in quotes, as "@…"'
    )
    expect(() => read(["title: x", "title: y"])).toThrow(
      "page.md:3: title is set twice"
    )
    expect(() => read(["title: 'x"])).toThrow(/page\.md:2: Missing closing/)
    expect(() => read(["- stray"])).toThrow(
      "page.md: frontmatter is `key: value` lines"
    )
  })

  it("refuses a value of another kind, with the kind it takes", () => {
    expect(() => read(["title: x", 'order: "3"'])).toThrow(
      'page.md:3: order is "3", which is text; it takes a number, as in order: 3'
    )
    expect(() => read(["title: x", "draft: yes"])).toThrow(
      'page.md:3: draft is "yes"; it takes true or false'
    )
    expect(() => read(["title: x", "status: done"])).toThrow(
      'page.md:3: status is "done"; it is one of planned, partial'
    )
    expect(() => read(["title: x", "tags: one"])).toThrow(
      "page.md:3: tags is text; it takes a list of words, as in tags: [one, two]"
    )
    expect(() => read(["title: x", "tags: [[a]]"])).toThrow(
      "page.md:3: tags is a list; it takes a list of words"
    )
    expect(() => read(["title: [a]"])).toThrow(
      "page.md:2: title is a list; it takes text"
    )
    expect(() => read(["title: x", "order: {a: 1}"])).toThrow(
      "page.md:3: order is a group of keys; it takes a number"
    )
    expect(() => read(["title: x", "draft: [a]"])).toThrow(
      "page.md:3: draft is a list; it takes true or false"
    )
    expect(() => read(["title: x", "order: true"])).toThrow(
      'order is "true", which is true or false; it takes a number'
    )
    expect(() => read(["title: x", "order: [1]"])).toThrow("it takes a number")
  })

  it("needs the fields a page must have, unless it is asked for a part", () => {
    expect(() => read(["order: 1"])).toThrow(
      "page.md: frontmatter needs a title"
    )
    expect(() => read([""])).toThrow("page.md: frontmatter needs a title")
    expect(read(["order: 1"], true).values).toEqual({ order: 1 })
    expect(read([""], true).values).toEqual({})
  })

  it("hands back the keys it has no field for, each with its line", () => {
    expect(
      read(["title: x", "icon: star", "meta:", "  a: 1", "empty:"]).own
    ).toEqual({
      values: { icon: "star", meta: { a: 1 }, empty: null },
      lines: { icon: 3, meta: 4, empty: 6 },
    })
  })
})

describe("a site's own frontmatter", () => {
  const FIELDS = { title: { type: "text" }, order: { type: "number" } } as const
  const own = (values: Record<string, unknown>) => ({
    values,
    lines: Object.fromEntries(
      Object.keys(values).map((key, index) => [key, index + 2])
    ),
  })
  /** A schema as any library that follows Standard Schema gives one: `icon` is text. */
  const schema = {
    "~standard": {
      version: 1 as const,
      vendor: "test",
      validate: (value: unknown) => {
        const { icon, ...rest } = value as Record<string, unknown>
        const issues = [
          ...(typeof icon === "string"
            ? []
            : [{ message: "takes text", path: ["icon"] }]),
          ...Object.keys(rest).map((key) => ({
            message: "is not a field",
            path: [{ key }],
          })),
        ]
        return issues.length > 0 ? { issues } : { value: { icon } }
      },
    },
  }

  it("refuses a key no field answers to, with the one it may have meant", async () => {
    await expect(
      ownData(
        own({ oder: 3, colour: "red" }),
        FIELDS,
        undefined,
        "page.md",
        "frontmatter.docs"
      )
    ).rejects.toThrow(
      'page.md:2: unknown key "oder"; did you mean order?\n' +
        'page.md:3: unknown key "colour"\n' +
        "A field of the site's own is declared in the configuration's frontmatter.docs."
    )
    await expect(
      ownData(own({}), FIELDS, undefined, "page.md", "frontmatter.docs")
    ).resolves.toBeUndefined()
  })

  it("gives the site's schema the keys, and takes what it returns as the page's data", async () => {
    await expect(
      ownData(
        own({ icon: "star" }),
        FIELDS,
        schema,
        "page.md",
        "frontmatter.docs"
      )
    ).resolves.toEqual({ icon: "star" })
    await expect(
      ownData(
        own({ icon: 3, extra: 1 }),
        FIELDS,
        schema,
        "page.md",
        "frontmatter.docs"
      )
    ).rejects.toThrow(
      "page.md:2: icon: takes text\npage.md:3: extra: is not a field"
    )
    // A schema may answer later, say nothing of where, and return nothing.
    const late = (result: StandardSchemaV1.Result<unknown>) => ({
      "~standard": {
        version: 1 as const,
        vendor: "test",
        validate: async () => result,
      },
    })
    await expect(
      ownData(
        own({}),
        FIELDS,
        late({ value: {} }),
        "page.md",
        "frontmatter.docs"
      )
    ).resolves.toBeUndefined()
    await expect(
      ownData(
        own({}),
        FIELDS,
        late({ issues: [{ message: "needs an icon" }] }),
        "page.md",
        "frontmatter.docs"
      )
    ).rejects.toThrow("page.md: needs an icon")
  })
})

const record = (
  page: string,
  text: string,
  heading?: string
): SearchRecord => ({
  id: page,
  href: `/docs/${page.toLowerCase()}`,
  page,
  section: "start",
  ...(heading ? { heading } : {}),
  text,
})

describe("search", () => {
  const records = [
    record("Merging", "Later entries replace earlier ones per longhand."),
    record(
      "Relations",
      "An anchor names the element whose state is read.",
      "Anchors"
    ),
    record("Tokens", "Merging tokens is not a thing."),
  ]

  it("ranks a title match above a body mention", () => {
    const hits = search(records, "merging")
    expect(hits.map((hit) => hit.record.page)).toEqual(["Merging", "Tokens"])
  })

  it("scores headings and returns a snippet around the match", () => {
    const [hit] = search(records, "anchor")
    expect(hit?.record.page).toBe("Relations")
    expect(hit?.snippet).toContain("anchor")
  })

  it("puts the page before its own sections on a title match", () => {
    const page = (heading?: string, text = "") =>
      ({
        id: heading ?? "page",
        href: "/docs/dialog",
        page: "Dialog",
        section: "components",
        heading,
        text,
      }) as SearchRecord
    const hits = search(
      [page("Notes per base", "a dialog on each base"), page()],
      "dialog"
    )
    expect(hits[0]?.record.heading).toBeUndefined()
  })

  it("ignores empty and one-letter queries, and respects the limit", () => {
    expect(search(records, " a ")).toEqual([])
    expect(search(records, "is", 1)).toHaveLength(1)
  })
})

describe("nav helpers", () => {
  it("flattens branches into reading order", () => {
    const groups: NavGroup[] = [
      {
        slug: "start",
        label: "Start",
        items: [
          { title: "One", href: "/docs/one" },
          {
            label: "More",
            items: [{ title: "Two", href: "/docs/two" }],
          },
        ],
      },
    ]
    expect(isBranch(groups[0]!.items[1]!)).toBe(true)
    expect(flattenNav(groups).map((item) => item.title)).toEqual(["One", "Two"])
  })
})

describe("createPages", () => {
  const pages = [
    { href: "/docs", title: "Home" },
    { href: "/docs/a", title: "A" },
    { href: "/docs/b", title: "B" },
  ] as PageMeta[]
  const document = { type: "root", children: [] } as never
  const index = createPages({ pages })
  const loadDocument = createDocuments({
    documents: { "./pages/index.json": async () => ({ default: document }) },
    prefix: "./pages/",
  })

  it("resolves splats and finds pages", () => {
    expect(index.pageHref(undefined)).toBe("/docs")
    expect(index.pageHref("/a/")).toBe("/docs/a")
    expect(index.findPage("/docs/b")?.title).toBe("B")
  })

  it("loads a document lazily and fails loudly for a missing one", async () => {
    await expect(loadDocument("/docs")).resolves.toBe(document)
    await expect(loadDocument("/docs/a")).rejects.toThrow(/no generated/)
  })

  it("walks neighbours in reading order", () => {
    expect(index.neighbours("/docs").next?.title).toBe("A")
    expect(index.neighbours("/docs/a")).toMatchObject({
      previous: { title: "Home" },
      next: { title: "B" },
    })
    expect(index.neighbours("/docs/missing")).toEqual({})
    expect(index.neighbours("/docs/b")).toEqual({ previous: pages[1] })
  })
})

describe("createPages, with a page per variant", () => {
  const variant = (id: string, isDefault: boolean) => ({
    id,
    label: id,
    name: id,
    of: "/docs/button",
    default: isDefault,
    siblings: [],
  })
  const pages = [
    { href: "/docs", title: "Home" },
    {
      href: "/docs/react/base/button",
      title: "Button",
      variant: variant("react/base", true),
    },
    {
      href: "/docs/vue/ark/button",
      title: "Button",
      variant: variant("vue/ark", false),
    },
    { href: "/docs/last", title: "Last" },
  ] as PageMeta[]
  const index = createPages({ pages })

  it("finds where a shared URL leads", () => {
    expect(index.defaultVariant("/docs/button")?.href).toBe(
      "/docs/react/base/button"
    )
    expect(index.defaultVariant("/docs/last")).toBeUndefined()
  })

  it("gives a variant its source's neighbours, each source once at its shared URL", () => {
    expect(index.neighbours("/docs/vue/ark/button")).toMatchObject({
      previous: { title: "Home" },
      next: { title: "Last" },
    })
    expect(index.neighbours("/docs").next?.href).toBe("/docs/button")
    expect(index.neighbours("/docs/last").previous?.href).toBe("/docs/button")
  })
})

describe("pageHeadings", () => {
  it("lists a document's second and third level headings", () => {
    const heading = (level: number) => ({
      id: `h${level}`,
      text: `Level ${level}`,
      level,
    })
    expect(
      pageHeadings({ headings: [1, 2, 3, 4].map(heading) } as never)
    ).toEqual([heading(2), heading(3)])
    expect(pageHeadings({} as never)).toEqual([])
  })
})

describe("stripNotes", () => {
  it("drops tool comments and keeps components", () => {
    expect(
      stripNotes(
        'a\n<!-- prettier-ignore -->\n```tsx\n<!-- ::install dev="x" -->\n'
      )
    ).toBe('a\n```tsx\n<!-- ::install dev="x" -->\n')
  })

  it("keeps a comment inside a sample", () => {
    const sample = "```html\n<App>\n  <!-- Your app -->\n</App>\n```\n"
    expect(stripNotes(`<!-- a note -->\n${sample}<!-- another -->\nb\n`)).toBe(
      `${sample}b\n`
    )
  })
})

describe("plainComponents", () => {
  it("swaps components that have a plain version and keeps the rest", () => {
    expect(
      plainComponents('a <!-- ::list size="2" --> b <!-- ::other -->', {
        list: (attributes) => `- ${attributes.size}`,
      })
    ).toBe("a - 2 b <!-- ::other -->")
  })
})

describe("the twins' plain markdown", () => {
  it("drops the page's own title, which the twin's header writes", () => {
    expect(withoutTitle("# Button\n\nText")).toBe("Text")
    expect(withoutTitle("Text\n# Later")).toBe("Text\n# Later")
  })

  it("drops a block's markers and keeps what is inside", () => {
    expect(
      plainBlocks(
        "<!-- ::start:tabs -->\n\n### Base UI\n\ncode\n\n<!-- ::end:tabs -->\n"
      )
    ).toBe("\n### Base UI\n\ncode\n\n")
  })

  it("makes links absolute, a docs page's pointing at its twin", () => {
    const site = "https://ui.example"
    expect(
      plainLinks(
        "[a](/docs/cli#add) [b](/docs) [c](/r/button.json) [d](https://x.y/z)",
        site
      )
    ).toBe(
      "[a](https://ui.example/docs/cli.md#add) [b](https://ui.example/docs/index.md) " +
        "[c](https://ui.example/r/button.json) [d](https://x.y/z)"
    )
    // Under another address, that address's pages are the ones with twins.
    expect(
      plainLinks("[a](/guide/cli) [b](/guide/) [c](/docs/cli)", site, "/guide")
    ).toBe(
      "[a](https://ui.example/guide/cli.md) [b](https://ui.example/guide/index.md) " +
        "[c](https://ui.example/docs/cli)"
    )
  })
})

describe("a block for one chat runtime", () => {
  it("takes its runtime as a name, and the twin heads it with that runtime", () => {
    const page = runtimeBlocks(
      "<!-- ::start:runtime tanstack-ai -->\nIts own hook.\n<!-- ::end:runtime -->"
    )
    expect(page).toContain('<!-- ::start:runtime name="tanstack-ai" -->')
    const runtimes = [{ id: "tanstack-ai", name: "TanStack AI" }]
    expect(plainRuntimes(page, runtimes)).toContain(
      "With TanStack AI:\nIts own hook."
    )
    // A runtime the site gave no name is headed by its id.
    expect(
      plainRuntimes('<!-- ::start:runtime name="another" -->\nText.', runtimes)
    ).toBe("With another:\nText.")
  })
})

describe("package managers", () => {
  it("names every manager, the command's name where it has no other", () => {
    expect(
      PACKAGE_MANAGERS.map((manager) => PACKAGE_MANAGER_NAMES[manager])
    ).toEqual(["npm", "pnpm", "Yarn", "Bun", "Vite+", "Deno"])
  })
})

describe("plainInstall", () => {
  it("turns the install component into npm commands for language models", () => {
    expect(
      plainInstall('a\n<!-- ::install packages="x y" dev="z" -->\nb')
    ).toBe("a\n```bash\nnpm install x y\nnpm install -D z\n```\nb")
    expect(plainInstall('<!-- ::install dev="z" -->')).toBe(
      "```bash\nnpm install -D z\n```"
    )
  })

  it("writes a command to run for every package manager", () => {
    expect(plainInstall('<!-- ::install run="tool@latest init" -->')).toBe(
      [
        "```bash",
        "# npm",
        "npx tool@latest init",
        "# pnpm",
        "pnpm dlx tool@latest init",
        "# yarn",
        "yarn dlx tool@latest init",
        "# bun",
        "bunx --bun tool@latest init",
        "# vp",
        "vpx tool@latest init",
        "# deno",
        "deno run -A npm:tool@latest init",
        "```",
      ].join("\n")
    )
    expect(plainInstall('<!-- ::install script="lint" -->')).toContain(
      "# npm\nnpm run lint\n# pnpm\npnpm lint"
    )
    expect(plainInstall('<!-- ::install exec="tool check" -->')).toContain(
      "# pnpm\npnpm exec tool check\n# yarn\nyarn tool check\n# bun\nbunx tool check\n# vp\nvp exec tool check"
    )
  })
})

describe("installLines", () => {
  it("installs the lockfile, scaffolds with create, and runs several commands and scripts", () => {
    expect(
      installLines("pnpm", {
        install: true,
        create: "vite-plus my-app",
        run: "a init; b check",
        script: "lint build",
      })
    ).toEqual([
      "pnpm install",
      "pnpm create vite-plus my-app",
      "pnpm dlx a init",
      "pnpm dlx b check",
      "pnpm lint",
      "pnpm build",
    ])
    expect(installLines("npm", { create: "vite-plus my-app" })).toEqual([
      "npm create vite-plus@latest -- my-app",
    ])
  })

  it("runs the project's scripts and several commands, one line each", () => {
    const request = {
      exec: "kirana-style check; vitest run",
      script: "lint build",
    }
    expect(installLines("npm", request)).toEqual([
      "npx kirana-style check",
      "npx vitest run",
      "npm run lint",
      "npm run build",
    ])
    expect(installLines("pnpm", request).slice(2)).toEqual([
      "pnpm lint",
      "pnpm build",
    ])
    expect(installLines("deno", { script: "dev" })).toEqual(["deno task dev"])
    expect(installLines("vp", { script: "dev" })).toEqual(["vp run dev"])
  })

  it("gives Deno each package as an npm: specifier", () => {
    expect(installLines("deno", { packages: "x y", dev: "z" })).toEqual([
      "deno add npm:x npm:y",
      "deno add -D npm:z",
    ])
    expect(installLines("bun", { dev: "z" })).toEqual(["bun add -d z"])
  })

  it("installs with Vite+'s own commands, which drive the project's package manager", () => {
    expect(
      installLines("vp", {
        packages: "x",
        dev: "z",
        run: "t init",
        exec: "t check",
      })
    ).toEqual(["vp add x", "vp add -D z", "vpx t init", "vp exec t check"])
  })

  it("names a create- package as each manager scaffolds with it", () => {
    const create = "vite-plus vite:monorepo --directory my-app"
    expect(installLines("npm", { create })).toEqual([
      "npm create vite-plus@latest -- vite:monorepo --directory my-app",
    ])
    expect(installLines("pnpm", { create })).toEqual([
      "pnpm create vite-plus vite:monorepo --directory my-app",
    ])
    expect(installLines("bun", { create })).toEqual([
      "bun create vite-plus vite:monorepo --directory my-app",
    ])
    expect(installLines("deno", { create })).toEqual([
      "deno run -A npm:create-vite-plus vite:monorepo --directory my-app",
    ])
  })
})

describe("generate", () => {
  let root: string
  const config = (check = false): DocsConfig => ({
    root,
    typesImport: "@/lib/content",
    generatedBy: "test",
    regenerateCommand: "regenerate",
    check,
    site: {
      url: "https://example.test",
      fullTitle: "Example docs",
      llms: ["# Example", ""],
    },
    plain: { cards: () => "- a plain list" },
  })

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "kirana-docs-"))
    await mkdir(join(root, "content/docs/start"), { recursive: true })
    await mkdir(join(root, "content/blog"), { recursive: true })
    await writeFile(
      join(root, "content/docs/sections.json"),
      JSON.stringify([{ slug: "start", label: "Start" }])
    )
    await writeFile(
      join(root, "content/docs/index.md"),
      "---\ntitle: Home\ndescription: The start.\nsection: start\norder: 1\n---\n\n# Home\n\nWelcome.\n"
    )
    await writeFile(
      join(root, "content/docs/start/install.md"),
      [
        "---",
        "title: Install",
        "description: Get it.",
        "section: start",
        "order: 2",
        "kind: cli",
        "keywords: [setup, monorepo]",
        "---",
        "",
        "# Install",
        "",
        "<!-- ::cards -->",
        "",
        "## Steps",
        "",
        '```ts file="a.ts" {1}',
        "const a = 1",
        "```",
        "",
        "> [!NOTE] Heads up",
        "> Inside a callout.",
        "",
        "> A quote with code:",
        ">",
        "> ```sh",
        "> bun add x",
        "> ```",
        "",
        "- a list item",
        "",
        "  ```css",
        "  a { color: red }",
        "  ```",
        "",
        "A claim.[^1]",
        "",
        "[^1]: A footnote.",
        "",
      ].join("\n")
    )
    await writeFile(
      join(root, "content/blog/hello.md"),
      "---\ntitle: Hello\nsummary: First.\ndate: 2026-09-01\nauthor: Someone\n---\n\n# Hello\n\n## Part\n\nText.\n"
    )
    await writeFile(
      join(root, "content/blog/covered.md"),
      "---\ntitle: Covered\nsummary: Second.\ndate: 2026-09-02\nauthor: Someone\ncover: https://example.test/a.jpg\n---\n\nText.\n"
    )
    await writeFile(
      join(root, "content/blog/described.md"),
      "---\ntitle: Described\nsummary: Third.\ndate: 2026-09-03\nauthor: Someone\ncover: https://example.test/b.jpg\ncoverAlt: A picture\n---\n\nText.\n"
    )
  })
  afterEach(() => rm(root, { recursive: true, force: true }))

  it("writes the manifest, documents, highlight CSS, llms files and twins", async () => {
    await generate(config())
    const manifest = await readFile(
      join(root, "src/generated/content.gen.ts"),
      "utf8"
    )
    expect(manifest).toContain('"/docs/start/install"')
    expect(manifest).toContain('from "@/lib/content"')
    expect(manifest).toContain('"slug": "start"')
    expect(manifest).toContain('"kind": "cli"')
    expect(manifest).toContain('"cover": "https://example.test/a.jpg"')
    expect(manifest).toContain('"coverAlt": ""')
    expect(manifest).toContain('"coverAlt": "A picture"')
    expect(manifest).not.toContain("SEARCH")
    // What only search reads stays out of the manifest every page loads.
    expect(manifest).not.toContain("monorepo")
    // Where a page's source is, for a link to edit it.
    expect(manifest).toContain('"file": "content/docs/start/install.md"')
    // The nav lists a page by its title; its description is its page's alone.
    expect(manifest.slice(manifest.indexOf("export const NAV"))).not.toContain(
      "Get it."
    )
    const records = await readFile(
      join(root, "src/generated/search.gen.ts"),
      "utf8"
    )
    expect(records).toContain("export const SEARCH")
    expect(records).toContain('"/docs/start/install"')
    expect(records).toContain('"text": "Get it. setup monorepo ')
    const llms = await readFile(join(root, "public/llms.txt"), "utf8")
    expect(llms).toContain(
      "[Install](https://example.test/docs/start/install.md)"
    )
    const twin = await readFile(
      join(root, "public/docs/start/install.md"),
      "utf8"
    )
    expect(twin).toContain("- a plain list")
    expect(
      twin.startsWith(
        "# Install\nSource: https://example.test/docs/start/install"
      )
    ).toBe(true)
    const install = await readFile(
      join(root, "src/generated/pages/start/install.json"),
      "utf8"
    )
    expect(install).toContain("md-code")
    expect(install).toContain("md-callout")
    expect(install.match(/md-code/g)?.length).toBeGreaterThanOrEqual(3)
    await readFile(join(root, "src/generated/pages/blog/hello.json"), "utf8")
  })

  it("lists each variant source's variants for links, the default first", async () => {
    await writeFile(
      join(root, "content/docs/start/button.md"),
      "---\ntitle: Button\ndescription: Press it.\nsection: start\norder: 3\nvariants: [react/base, vue/ark]\n---\n\n# Button\n\nText.\n"
    )
    await generate({
      ...config(),
      variants: [
        { id: "react/base", label: "Base UI", name: "React with Base UI" },
        { id: "vue/ark", label: "Vue", name: "Vue" },
      ],
      defaultVariant: () => "vue/ark",
    })
    const links = await readFile(
      join(root, "src/generated/links.gen.ts"),
      "utf8"
    )
    expect(links).toContain("export const VARIANT_LINKS")
    expect(links.replace(/\s+/g, "")).toContain(
      '"/docs/start/button":["vue/ark","react/base"]'
    )
    expect(links).not.toContain("/docs/start/install")
    // The pages the links lead to are where `variantHref` says.
    await readFile(
      join(root, "src/generated/pages/start/vue/ark/button.json"),
      "utf8"
    )
  })

  const VARIANTS = [
    { id: "react/base", label: "Base UI", name: "React with Base UI" },
    { id: "vue/ark", label: "Vue", name: "Vue" },
  ]
  /** A source published per variant, in the fixture's one section. */
  const source = (name: string, body: string, more = "") =>
    writeFile(
      join(root, `content/docs/start/${name.toLowerCase()}.md`),
      `---\ntitle: ${name}\ndescription: About ${name}.\nsection: start\norder: 3\n${more}variants: [react/base, vue/ark]\n---\n\n# ${name}\n\n${body}\n`
    )
  const generated = (path: string) =>
    readFile(join(root, "src/generated", path), "utf8")

  it("publishes a variant's override in place of its narrowed source", async () => {
    await source("Button", "Text for both.", "new: true\n")
    await mkdir(join(root, "content/docs/start/button"))
    // Without frontmatter an override takes the source's; with it, its own.
    await writeFile(
      join(root, "content/docs/start/button/vue-ark.md"),
      "# Button\n\nVue's own page.\n"
    )
    await writeFile(
      join(root, "content/docs/start/button/react-base.md"),
      "---\ntitle: Button\ndescription: React's own.\nsection: start\norder: 3\n---\n\n# Button\n\nReact's own page.\n"
    )
    await generate({ ...config(), variants: VARIANTS })
    expect(await generated("pages/start/vue/ark/button.json")).toContain(
      "Vue's own page."
    )
    expect(await generated("pages/start/react/base/button.json")).toContain(
      "React's own page."
    )
    // An override is one variant's page, never a page of its own.
    await expect(generated("pages/start/button/vue-ark.json")).rejects.toThrow()
    // The manifest writes once what the variants share, and per page what only it has.
    const manifest = (await generated("content.gen.ts")).replace(/\s+/g, "")
    expect(manifest).toContain(
      '"shared":{"title":"Button","section":"start","order":3}'
    )
    expect(manifest).toContain(
      '["react/base","/docs/start/react/base/button",{"file":"content/docs/start/button/react-base.md","description":"React\'sown."}]'
    )
    expect(manifest).toContain(
      '["vue/ark","/docs/start/vue/ark/button",{"file":"content/docs/start/button/vue-ark.md","description":"AboutButton.","new":true}]'
    )
    const twin = await readFile(
      join(root, "public/docs/start/vue/ark/button.md"),
      "utf8"
    )
    expect(twin).toContain("For: Vue")
    expect(twin).toContain(
      "Also for: [Base UI](https://example.test/docs/start/react/base/button.md)"
    )
    expect(twin).toContain("Vue's own page.")
  })

  it("lists variant sources that share an order by their shared URLs, and marks a new page", async () => {
    await source("Button", "Text.", "new: true\n")
    await source("Alert", "Text.")
    // Two plain pages in one place fall back to their URLs too.
    for (const name of ["zebra", "apple"])
      await writeFile(
        join(root, `content/docs/start/${name}.md`),
        `---\ntitle: ${name}\ndescription: x\nsection: start\norder: 9\n---\n`
      )
    await generate({ ...config(), variants: VARIANTS })
    const manifest = (await generated("content.gen.ts")).replace(/\s+/g, "")
    expect(manifest).toContain(
      'ORDER:readonlystring[]=["/docs","/docs/start/install","/docs/start/alert","/docs/start/button","/docs/start/apple","/docs/start/zebra"]'
    )
    expect(manifest).toContain(
      '{"title":"Button","href":"/docs/start/button","new":true}'
    )
    expect(manifest).toContain('"order":3,"new":true}')
  })

  it("refuses a variant the site does not have, and what the site's own check refuses", async () => {
    await source("Button", "Text.")
    await expect(
      generate({ ...config(), variants: [VARIANTS[0]!] })
    ).rejects.toThrow('content/docs/start/button.md: unknown variant "vue/ark"')
    const seen: string[] = []
    await expect(
      generate({
        ...config(),
        variants: VARIANTS,
        checkVariants: (href, ids) => {
          seen.push(`${href}: ${ids.join(" ")}`)
          return "the registry has no Vue button"
        },
      })
    ).rejects.toThrow(
      "content/docs/start/button.md: the registry has no Vue button"
    )
    expect(seen).toEqual(["/docs/start/button: react/base vue/ark"])
  })

  it("changes a variant's page for that variant, and tells every refusal together", async () => {
    await source("Button", "A sample.")
    await source("Alert", "A sample.")
    await generate({
      ...config(),
      variants: VARIANTS,
      rewrite: (page, id) => page.replace("A sample.", `A sample for ${id}.`),
    })
    expect(await generated("pages/start/vue/ark/button.json")).toContain(
      "A sample for vue/ark."
    )
    await expect(
      generate({
        ...config(),
        variants: VARIANTS,
        rewrite: (page, id, href) => {
          if (id === "vue/ark") throw new Error(`no Vue sample at ${href}`)
          return page
        },
      })
    ).rejects.toThrow(
      "content/docs/start/alert.md for vue/ark:\nno Vue sample at /docs/start/alert\n" +
        "content/docs/start/button.md for vue/ark:\nno Vue sample at /docs/start/button"
    )
  })

  it("reads inline code as its source in the search text", async () => {
    await writeFile(
      join(root, "content/docs/start/cli.md"),
      "---\ntitle: CLI\ndescription: The command.\nsection: start\norder: 4\n---\n\n# CLI\n\nWith `kirana-style ui`, add one.\n"
    )
    await generate(config())
    expect(await generated("search.gen.ts")).toContain(
      '"text": "With kirana-style ui, add one."'
    )
  })

  it("puts the docs and the blog under the addresses the site names", async () => {
    await generate({ ...config(), basePath: "/guide", blogPath: "/news" })
    const manifest = await generated("content.gen.ts")
    expect(manifest).toContain('"href": "/guide"')
    expect(manifest).toContain('"href": "/guide/start/install"')
    expect(manifest).toContain('"href": "/news/hello"')
    expect(manifest).not.toContain('"/docs')
    expect(manifest).not.toContain('"/blog')
    // Each page's document and twin are filed by its place under that address.
    await generated("pages/index.json")
    await generated("pages/start/install.json")
    await generated("pages/news/hello.json")
    const twin = await readFile(
      join(root, "public/guide/start/install.md"),
      "utf8"
    )
    expect(twin).toContain("Source: https://example.test/guide/start/install")
    await expect(
      readFile(join(root, "public/docs/start/install.md"), "utf8")
    ).rejects.toThrow()
    const llms = await readFile(join(root, "public/llms.txt"), "utf8")
    expect(llms).toContain("[Home](https://example.test/guide/index.md)")
    expect(llms).toContain(
      "[Install](https://example.test/guide/start/install.md)"
    )
    expect(
      await readFile(join(root, "public/llms-full.txt"), "utf8")
    ).toContain("the same source as https://example.test/guide.")
    expect(await generated("search.gen.ts")).toContain('"/guide/start/install"')
  })

  it("refuses an address that is the root, relative, or ends in a slash", async () => {
    for (const basePath of ["/", "guide", "/guide/", ""])
      await expect(generate({ ...config(), basePath })).rejects.toThrow(
        `basePath is ${JSON.stringify(basePath)}`
      )
    await expect(generate({ ...config(), blogPath: "/" })).rejects.toThrow(
      'blogPath is "/"'
    )
  })

  it("heads what it writes with the site's own generator and command", async () => {
    await generate(config())
    const css = await generated("highlight.css")
    expect(css).toContain("@generated by test from")
    expect(css).toContain("run `regenerate`.")
  })

  it("colours the site's own commands in a sentence, once the site names them", async () => {
    const page = join(root, "content/docs/start/cli.md")
    await writeFile(
      page,
      "---\ntitle: CLI\ndescription: x\nsection: start\norder: 4\n---\n\nRun `acme deploy`.\n"
    )
    await generate(config())
    expect(await generated("pages/start/cli.json")).not.toContain("th-command")
    await generate({ ...config(), highlight: { commands: ["acme"] } })
    expect(await generated("pages/start/cli.json")).toContain("th-command")
  })

  it("says a runtime's block for the runtimes the site names, and refuses another", async () => {
    const page = join(root, "content/docs/start/chat.md")
    await writeFile(
      page,
      "---\ntitle: Chat\ndescription: x\nsection: start\norder: 4\n---\n\n# Chat\n\n<!-- ::start:runtime tanstack-ai -->\nIts own hook.\n<!-- ::end:runtime -->\n"
    )
    await expect(generate(config())).rejects.toThrow(
      'content/docs/start/chat.md: unknown runtime "tanstack-ai"'
    )
    // On a page per variant, the frameworks row carries the runtimes' switch.
    await source(
      "Composer",
      "<!-- ::start:runtime tanstack-ai -->\nIts own hook.\n<!-- ::end:runtime -->"
    )
    await generate({
      ...config(),
      variants: VARIANTS,
      runtimes: [
        { id: "ai-sdk", name: "the AI SDK" },
        { id: "tanstack-ai", name: "TanStack AI" },
      ],
    })
    expect(
      await readFile(join(root, "public/docs/start/chat.md"), "utf8")
    ).toContain("With TanStack AI:\nIts own hook.")
    expect(
      await readFile(
        join(root, "public/docs/start/vue/ark/composer.md"),
        "utf8"
      )
    ).toContain('<!-- ::frameworks runtimes="ai-sdk,tanstack-ai" -->')
  })

  it("fails on a page's frontmatter with the file, the line and what to write", async () => {
    const page = join(root, "content/docs/start/bad.md")
    const write = (frontmatter: string) =>
      writeFile(page, `---\n${frontmatter}\n---\n\nText.\n`)
    await write("title: Styles: how they merge\ndescription: x\nsection: start")
    await expect(generate(config())).rejects.toThrow(
      'content/docs/start/bad.md:2: a value with ": " in it is written in quotes: title: "Styles: how they merge"'
    )
    await write("title: Bad\ndescription: x\nsection: start\noder: 3")
    await expect(generate(config())).rejects.toThrow(
      'content/docs/start/bad.md:5: unknown key "oder"; did you mean order?'
    )
    await write('title: Bad\ndescription: x\nsection: start\norder: "3"')
    await expect(generate(config())).rejects.toThrow(
      'content/docs/start/bad.md:5: order is "3", which is text; it takes a number'
    )
    await rm(page)
    await writeFile(
      join(root, "content/blog/bad.md"),
      "---\ntitle: Bad\nsummary: x\ndate: 2026-09-04\n---\n\nText.\n"
    )
    await expect(generate(config())).rejects.toThrow(
      "content/blog/bad.md: frontmatter needs an author"
    )
  })

  it("carries a site's own fields into the manifest, through the site's schema", async () => {
    /** As a schema library gives one: `icon` is text, and nothing else is a field. */
    const icon = {
      "~standard": {
        version: 1 as const,
        vendor: "test",
        validate: (value: unknown) => {
          const { icon: given, ...rest } = value as Record<string, unknown>
          const other = Object.keys(rest)[0]
          return other
            ? { issues: [{ message: "is not a field", path: [other] }] }
            : { value: typeof given === "string" ? { icon: given } : {} }
        },
      },
    }
    await writeFile(
      join(root, "content/docs/start/cli.md"),
      "---\ntitle: CLI\ndescription: x\nsection: start\norder: 4\nicon: terminal\n---\n\nText.\n"
    )
    await writeFile(
      join(root, "content/blog/hello.md"),
      "---\ntitle: Hello\nsummary: First.\ndate: 2026-09-01\nauthor: Someone\nicon: wave\n---\n\nText.\n"
    )
    await generate({ ...config(), frontmatter: { docs: icon, blog: icon } })
    const manifest = (await generated("content.gen.ts")).replace(/\s+/g, "")
    expect(manifest).toContain('"order":4,"data":{"icon":"terminal"}}')
    expect(manifest).toContain('"data":{"icon":"wave"}}')
    // A page with none of the site's fields has no `data`.
    expect(manifest).toContain('"order":2,"kind":"cli"}')
    // What the schema refuses fails the build, at the key's line.
    await writeFile(
      join(root, "content/docs/start/cli.md"),
      "---\ntitle: CLI\ndescription: x\nsection: start\ncolour: red\n---\n\nText.\n"
    )
    await expect(
      generate({ ...config(), frontmatter: { docs: icon } })
    ).rejects.toThrow("content/docs/start/cli.md:5: colour: is not a field")
  })

  it("check mode passes when fresh and fails when a file is stale", async () => {
    await generate(config())
    process.exitCode = 0
    await generate(config(true))
    expect(process.exitCode).toBe(0)
    await writeFile(join(root, "public/llms.txt"), "stale")
    await generate(config(true))
    expect(process.exitCode).toBe(1)
    process.exitCode = 0
  })

  it("removes documents of deleted pages", async () => {
    await generate(config())
    await rm(join(root, "content/docs/start/install.md"))
    await generate(config())
    await expect(
      readFile(join(root, "src/generated/pages/start/install.json"), "utf8")
    ).rejects.toThrow()
    // Its markdown twin goes too, or the old address keeps serving it.
    await expect(
      readFile(join(root, "public/docs/start/install.md"), "utf8")
    ).rejects.toThrow()
  })

  it("rejects sx= in prose, unknown sections and missing fields", async () => {
    const page = join(root, "content/docs/start/bad.md")
    await writeFile(
      page,
      "---\ntitle: Bad\ndescription: x\nsection: start\n---\n\n<div sx={a}>x</div>\n"
    )
    await expect(generate(config())).rejects.toThrow(/sx=/)
    await writeFile(
      page,
      "---\ntitle: Bad\ndescription: x\nsection: nope\n---\n"
    )
    await expect(generate(config())).rejects.toThrow(/unknown section/)
    await writeFile(page, "---\ntitle: Bad\nsection: start\n---\n")
    await expect(generate(config())).rejects.toThrow(/needs a description/)
  })
})

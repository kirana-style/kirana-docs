import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test"

import { generate } from "../src/generate.ts"
import type { DocsConfig } from "../src/generate.ts"

let root: string
const write = async (path: string, ...lines: string[]) => {
  const file = join(root, path)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, `${lines.join("\n")}\n`)
}
/** A docs page; its first line of text is line 6. */
const page = (name: string, ...lines: string[]) =>
  write(
    `content/docs/${name}.md`,
    "---",
    `title: ${name}`,
    "description: A page.",
    "section: start",
    "---",
    ...lines
  )
const post = (name: string, ...lines: string[]) =>
  write(
    `content/blog/${name}.md`,
    "---",
    `title: ${name}`,
    "summary: A post.",
    "date: 2026-09-01",
    "author: Someone",
    "---",
    ...lines
  )
const build = (own: Partial<DocsConfig> = {}) =>
  generate({
    root,
    typesImport: "@/lib/content",
    generatedBy: "test",
    regenerateCommand: "regenerate",
    site: { url: "https://example.test", fullTitle: "Example", llms: [] },
    ...own,
  })
/** What the build says is broken, a line each; none when it passes. */
const broken = async (own: Partial<DocsConfig> = {}): Promise<string[]> => {
  try {
    await build(own)
    return []
  } catch (error) {
    const [head, ...lines] = (error as Error).message.split("\n  ")
    expect(head).toBe("Links that go nowhere:")
    return lines
  }
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "kirana-docs-links-"))
  await write(
    "content/docs/sections.json",
    '[{ "slug": "start", "label": "Start" }]'
  )
  await page("index", "Welcome.")
  await page("guide/install", "## First steps", "", "Text.")
})
afterEach(() => rm(root, { recursive: true, force: true }))

describe("the links between pages", () => {
  it("pass when each goes somewhere, whatever way it is written", async () => {
    await post("hello", "## Part", "", "[the docs](/docs/guide/install)")
    await write("public/files/a b.pdf", "x")
    await write("public/shot.png", "x")
    await page(
      "links",
      "## Here",
      "",
      "[a](/docs) [b](/docs/) [c](/docs/index.md) [d](/docs/guide/install/)",
      "[e](/docs/guide/install.md#first-steps) [f](/docs/guide/install?tab=x#first-steps)",
      "[g](https://example.test/docs/guide/install#first-steps) [h](https://example.test)",
      "[i](#here) [j](#) [k](#top) [l](/docs/guide/install#:~:text=Text)",
      "[m](/blog) [n](/blog/hello#part) [o](/) [p](/llms.txt) [q](/files/a%20b.pdf)",
      "[r](https://other.test/docs/none) [s](//other.test/x) [t](mailto:a@b.test)",
      "[u](/pricing) ![a shot](/shot.png)"
    )
    expect(await broken()).toEqual([])
  })

  it("fail together, each with its file, its lines and the name it may have meant", async () => {
    await post("hello", "[gone](/blog/helo)")
    await page(
      "links",
      "[a](/docs/install) and",
      "",
      "- [b](/docs/guide/install#first-step)",
      "- [again](/docs/install)",
      "",
      "```md",
      "[a sample](/docs/install)",
      "```",
      "",
      "[c](https://example.test/docs/nothing/like/it) [d](#nowhere)",
      "",
      "![e](/none.png)"
    )
    expect(await broken()).toEqual([
      "content/docs/links.md:6,9: /docs/install: no such page; did you mean /docs/guide/install?",
      'content/docs/links.md:8: /docs/guide/install#first-step: the page has no heading "first-step"; did you mean first-steps?',
      "content/docs/links.md:15: https://example.test/docs/nothing/like/it: no such page",
      'content/docs/links.md:15: #nowhere: the page has no heading "nowhere"',
      "content/docs/links.md:17: /none.png: no such file in the site's public folder",
      "content/blog/hello.md:7: /blog/helo: no such page; did you mean /blog/hello?",
    ])
  })

  it("are written from the site's root, since a twin and a page resolve another way", async () => {
    await page("guide/index", "[a](install.md#first-steps)")
    await page("guide/next", "[a](./install) [b](../nothing.md)")
    expect((await broken()).sort()).toEqual([
      "content/docs/guide/index.md:6: install.md#first-steps: write it from the site's root, as /docs/guide/install#first-steps",
      'content/docs/guide/next.md:6: ../nothing.md: write it from the site\'s root, starting with "/"',
      "content/docs/guide/next.md:6: ./install: write it from the site's root, as /docs/guide/install",
    ])
  })

  it("are read wherever they stand: a heading, a table, a list, a callout, a note, a directive", async () => {
    await page(
      "links",
      "## See [a](/docs/a)",
      "",
      "| One |",
      "| --- |",
      "| [b](/docs/b) |",
      "",
      "> [!NOTE]",
      "> **[c](/docs/c)**",
      "",
      "A claim.[^1]",
      "",
      '<!-- ::card href="/docs/d" title="/docs of ours" -->',
      '<!-- ::pages index="/docs/e" -->',
      "",
      "[^1]: See [f](/docs/f)."
    )
    expect((await broken()).map((line) => line.split(": ")[1])).toEqual([
      "/docs/a",
      "/docs/b",
      "/docs/c",
      "/docs/d",
      "/docs/e",
      "/docs/f",
    ])
  })

  it("reach a heading inside a tab, and are told how a tab itself is opened", async () => {
    await page(
      "tabs",
      "<!-- ::start:tabs -->",
      "## Vite",
      "### Settings",
      "Text.",
      "## Webpack",
      "Text.",
      "<!-- ::end:tabs -->",
      "",
      "[a](#settings) [b](#vite)"
    )
    expect(await broken()).toEqual([
      'content/docs/tabs.md:14: #vite: "vite" is a tab, which ?tab=vite opens',
    ])
  })

  it("name no line for an address the source does not spell out", async () => {
    await page("links", "[a]({{fact:guide}}/none)")
    expect(await broken({ facts: { guide: "/docs/guide" } })).toEqual([
      "content/docs/links.md: /docs/guide/none: no such page",
    ])
  })

  it("take an anchor that is no valid encoding as it is written", async () => {
    await page("links", "[a](#100%)")
    expect(await broken()).toEqual([
      'content/docs/links.md:6: #100%: the page has no heading "100%"',
    ])
  })

  it("leave the blog's address to the site when it has no posts", async () => {
    await page("links", "[a](/blog/elsewhere)")
    expect(await broken()).toEqual([])
  })

  it("do not count a folder of twins as the page it is named after", async () => {
    await page("links", "[a](/docs/guide)")
    expect(await broken()).toEqual([
      "content/docs/links.md:6: /docs/guide: no such page",
    ])
  })
})

describe("the links of a page published per variant", () => {
  const variants = [
    { id: "react", label: "React", name: "React" },
    { id: "vue", label: "Vue", name: "Vue" },
  ] as unknown as NonNullable<DocsConfig["variants"]>

  it("reach what any variant has through the shared address, and are told once a source", async () => {
    await write(
      "content/docs/parts/button.md",
      "---",
      "title: Button",
      "description: A button.",
      "section: start",
      "variants: [react, vue]",
      "---",
      "[a](/docs/none) [b](#usage)",
      "",
      "## Usage"
    )
    await page(
      "links",
      "[a](/docs/parts/button#usage) [b](/docs/parts/button#none)"
    )
    expect(await broken({ variants })).toEqual([
      'content/docs/links.md:6: /docs/parts/button#none: the page has no heading "none"',
      "content/docs/parts/button.md:7: /docs/none: no such page",
    ])
  })
})

describe("what a site says of its own addresses", () => {
  it("answers for a page the engine does not write, and for all under one", async () => {
    await page(
      "links",
      "[a](/docs/old) [b](/tags/css) [c](/tags) [d](/pricng) [e](/robots.txt)"
    )
    await write("public/robots.txt", "x")
    expect(
      await broken({
        links: { addresses: ["/docs/old", "/tags/*", "/pricing"] },
      })
    ).toEqual([
      "content/docs/links.md:6: /tags: no such address",
      "content/docs/links.md:6: /pricng: no such address; did you mean /pricing?",
    ])
  })

  it("names the ids its components draw, by the page's address", async () => {
    await page("links", "[a](/docs/guide/install#row) [b](#row)")
    expect(
      await broken({ links: { ids: { "/docs/guide/install": ["row"] } } })
    ).toEqual(['content/docs/links.md:6: #row: the page has no heading "row"'])
  })

  it("turns the check off", async () => {
    await page("links", "[a](/docs/none)")
    expect(await broken({ links: false })).toEqual([])
  })
})

it("writes the pages before it fails, and fails a check of committed files too", async () => {
  await page("links", "[a](/docs/none)")
  await expect(build()).rejects.toThrow("Links that go nowhere")
  expect(
    await readFile(join(root, "src/generated/pages/links.json"), "utf8")
  ).toContain("/docs/none")
  await expect(build({ check: true })).rejects.toThrow("Links that go nowhere")
})

import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test"

import { generate, plainChanges } from "../src/generate.ts"
import type { DocsConfig } from "../src/generate.ts"
import { highlightCss } from "../src/highlight-css.ts"
import { highlightSource } from "../src/highlight.ts"
import { extensions } from "../src/markdown.ts"

const CODE = [
  "export default defineConfig({",
  "  preset: old(),",
  "  preset: scales(),",
  "  strict: true,",
  "})",
]

/** A fence with an info string, over `CODE` or the lines given. */
const fence = (info: string, lines: string[] = CODE) =>
  [`\`\`\`${info}`, ...lines, "```"].join("\n")

/** The one code block's properties, as the page's document carries them. */
const block = (markdown: string) => {
  const [node] = parseMarkdown(markdown, { extensions }).children
  return (node as { properties: Record<string, string> }).properties
}

/** The class each line has beside `th-line`, by its number, where it has one. */
const classes = (html: string) =>
  Object.fromEntries(
    [...html.matchAll(/<span class="th-line ([^"]+)" data-line="(\d+)">/g)].map(
      (match) => [match[2], match[1]]
    )
  )

describe("a block that shows a change", () => {
  it("marks its added and removed lines, and says which ones a copy leaves out", () => {
    const { html, removed, source, variant } = block(
      fence("ts add={3-4} remove={2}")
    )
    expect(classes(html!)).toEqual({
      2: "th-line--removed",
      3: "th-line--added",
      4: "th-line--added",
    })
    expect(removed).toBe("2")
    expect(variant).toBeUndefined()
    // The code is whole, in the document and in the markup.
    expect(source).toBe(CODE.join("\n"))
    expect(html!.replace(/<[^>]*>/g, "")).toBe(CODE.join("\n"))
    // A block that only adds leaves nothing out.
    expect(block(fence("ts add={3}"))).not.toHaveProperty("removed")
  })

  it("keeps its language's colours, the ones no grammar names included", () => {
    const tokens = (html: string) => html.match(/<span class="th-token[^<]*</g)
    const plain = tokens(block(fence("ts")).html!)
    expect(plain!.some((token) => token.includes("th-property"))).toBe(true)
    expect(tokens(block(fence("ts add={3} remove={2}")).html!)).toEqual(plain)
    // A highlighted line's names are coloured as well.
    expect(
      tokens(highlightSource(CODE.join("\n"), "ts", { highlightLines: [4] }))
    ).toEqual(plain)
  })

  it("reads the marks beside a file, a title and highlighted lines, in any order", () => {
    for (const info of [
      'ts file="kirana.config.ts" {5} add={3, 4} remove={2}',
      'ts add={3-4} {5} remove={2} file="kirana.config.ts"',
      'ts remove={2} add={4} file="kirana.config.ts" add={3} lines=5',
    ]) {
      const { html, file } = block(fence(info))
      expect(classes(html!), info).toEqual({
        2: "th-line--removed",
        3: "th-line--added",
        4: "th-line--added",
        5: "th-line--highlighted",
      })
      expect(file).toBe("kirana.config.ts")
    }
    // A line may be highlighted and added.
    expect(classes(block(fence("ts {3} add={3}")).html!)).toEqual({
      3: "th-line--highlighted th-line--added",
    })
  })

  it("takes a quoted value as text, and other blocks as they were", () => {
    const quoted = block(fence('ts title="Write add={9}" add={1}'))
    expect(quoted.title).toBe("Write add={9}")
    expect(classes(quoted.html!)).toEqual({ 1: "th-line--added" })
    expect(
      classes(block(fence('ts title="add={1}"')).html!)
    ).not.toHaveProperty("1", "th-line--added")
    // A word that is no mark: an attribute of the site's own, or the start of another.
    expect(block(fence("ts address=x add")).html).toBe(block(fence("ts")).html)
    expect(classes(block(fence("ts {2,4}")).html!)).toEqual({
      2: "th-line--highlighted",
      4: "th-line--highlighted",
    })
  })
})

describe("a mark that is wrong", () => {
  const refused = (info: string, lines?: string[]) => {
    try {
      block(fence(info, lines))
    } catch (error) {
      return (error as Error).message
    }
    return "accepted"
  }

  it("names a line the block does not have", () => {
    expect(refused("ts add={6}")).toBe(
      "```ts add={6}: there is no line 6: the block has 5 lines"
    )
    expect(refused("ts remove={1-99999999999}", ["one"])).toBe(
      "```ts remove={1-99999999999}: there is no line 99999999999: the block has 1 line"
    )
    // The empty end of a block is no line of it: nothing would be drawn there.
    expect(refused("ts add={2}", ["one", ""])).toContain("there is no line 2")
  })

  it("names a line that is added and removed", () => {
    expect(refused("ts add={1-3} remove={3}")).toBe(
      "```ts add={1-3} remove={3}: line 3 is both added and removed"
    )
  })

  it("says how a list is written", () => {
    for (const mark of [
      "add={}",
      "add={a}",
      "add={0}",
      "add={4-2}",
      "add={1,}",
      "add={1}{2}",
      "add={1",
      "add=3",
      'add="3"',
      "add = {3}",
      "add{3}",
    ])
      expect(refused(`ts ${mark}`), mark).toBe(
        `\`\`\`ts ${mark}: the lines are numbers and ranges from 1, as in add={1,3-5}`
      )
  })

  it("asks for the language first, which a mark would be taken for", () => {
    expect(refused("add={2}")).toBe(
      "```add={2}: a block's language comes before its marks, as in tsx add={2}"
    )
  })

  it("is refused where a block has no added or removed lines to draw", () => {
    expect(refused("bash add={1}")).toContain(
      "a terminal's lines are not added or removed"
    )
    expect(refused("console remove={1}")).toContain("a terminal's lines")
    expect(refused("diff add={1}")).toContain(
      "a diff marks its own lines, with + and -"
    )
    for (const kind of ["editor", "do", "dont"])
      expect(refused(`tsx ${kind} add={1}`)).toBe(
        `\`\`\`tsx ${kind} add={1}: a block marked ${kind} has no added or removed lines`
      )
  })
})

describe("the twin of a block that shows a change", () => {
  it("is a diff, its file and its highlighted lines kept", () => {
    expect(
      plainChanges(
        `Before.\n\n${fence('ts add={3} file="a.ts" remove={2} {5}')}\n\nAfter.`
      )
    ).toBe(
      [
        "Before.",
        "",
        '```diff file="a.ts" {5}',
        "  export default defineConfig({",
        "-   preset: old(),",
        "+   preset: scales(),",
        "    strict: true,",
        "  })",
        "```",
        "",
        "After.",
      ].join("\n")
    )
    expect(plainChanges(fence("ts add={1,2}", ["a", "", "", "b"]))).toBe(
      "```diff\n+ a\n+\n\n  b\n```"
    )
  })

  it("keeps a quote's and a list's own marks before the code", () => {
    expect(
      plainChanges(
        [
          "> ~~~ts add={2}",
          "> a",
          ">",
          "> b",
          "> ~~~",
          "",
          "1. ```ts remove={1}",
          "   a",
          "     b",
          "   ```",
          "",
          "- item",
          "",
          "  ```ts add={2}",
          "  a",
          "",
          "  b",
          "  ```",
        ].join("\n")
      )
    ).toBe(
      [
        "> ~~~diff",
        ">   a",
        "> +",
        ">   b",
        "> ~~~",
        "",
        "1. ```diff",
        "   - a",
        "       b",
        "   ```",
        "",
        "- item",
        "",
        "  ```diff",
        "    a",
        "  +",
        "    b",
        "  ```",
      ].join("\n")
    )
  })

  it("touches nothing else", () => {
    for (const markdown of [
      fence("ts {1}"),
      fence("diff", ["+ a", "- b"]),
      "Write `add={1}` after the language.",
      // A fence shown inside another is that block's text, in a quote too.
      ["````md", fence("ts add={1}", ["a"]), "````"].join("\n"),
      ["```md", "> ```ts add={1}", "> a", "> ```", "```"].join("\n"),
      // Text that looks like a block with a mark, and is none: the page's parse did not refuse it.
      ["    ```ts add={9}", "    a", "    ```"].join("\n"),
    ])
      expect(plainChanges(markdown)).toBe(markdown)
    // A block no line closes runs to the end.
    expect(plainChanges("```ts add={1}\na")).toBe("```diff\n+ a")
  })
})

describe("a page with a change", () => {
  let root: string
  const config = (): DocsConfig => ({
    root,
    typesImport: "@/lib/content",
    generatedBy: "test",
    regenerateCommand: "regenerate",
    site: { url: "https://example.test", fullTitle: "Docs", llms: ["# Docs"] },
  })
  const page = (body: string) =>
    writeFile(
      join(root, "content/docs/index.md"),
      `---\ntitle: Home\ndescription: Start.\nsection: start\n---\n\n# Home\n\n${body}\n`
    )
  const read = (path: string) => readFile(join(root, path), "utf8")

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "kirana-docs-"))
    await mkdir(join(root, "content/docs"), { recursive: true })
    await mkdir(join(root, "content/blog"), { recursive: true })
    await writeFile(
      join(root, "content/docs/sections.json"),
      JSON.stringify([{ slug: "start", label: "Start" }])
    )
  })
  afterEach(() => rm(root, { recursive: true, force: true }))

  it("has it as a diff in its twin and in the whole text, and out of the search", async () => {
    await page(`Change it.\n\n${fence('ts file="a.ts" add={3} remove={2}')}`)
    await generate(config())
    const diff =
      '```diff file="a.ts"\n  export default defineConfig({\n-   preset: old(),\n+   preset: scales(),'
    expect(await read("public/docs/index.md")).toContain(diff)
    expect(await read("public/llms-full.txt")).toContain(diff)
    const search = await read("src/generated/search.gen.ts")
    expect(search).toContain('"text": "Change it."')
    expect(search).not.toContain("scales")
    expect(await read("src/generated/pages/index.json")).toContain(
      '"removed":"2"'
    )
  })

  it("fails the build with its file, a post as a page", async () => {
    await page(fence("ts add={9}"))
    await expect(generate(config())).rejects.toThrow(
      "content/docs/index.md: ```ts add={9}: there is no line 9: the block has 5 lines"
    )
    await page("Text.")
    await writeFile(
      join(root, "content/blog/post.md"),
      `---\ntitle: Post\nsummary: x\ndate: 2026-09-04\nauthor: Someone\n---\n\n${fence("ts add={1} remove={1}")}\n`
    )
    await expect(generate(config())).rejects.toThrow(
      "content/blog/post.md: ```ts add={1} remove={1}: line 1 is both added and removed"
    )
  })
})

describe("the grounds of added and removed lines", () => {
  const css = highlightCss()
  /** The day and the night colour of the first `light-dark()` after a piece of the sheet. */
  const pair = (from: string) => {
    const [, day, night] = /light-dark\((#\w{6}), (#\w{6})\)/.exec(
      css.slice(css.indexOf(from))
    )!
    return [day!, night!] as const
  }
  const luminance = (hex: string) => {
    const [red, green, blue] = [1, 3, 5].map((at) => {
      const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
  }
  const contrast = (one: string, other: string) => {
    const [low, high] = [luminance(one), luminance(other)].sort((a, b) => a - b)
    return (high! + 0.05) / (low! + 0.05)
  }

  it("carry every token at 4.5:1 by day and night, whatever the frame's ground", () => {
    const names = [...css.matchAll(/^ +--th-([\w-]+): light-dark/gm)].map(
      (match) => match[1]!
    )
    expect(names).toContain("inserted")
    // By day the theme's own comment and string are too light for a grey tile already: they are
    // held to the values that pass on one.
    const day: Record<string, string> = {
      comment: "#57606a",
      string: "#08745b",
    }
    for (const line of ["added", "removed"]) {
      // Opaque, six digits with no alpha: what is under the line cannot change it.
      const ground = pair(`.th-line--${line} {`)
      for (const name of names) {
        const token = pair(`--th-${name}: `)
        for (const [scheme, colour] of [
          day[name] ?? token[0],
          token[1],
        ].entries())
          expect(
            contrast(colour, ground[scheme]!),
            `${name} on ${line}, ${scheme === 0 ? "day" : "night"}`
          ).toBeGreaterThanOrEqual(4.5)
      }
      // And it is seen on a white page, on a grey tile, and on both by night.
      for (const [scheme, frames] of [
        ["#ffffff", "#f3f3f5"],
        ["#0a0a0a", "#262626"],
      ].entries())
        for (const frame of frames) expect(ground[scheme]).not.toBe(frame)
    }
  })

  it("draw a sign as well, so a colour is never the only mark", () => {
    expect(css).toMatch(/\.th-line--added::after \{\s*content: "\+";/)
    expect(css).toMatch(/\.th-line--removed::after \{\s*content: "-";/)
  })
})

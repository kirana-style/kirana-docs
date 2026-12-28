import { extensions } from "@kirana-docs/core/markdown"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { FileTree, fileTreeDirectives } from "@/components/docs/file-tree"
import { proseComponents } from "@/components/docs/prose"
import { Docs, contrast, mount, reducedDurations, touchSize } from "./page.tsx"

const TREE = [
  "- src/",
  "  - routes/: a page each",
  "    - **`__root.tsx`**: what every page is drawn in",
  "    - index.tsx",
  "    - …",
  "  - app.css",
  "- public/",
  "- test",
  "  - a.test.ts",
  "- package.json: what the project is called, and the packages it is made with",
]

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({
  lines = TREE,
  marker = "files",
}: {
  lines?: string[]
  marker?: string
}) {
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(
            [
              `<!-- ::start:${marker} -->`,
              ...lines,
              "<!-- ::end:files -->",
            ].join("\n"),
            { extensions }
          )}
          components={proseComponents}
          directives={fileTreeDirectives}
        />
      </article>
    </Docs>
  )
}

const all = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(`article ${selector}`),
]
const folder = (name: string) =>
  all("summary").find((each) => each.textContent.startsWith(name))!
const opened = () =>
  all("details[open] > summary").map((each) => each.textContent)
/** The element that holds this text and no other. */
const said = (text: string) =>
  all("*").find(
    (each) => each.children.length === 0 && each.textContent === text
  )!
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()

it("draws a nested list as folders and files, every folder open", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written />)
  // Still a list, a folder's inside it.
  expect(all('[role="tree"], [role="treeitem"]')).toHaveLength(0)
  expect(all("ul").map((list) => list.getAttribute("role"))).toEqual(
    all("ul").map(() => "list")
  )
  expect(all("li")).toHaveLength(10)
  expect(opened()).toEqual(["src/", "routes/a page each", "test"])
  // A folder with nothing listed in it has nothing to fold.
  expect(said("public/").closest("summary")).toBeNull()
  // Inline code is a name as any other, not a tile in the tree.
  expect(all("code")).toHaveLength(0)
  // Files stand under each other, and further in than the folder that holds them.
  expect(box(said("index.tsx")).left).toBe(box(said("__root.tsx")).left)
  expect(box(said("index.tsx")).left).toBeGreaterThan(box(said("app.css")).left)
  expect(box(said("package.json")).left).toBe(box(said("public/")).left)
  // What is said of an entry is beside its name.
  const note = said("a page each")
  expect(box(note).left).toBeGreaterThan(box(said("routes/")).right)
  expect(box(note).top).toBe(box(said("routes/")).top)
})

it("marks the entry the text is about, and says that there are more files", async () => {
  await mount(<Written />)
  const [marked] = all("strong")
  expect(marked!.textContent).toBe("__root.tsx")
  const row = marked!.closest("li")!
  expect(style(row).backgroundColor).not.toBe("rgba(0, 0, 0, 0)")
  expect(style(said("index.tsx").closest("li")!).backgroundColor).toBe(
    "rgba(0, 0, 0, 0)"
  )
  expect(said("…").getAttribute("aria-hidden")).toBe("true")
  expect(said("More files")).toBeDefined()
})

it("folds and unfolds a folder from the keyboard and with a press", async () => {
  await mount(<Written />)
  await userEvent.tab()
  expect(document.activeElement).toBe(folder("src/"))
  expect(style(folder("src/")).outlineStyle).not.toBe("none")
  await userEvent.keyboard("{Enter}")
  expect(opened()).not.toContain("src/")
  expect(said("app.css").checkVisibility()).toBe(false)
  // What is folded away is no stop.
  await userEvent.tab()
  expect(document.activeElement).toBe(folder("test"))
  await userEvent.click(folder("src/"))
  expect(opened()).toContain("src/")
  expect(said("app.css").checkVisibility()).toBe(true)
  expect(touchSize(folder("src/")).height).toContain("2.75rem")
  const chevron = folder("src/").querySelector("svg")!
  expect(reducedDurations(chevron)).toEqual(["0s"])
})

it("starts folded when it is told to, but for what holds the marked entry", async () => {
  await mount(<Written marker="files closed" />)
  expect(opened()).toEqual(["src/", "routes/a page each"])
  expect(said("a.test.ts").checkVisibility()).toBe(false)
})

it("takes a site's words, and draws nothing for a block with no list", async () => {
  await mount(
    <FileTree words={{ more: "Weitere Dateien" }}>
      <ul>
        <li>…</li>
      </ul>
    </FileTree>
  )
  expect(document.body.textContent).toContain("Weitere Dateien")
  await mount(<Written lines={["Only text."]} />)
  expect(document.querySelector("article")!.textContent).toBe("")
})

it("runs from the right where the page does", async () => {
  document.documentElement.dir = "rtl"
  await browser.viewport(1280, 800)
  await mount(<Written marker="files closed" />)
  expect(box(said("app.css")).right).toBeLessThan(box(said("src/")).right)
  const mark = (name: string) => folder(name).querySelector("svg")!
  expect(box(mark("src/")).left).toBeGreaterThan(box(said("src/")).right)
  // Folded, it points along the line, which runs to the left; open, down.
  expect(style(mark("test")).rotate).toBe("180deg")
  expect(style(mark("src/")).rotate).toBe("90deg")
})

it("fits a phone, a note under its name where there is no room, readable day and night", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Written
      lines={[
        ...TREE,
        "- a-file-with-a-very-long-name-that-has-no-room-on-a-phone.test.tsx: long",
      ]}
    />
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  const note = said(
    "what the project is called, and the packages it is made with"
  )
  const name = said("package.json")
  expect(box(note).top).toBeGreaterThanOrEqual(box(name).bottom)
  expect(box(note).left).toBe(box(name).left)
  const root = document.querySelector("article")!.firstElementChild!
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const [part, on] of [
      [name, root],
      [note, root],
      [said("…"), root],
      ...[...all("strong")[0]!.parentElement!.children].map((each) => [
        each,
        all("strong")[0]!.closest("li")!,
      ]),
    ] as [Element, Element][])
      await expect
        .poll(() => contrast(part, on), {
          message: `${scheme}: ${part.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

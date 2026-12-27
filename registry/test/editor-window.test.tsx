import { highlightCss } from "@kirana-docs/core/highlight-css"
import { extensions } from "@kirana-docs/core/markdown"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { beforeAll, expect, it, vi } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { EditorWindow, editorComponents } from "@/components/docs/editor-window"
import { proseComponents } from "@/components/docs/prose"
import { Docs, contrast, mount, touchSize } from "./page.tsx"

// The engine's stylesheet, which a site's content step writes to a file it loads.
beforeAll(() => {
  const sheet = document.createElement("style")
  sheet.textContent = highlightCss()
  document.head.append(sheet)
})

const FENCE = "```"

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({ lines }: { lines: string[] }) {
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(lines.join("\n"), { extensions })}
          components={{ ...proseComponents, ...editorComponents }}
        />
      </article>
    </Docs>
  )
}

const one = <E extends Element = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!
const all = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
]
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()
const rows = () => all("pre > code > span")
/** A row's parts: its number, its code, and its hint where it has one. */
const parts = (row: Element) => [...row.children] as HTMLElement[]

/** As a page writes it: a note after `//:` at a line's end is what the editor says of the line. */
const BUTTON = [
  "const button = css({ //: flex · gap 8",
  "  /* The colour is a pair,",
  "     one for the day and one for the night. */",
  "  color: theme.primary, //: color blue",
  "})",
  "",
  "export { button }",
]
/** The same code as a reader copies it. */
const CODE = [
  "const button = css({",
  "  /* The colour is a pair,",
  "     one for the day and one for the night. */",
  "  color: theme.primary,",
  "})",
  "",
  "export { button }",
]

it("draws an editor block as a window: its file in the bar, its lines numbered", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={[
        `${FENCE}tsx editor file="src/components/button.styles.ts"`,
        ...BUTTON,
        FENCE,
      ]}
    />
  )
  const figure = one("figure")
  expect(figure.getAttribute("data-variant")).toBe("editor")
  expect(one("figcaption").textContent).toBe("src/components/button.styles.ts")
  // A frame on the page's own ground, with none of a browser's margins round a figure.
  expect(style(figure).marginLeft).toBe("0px")
  expect(style(figure).borderTopWidth).toBe("1px")
  expect(style(figure).backgroundColor).toBe(
    style(document.documentElement).backgroundColor
  )
  // Three dots say "a window", to the eye alone, then a drawing for code.
  const lights = one("figcaption > span")
  expect(lights.getAttribute("aria-hidden")).toBe("true")
  expect(lights.childElementCount).toBe(3)
  expect(one("figcaption svg").childElementCount).toBeGreaterThan(0)

  // One row a line, the empty one too, each with its number drawn before it.
  expect(rows()).toHaveLength(CODE.length)
  for (const [index, row] of rows().entries()) {
    const [number, code] = parts(row)
    expect(number!.getAttribute("aria-hidden")).toBe("true")
    expect(number!.textContent).toBe("")
    expect(getComputedStyle(number!, "::before").content).toBe(
      "counter(editor-line)"
    )
    expect(style(number!).userSelect).toBe("none")
    expect(box(number!).right).toBeLessThanOrEqual(box(code!).left)
    expect(box(row).height).toBe(box(rows()[0]!).height)
    if (index > 0) expect(box(row).top).toBe(box(rows()[index - 1]!).bottom)
  }
  expect(style(one("pre")).counterReset).toBe("editor-line 0")
  expect(style(rows()[0]!).counterIncrement).toBe("editor-line 1")
  // The numbers end on one line down the window, right-aligned.
  expect(style(parts(rows()[0]!)[0]!).textAlign).toBe("end")

  // The code is the engine's, coloured by its stylesheet, a token over two lines whole in each.
  expect(rows().map((row) => parts(row)[1]!.textContent)).toEqual(
    CODE.map((line) => line || " ")
  )
  const comment = rows().map((row) => row.querySelector(".th-comment"))
  expect(comment.map(Boolean)).toEqual([
    false,
    true,
    true,
    false,
    false,
    false,
    false,
  ])
  expect(style(comment[1]!).color).toBe(style(comment[2]!).color)
  const colours = new Set(
    all("pre .th-token").map((token) => style(token).color)
  )
  expect(colours.size).toBeGreaterThan(2)
  expect(style(one("pre")).fontFamily).toContain("monospace")
})

it("writes a hint after its line, quieter than the code, and out of what is copied", async () => {
  const written = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockResolvedValue(undefined)
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={[`${FENCE}tsx editor file="button.ts"`, ...BUTTON, FENCE]}
    />
  )
  const hints = rows().map((row) => parts(row)[2]?.textContent)
  expect(hints).toEqual([
    "flex · gap 8",
    undefined,
    undefined,
    "color blue",
    undefined,
    undefined,
    undefined,
  ])
  // The note is no longer in the code.
  expect(one("pre").textContent).not.toContain("//:")
  const [, code, hint] = parts(rows()[0]!)
  expect(box(hint!).left).toBeGreaterThan(box(code!).right)
  expect(box(hint!).top).toBeGreaterThanOrEqual(box(rows()[0]!).top)
  expect(box(hint!).bottom).toBeLessThanOrEqual(box(rows()[0]!).bottom)
  expect(style(hint!).color).not.toBe(style(one("pre")).color)
  expect(style(hint!).fontStyle).toBe("italic")
  // A reader who selects the code does not take the hints, nor the numbers.
  expect(style(hint!).userSelect).toBe("none")
  const selection = getSelection()!
  selection.selectAllChildren(one("pre"))
  expect(selection.toString()).toBe(CODE.join("\n").replace("\n\n", "\n \n"))
  selection.removeAllRanges()

  // And the button copies the code as it is run.
  const copy = one("figcaption button")
  expect(copy.getAttribute("aria-label")).toBe("Copy code")
  await userEvent.click(copy)
  await expect.poll(() => one("[aria-live]").textContent).toBe("Copied")
  expect(written).toHaveBeenCalledWith(CODE.join("\n"))
})

it("draws every other block as the code block does", async () => {
  await mount(
    <Written
      lines={[
        `${FENCE}ts file="src/theme.ts"`,
        "const a = 1 //: not a hint here",
        FENCE,
        "",
        `${FENCE}bash`,
        "bun add react",
        FENCE,
        "",
        `${FENCE}tsx editor`,
        "const b = 2",
        FENCE,
      ]}
    />
  )
  expect(
    all("figure").map((figure) => figure.getAttribute("data-variant"))
  ).toEqual([null, "terminal", "editor"])
  // A block that is no editor's keeps its text as written, with no rows of its own.
  expect(all("pre")[0]!.textContent).toBe("const a = 1 //: not a hint here")
  expect(all("pre")[0]!.querySelector("code > span[aria-hidden]")).toBeNull()
  // A window with no file is named by its language, as a snippet is.
  expect(all("figcaption").map((caption) => caption.textContent)).toEqual([
    "src/theme.ts",
    "Terminal",
    "TSX",
  ])
})

it("is a window on its own too, with hints as a list, as JSON, or none it can read", async () => {
  await mount(
    <Docs>
      <EditorWindow
        html={"a\nb"}
        source={"a\nb"}
        lang="ts"
        title="A sketch"
        hints={[
          { line: 1, text: "second" },
          { line: 1, text: "again" },
          { line: 7, text: "no such line" },
        ]}
        words={{ copy: "Salin kode" }}
      />
      <EditorWindow
        html="a"
        source="a"
        lang="ts"
        hints='[{"line":0,"text":"x"}]'
      />
      <EditorWindow html="a" source="a" lang="ts" hints="{not json" />
      <EditorWindow html="a" source="a" lang="ts" />
    </Docs>
  )
  const windows = all("figure")
  const hints = (figure: Element) =>
    [...figure.querySelectorAll("pre > code > span")].map(
      (row) => row.children[2]?.textContent
    )
  expect(windows.map(hints)).toEqual([
    [undefined, "second · again"],
    ["x"],
    [undefined],
    [undefined],
  ])
  expect(windows[0]!.querySelector("figcaption")!.textContent).toBe("A sketch")
  expect(windows[0]!.querySelector("button")!.getAttribute("aria-label")).toBe(
    "Salin kode"
  )
  expect(windows[1]!.querySelector("button")!.getAttribute("aria-label")).toBe(
    "Copy code"
  )
})

it("keeps a phone's page from scrolling sideways: a long line scrolls in the window", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Written
      lines={[
        `${FENCE}tsx editor file="packages/kirana/npm/registry/src/against-installed-with-a-very-long-name.ts"`,
        'export const aVeryLongNameForAThing = defineTokens("theme", { primary: "blue" }) //: theme.primary · light-dark',
        "const b = 2",
        FENCE,
      ]}
    />
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  const panel = one("figcaption + div")
  expect(panel.scrollWidth).toBeGreaterThan(panel.clientWidth)
  expect(style(panel).overflowX).toBe("auto")
  // Every row is as wide as the longest, so the lines scroll together.
  expect(box(rows()[1]!).width).toBe(box(rows()[0]!).width)
  // The hint is at the long line's end, reached by scrolling, never squeezed under it.
  const hint = parts(rows()[0]!)[2]!
  expect(box(hint).top).toBeGreaterThanOrEqual(box(rows()[0]!).top)
  expect(box(hint).bottom).toBeLessThanOrEqual(box(rows()[0]!).bottom)
  panel.scrollLeft = panel.scrollWidth
  expect(box(hint).right).toBeLessThanOrEqual(box(panel).right)
  // The file's long name is cut, and the copy button stays in reach, at a finger's size.
  const label = one("figcaption > svg + span")
  expect(label.scrollWidth).toBeGreaterThan(label.clientWidth)
  expect(box(one("figcaption button")).right).toBeLessThanOrEqual(370)
  expect(touchSize(one("figcaption button"))).toEqual({
    width: ["2.75rem"],
    height: ["2.75rem"],
  })
})

it("is readable by day and by night", async () => {
  await mount(
    <Written
      lines={[
        `${FENCE}tsx editor file="src/components/button.styles.ts"`,
        ...BUTTON,
        'const label = "Save" //: a string',
        "const size = 12 + n",
        FENCE,
      ]}
    />
  )
  const figure = one("figure")
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    // What is read: the file's name, every word of the code, every hint, every number.
    const words = [
      one("figcaption > svg + span"),
      one("pre"),
      ...all("pre .th-token"),
      ...rows().flatMap((row) => [parts(row)[0]!, ...parts(row).slice(2)]),
      one("figcaption"),
      one("figcaption button"),
    ]
    expect(words.length).toBeGreaterThan(20)
    for (const element of words)
      await expect
        .poll(() => contrast(element, figure), {
          message: `${scheme}: ${element.className} ${element.textContent!.slice(0, 30)}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

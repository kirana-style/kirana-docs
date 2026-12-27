import { extensions } from "@kirana-docs/core/markdown"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"
import { page as browser } from "vite-plus/test/browser"

import { PropsTable, propsDirectives } from "@/components/docs/props-table"
import { proseComponents, proseDirectives } from "@/components/docs/prose"
import { Docs, contrast, mount } from "./page.tsx"

const encoded = (rows: unknown) => encodeURIComponent(JSON.stringify(rows))

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({ lines }: { lines: string[] }) {
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(lines.join("\n"), { extensions })}
          components={proseComponents}
          directives={{ ...proseDirectives, ...propsDirectives }}
        />
      </article>
    </Docs>
  )
}

const ROWS = [
  [
    "open",
    "boolean",
    "false",
    "Whether the dialog is open. Set it with `onOpenChange`.",
  ],
  [
    "onOpenChange",
    "(open: boolean, details: { reason: 'escape' | 'outside' | 'trigger' }) => void",
    "",
    "Called when the dialog asks to open or close.",
  ],
  ["children", "ReactNode"],
]
const props = (rows: unknown = ROWS) =>
  `<!-- ::props rows="${encoded(rows)}" -->`

const one = <E extends Element = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!
const all = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
]
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()

it("draws a prop to a row: its name, then its type, its default and what it does", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={["Before.", "", props(), "", "After."]} />)
  const table = one('[role="table"]')
  expect(table.getAttribute("aria-label")).toBe("Props")
  expect(all('[role="columnheader"]').map((cell) => cell.textContent)).toEqual([
    "Prop",
    "Type, default and what it does",
  ])
  const rows = all('[role="row"]').slice(1)
  expect(
    rows.map((row) => row.querySelector('[role="rowheader"]')!.textContent)
  ).toEqual(["open", "onOpenChange", "children"])
  // Every row has its name and one cell, so a screen reader counts two columns.
  for (const row of all('[role="row"]')) expect(row.childElementCount).toBe(2)

  const [open, change, children] = rows.map((row) =>
    row.querySelector<HTMLElement>('[role="cell"]')!
  )
  // The type, its default beside it, and what it does under them, its code set as code.
  expect(open!.children[0]!.textContent).toBe("booleandefault false")
  expect(open!.children[1]!.textContent).toBe(
    "Whether the dialog is open. Set it with onOpenChange."
  )
  expect(open!.querySelector("span > code")!.textContent).toBe("onOpenChange")
  expect(style(open!.querySelector("span > code")!).fontFamily).toContain(
    "monospace"
  )
  // No default and no description draw nothing in their place.
  expect(change!.children[0]!.childElementCount).toBe(0)
  expect(children!.childElementCount).toBe(1)
  expect(children!.textContent).toBe("ReactNode")

  // The name beside the rest, in the columns the header names.
  const [name, about] = [...rows[0]!.children]
  expect(box(about!).left).toBeGreaterThan(box(name!).right)
  expect(box(name!).top).toBe(box(about!).top)
  expect(box(name!).left).toBe(box(one('[role="columnheader"]')).left)
  expect(style(name!).fontFamily).toContain("monospace")
  // A rule between rows, and none doubled under the table's edge.
  expect(style(rows[0]!).borderTopWidth).toBe("1px")
  expect(style(all('[role="row"]')[0]!).borderTopWidth).toBe("0px")
  expect(style(table).borderTopWidth).toBe("1px")
})

it("stacks a prop's name over the rest on a phone, a long type breaking where it must", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Written
      lines={[
        props([
          ...ROWS,
          [
            "aVeryLongPropNameThatHasNoPlaceToBreakAtAllInsideItWhatsoever",
            "Record<string,ReadonlyArray<SomeVeryLongGenericTypeNameWithoutAnySpaces>>",
            "undefined",
            "A sentence with averyveryverylongwordthathasnoplacetobreakatallinsideitwhatsoever.",
          ],
        ]),
      ]}
    />
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  // No columns, so none are named, and the first row has no rule over it.
  expect(style(all('[role="row"]')[0]!).display).toBe("none")
  const rows = all('[role="row"]').slice(1)
  const [name, about] = [...rows[0]!.children]
  expect(box(about!).top).toBeGreaterThanOrEqual(box(name!).bottom)
  expect(box(about!).left).toBe(box(name!).left)
  // Everything stays inside the table.
  const table = one('[role="table"]')
  expect(table.scrollWidth).toBe(table.clientWidth)
  for (const cell of all('[role="rowheader"], [role="cell"] > span'))
    expect(box(cell).right).toBeLessThanOrEqual(box(table).right)
  expect(
    box(rows[3]!.querySelector('[role="rowheader"]')!).height
  ).toBeGreaterThan(30)
})

it("draws nothing for no rows, and says rows it cannot read", async () => {
  const { render } = await mount(
    <Written
      lines={["Before.", "", "<!-- ::props -->", "", props([]), "", "After."]}
    />
  )
  expect(document.querySelector('[role="table"]')).toBeNull()
  expect(document.querySelector("[data-problem]")).toBeNull()
  expect(all("article > p").map((p) => p.textContent)).toEqual([
    "Before.",
    "After.",
  ])

  // Not a list at all: the page says so where the table would be.
  render(<Written lines={['<!-- ::props rows="%5B%5Bopen" -->']} />)
  await expect
    .poll(() => document.querySelector("[data-problem]")?.textContent)
    .toBe("The props table could not be read. rows is not URI-encoded JSON.")
  expect(document.querySelector('[role="table"]')).toBeNull()
  // The attribute it names is set as code.
  expect(one("[data-problem] code").textContent).toBe("rows")

  // Some rows without a name: said, and the others are drawn under it.
  render(
    <Written
      lines={[
        props([
          ["open", "boolean"],
          ["", "string"],
        ]),
      ]}
    />
  )
  await expect
    .poll(() => document.querySelector("[data-problem]")?.textContent)
    .toBe(
      "The props table could not be read. 1 of the 2 rows in rows has no name."
    )
  expect(all('[role="rowheader"]').map((cell) => cell.textContent)).toEqual([
    "open",
  ])
  const problem = one("[data-problem]")
  expect(box(one('[role="table"]')).top - box(problem).bottom).toBe(16)
})

it("draws a prop that has only a name, or only a default, without an empty line", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={[
        props([["asChild"], ["size", "", "md"], ["id", "", "", "Its id."]]),
      ]}
    />
  )
  const cells = all('[role="cell"]')
  expect(cells.map((cell) => cell.childElementCount)).toEqual([0, 1, 1])
  expect(cells.map((cell) => cell.textContent)).toEqual([
    "",
    "default md",
    "Its id.",
  ])
  // The row is still two cells wide, its second one empty.
  expect(all('[role="row"]')[1]!.childElementCount).toBe(2)
})

it("says its words in a site's own language", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Docs>
      <PropsTable
        rows={encoded([["open", "boolean", "false"], [""]])}
        words={{
          label: "Properti",
          prop: "Nama",
          fallback: "bawaan",
          problem: "Tabel tidak terbaca.",
        }}
      />
    </Docs>
  )
  expect(one('[role="table"]').getAttribute("aria-label")).toBe("Properti")
  expect(one('[role="columnheader"]').textContent).toBe("Nama")
  expect(one('[role="cell"]').textContent).toBe("booleanbawaan false")
  expect(one("[data-problem]").textContent).toContain("Tabel tidak terbaca.")
})

it("is readable by day and by night", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={[props(), "", props([[""]])]} />)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    const texts = [
      ...all('[role="columnheader"]'),
      ...all('[role="rowheader"]'),
      ...all('[role="cell"] > span'),
      ...all('[role="cell"] > span > span'),
      ...all('[role="cell"] code'),
      one("[data-problem]"),
    ]
    expect(texts.length).toBeGreaterThan(8)
    for (const element of texts)
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent!.slice(0, 30)}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

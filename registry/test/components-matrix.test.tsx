import type { ReactNode } from "react"
import { renderToString } from "react-dom/server"
import { extensions } from "@kirana-docs/core/markdown"
import type { NavGroup, PageMeta } from "@kirana-docs/core/types"
import { ComponentDocsProvider } from "@kirana-docs/react/components"
import type { Combination } from "@kirana-docs/react/components"
import { DocsDocument } from "@kirana-docs/react/document"
import { css } from "@kirana-style/core"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import {
  ComponentsMatrix,
  componentsMatrixDirectives,
} from "@/components/docs/components-matrix"
import { proseComponents, proseDirectives } from "@/components/docs/prose"
import { Docs, contrast, mount, touchSize } from "./page.tsx"

const combination = (
  id: string,
  framework: string,
  base: string
): Combination => ({
  id,
  label: `${framework} · ${base}`,
  framework: { id: id.split("/")[0]!, label: framework },
  base,
})

const COMBINATIONS = [
  combination("react/base", "React", "Base UI"),
  combination("react/aria", "React", "React Aria"),
  combination("vue/reka", "Vue", "Reka UI"),
]

/** A component's pages, one per variant it is published in, each naming its siblings. */
function component(
  name: string,
  ids: string[],
  combinations: readonly Combination[] = COMBINATIONS,
  extra: Partial<PageMeta> = {}
): PageMeta[] {
  const of = `/docs/components/${name.toLowerCase().replaceAll(" ", "-")}`
  const href = (id: string) => `${of}/${id.replace("/", "-")}`
  const label = (id: string) =>
    combinations.find((each) => each.id === id)!.label
  return ids.map((id, index) => ({
    href: href(id),
    title: name,
    description: `The ${name}.`,
    section: "components",
    order: 1,
    ...extra,
    variant: {
      id,
      label: label(id),
      name,
      of,
      default: index === 0,
      siblings: ids
        .filter((other) => other !== id)
        .map((other) => ({
          id: other,
          label: label(other),
          href: href(other),
        })),
    },
  }))
}

const EVERY = ["react/base", "react/aria", "vue/reka"]
const PAGES: PageMeta[] = [
  ...component("Tooltip", EVERY),
  ...component("Button", EVERY, COMBINATIONS, { new: true }),
  ...component("Calendar", ["react/aria"]),
  ...component("Dialog", ["vue/reka", "react/base"]),
]

const NAV: NavGroup[] = [
  {
    slug: "components",
    label: "Components",
    items: [
      { title: "Components", href: "/docs/components" },
      { title: "Button", href: "/docs/components/button" },
      { title: "Calendar", href: "/docs/components/calendar" },
      { title: "Dialog", href: "/docs/components/dialog" },
      { title: "Tooltip", href: "/docs/components/tooltip" },
    ],
  },
]

const INDEX: PageMeta = {
  href: "/docs/components",
  title: "Components",
  description: "Every component.",
  section: "components",
  order: 0,
}

function Site({
  children,
  pages = PAGES,
  nav = NAV,
  combinations = COMBINATIONS,
}: {
  children: ReactNode
  pages?: readonly PageMeta[]
  nav?: readonly NavGroup[]
  combinations?: readonly Combination[]
}) {
  return (
    <Docs value={{ nav, pages }}>
      <ComponentDocsProvider value={{ combinations }}>
        <article style={{ maxWidth: 736, padding: 20 }}>{children}</article>
      </ComponentDocsProvider>
    </Docs>
  )
}

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({
  lines,
  page = INDEX,
  ...site
}: {
  lines: string[]
  page?: PageMeta
  pages?: readonly PageMeta[]
  nav?: readonly NavGroup[]
  combinations?: readonly Combination[]
}) {
  return (
    <Site {...site}>
      <DocsDocument
        document={parseMarkdown(lines.join("\n"), { extensions })}
        components={proseComponents}
        directives={{ ...proseDirectives, ...componentsMatrixDirectives }}
        page={page}
      />
    </Site>
  )
}

const all = <E extends Element = HTMLElement>(selector: string) => [
  ...document.querySelectorAll<E>(selector),
]
const one = <E extends Element = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()
const text = (elements: Element[]) => elements.map((each) => each.textContent)

const tabs = (list: string) =>
  all(`[role="tablist"][aria-label="${list}"] [role="tab"]`)
const open = (list: string) =>
  tabs(list).find((tab) => tab.getAttribute("aria-selected") === "true")
    ?.textContent
const heads = () => all('thead th[scope="col"]')
const names = () => text(all('tbody th[scope="row"] a'))
/** A row's cells as a screen reader hears them: a link's name, or what the cell says. */
const cells = (row: number) =>
  all(`tbody tr:nth-child(${row}) td`).map(
    (cell) =>
      cell.querySelector("a")?.getAttribute("aria-label") ??
      cell.querySelector(":scope > span > span:last-child")!.textContent
  )
const press = (list: string, name: string) =>
  userEvent.click(tabs(list).find((tab) => tab.textContent === name)!)

it("draws a framework's table from the pages: a tick a page, a dash none", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={["<!-- ::components-matrix -->"]} />)
  // What the table comes to, counted from the pages.
  expect(one("article > div > p").textContent).toBe(
    "4 components in 2 frameworks, on 3 bases. 2 of them are on every one."
  )
  // The first framework's table is open; the others and the overview are a tab away.
  expect(text(tabs("Framework"))).toEqual(["React", "Vue", "All frameworks"])
  expect(open("Framework")).toBe("React")
  expect(text(tabs("Components shown"))).toEqual([
    "All",
    "React Aria only",
    "Missing somewhere",
  ])
  expect(open("Components shown")).toBe("All")

  const table = one("table")
  expect(table.querySelector("caption")!.textContent).toBe(
    "Each component, and the bases it is on with React"
  )
  // A column is one of the framework's bases, with how many of the components it has.
  expect(text(heads())).toEqual([
    "Component",
    "BUBase UI3 of 4",
    "RAReact Aria3 of 4",
  ])
  expect(heads()[1]!.querySelector("[aria-hidden]")!.textContent).toBe("BU")
  // A row is a component, in the sidebar's order, its name a link to its own page.
  expect(names()).toEqual(["Button", "Calendar", "Dialog", "Tooltip"])
  expect(one('tbody th[scope="row"] a').getAttribute("href")).toBe(
    "/docs/components/button"
  )
  // A tick is the component's page there, named for a screen reader; a dash says there is none.
  expect(cells(1)).toEqual([
    "Button on React with Base UI",
    "Button on React with React Aria",
  ])
  expect(cells(3)).toEqual([
    "Dialog on React with Base UI",
    "Not on React with React Aria",
  ])
  const tick = one("tbody tr:nth-child(3) td a")
  expect(tick.getAttribute("href")).toBe("/docs/components/dialog/react-base")
  expect(tick.querySelector("svg")!.childElementCount).toBeGreaterThan(0)
  expect(tick.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true")
  expect(
    one("tbody tr:nth-child(3) td:last-child").querySelector("a")
  ).toBeNull()

  // A new component carries the sidebar's mark, and says so; one base's alone says whose.
  const [button, calendar] = all('tbody th[scope="row"]')
  expect(button!.textContent).toBe("Button New")
  expect(box(button!.querySelector("[title]")!).width).toBe(8)
  expect(calendar!.textContent).toBe("CalendarReact Aria only")
  // What a tick and a dash are is said under the table.
  expect(one("article > div > div > div > p").textContent).toBe(
    " Has a page there: the tick opens it– Not on that base"
  )
})

it("shows another framework's table, and every framework at once", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={["<!-- ::components-matrix -->"]} />)
  await press("Framework", "Vue")
  await expect.poll(() => open("Framework")).toBe("Vue")
  expect(text(heads())).toEqual(["Component", "RUReka UI3 of 4"])
  expect(cells(2)).toEqual(["Not on Vue with Reka UI"])
  expect(cells(3)).toEqual(["Dialog on Vue with Reka UI"])
  // The table is the open tab's panel.
  const panel = one("table").closest('[role="tabpanel"]')!
  expect(panel.getAttribute("aria-labelledby")).toBe(
    tabs("Components shown")[0]!.id
  )

  await press("Framework", "All frameworks")
  await expect
    .poll(() => text(heads()))
    .toEqual(["Component", "React2 bases", "Vue1 base"])
  expect(one("caption").textContent).toBe(
    "Each component, and how many of each framework's bases it is on"
  )
  // A mark is one of the framework's bases, filled where the component has a page.
  const cell = (row: number, column: number) =>
    one(`tbody tr:nth-child(${row}) td:nth-child(${column + 1})`)
  const marks = (row: number, column: number) =>
    [
      ...cell(row, column).querySelectorAll("span > span[aria-hidden] > span"),
    ].map((mark) => [
      mark.textContent,
      style(mark).backgroundColor !== "rgba(0, 0, 0, 0)",
    ])
  expect(marks(1, 1)).toEqual([
    ["BU", true],
    ["RA", true],
  ])
  expect(marks(3, 1)).toEqual([
    ["BU", true],
    ["RA", false],
  ])
  expect(marks(2, 2)).toEqual([["RU", false]])
  // Beside them, how many; and for a screen reader, the whole of it in words.
  const seen = (row: number, column: number) =>
    cell(row, column).querySelector("span > span[aria-hidden]:nth-child(2)")!
      .textContent
  expect([seen(1, 1), seen(3, 1), seen(2, 2)]).toEqual([
    "2 of 2",
    "1 of 2",
    "none",
  ])
  expect([cells(1), cells(2), cells(3)]).toEqual([
    ["On React with Base UI, React Aria", "On Vue with Reka UI"],
    ["On React with React Aria; not with Base UI", "Not on Vue"],
    ["On React with Base UI; not with React Aria", "On Vue with Reka UI"],
  ])
  expect(one("article > div > div > div > p").textContent).toBe(
    "A mark is one of the framework's bases, filled where the component has a page. A framework's name shows its bases by name."
  )
})

it("names the marks under a framework's name, which opens that framework's table", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={["<!-- ::components-matrix -->"]} />)
  await press("Framework", "All frameworks")
  await expect.poll(() => all("thead button")).toHaveLength(2)
  const [react, vue] = all("thead button")
  expect(react!.getAttribute("aria-label")).toBe(
    "React: show its bases by name"
  )
  expect(document.querySelector('[data-slot="tooltip-content"]')).toBeNull()

  // By the keyboard: the name is a stop, and its marks are said while it has the focus.
  react!.focus()
  await userEvent.keyboard("{Tab}")
  expect(document.activeElement).toBe(vue)
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
  expect(document.activeElement).toBe(react)
  await expect
    .poll(
      () => document.querySelector('[data-slot="tooltip-content"]')?.textContent
    )
    .toBe("BUBase UIRAReact Aria")
  await userEvent.keyboard("{Escape}")
  await expect
    .poll(() => document.querySelector('[data-slot="tooltip-content"]'))
    .toBeNull()

  // And under the pointer.
  await userEvent.hover(vue!)
  await expect
    .poll(
      () => document.querySelector('[data-slot="tooltip-content"]')?.textContent
    )
    .toBe("RUReka UI")
  await userEvent.click(vue!)
  await expect.poll(() => open("Framework")).toBe("Vue")
  expect(text(heads())).toEqual(["Component", "RUReka UI3 of 4"])
})

it("is worked from the keyboard: the two rows of choices, then the table's links", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={["<!-- ::components-matrix -->"]} />)
  await userEvent.tab()
  expect(document.activeElement).toBe(tabs("Framework")[0])
  await userEvent.keyboard("{ArrowRight}")
  await expect.poll(() => document.activeElement).toBe(tabs("Framework")[1])
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => open("Framework")).toBe("Vue")
  // One stop for each row of choices, and one for the panel each opens, as the site's tabs
  // have it.
  await userEvent.tab()
  expect(document.activeElement!.getAttribute("role")).toBe("tabpanel")
  await userEvent.tab()
  await expect
    .poll(() => document.activeElement)
    .toBe(tabs("Components shown")[0])
  await userEvent.keyboard("{End}")
  await expect
    .poll(() => document.activeElement)
    .toBe(tabs("Components shown").at(-1))
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => open("Components shown")).toBe("Missing somewhere")
  await userEvent.keyboard("{Home}{Enter}")
  await expect.poll(() => open("Components shown")).toBe("All")
  // Then the table's panel, a component's name, and its ticks.
  await userEvent.tab()
  expect(document.activeElement).toBe(one("table").closest('[role="tabpanel"]'))
  await userEvent.tab()
  expect(document.activeElement).toBe(one('tbody th[scope="row"] a'))
  await userEvent.tab()
  expect(document.activeElement!.getAttribute("aria-label")).toBe(
    "Button on Vue with Reka UI"
  )
  expect(
    style(document.activeElement!).outlineStyle +
      style(document.activeElement!).boxShadow
  ).not.toBe("nonenone")
})

it("narrows the rows to one base's own, or to what is missing somewhere", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={["<!-- ::components-matrix -->"]} />)
  await press("Components shown", "React Aria only")
  await expect.poll(names).toEqual(["Calendar"])
  await press("Components shown", "Missing somewhere")
  await expect.poll(names).toEqual(["Dialog"])
  // Kept when the framework changes; and said when nothing is missing.
  await press("Framework", "Vue")
  await expect.poll(names).toEqual([])
  expect(open("Components shown")).toBe("Missing somewhere")
  expect(one("table + p, [data-slot='table-container'] + p").textContent).toBe(
    "Every component is on each of these bases."
  )
  await press("Framework", "All frameworks")
  await expect.poll(names).toEqual(["Dialog"])
  await press("Components shown", "All")
  await expect.poll(names).toEqual(["Button", "Calendar", "Dialog", "Tooltip"])
})

it("offers no choice of one base's own where none is, or names none where they are several", async () => {
  await browser.viewport(1280, 800)
  const { render } = await mount(
    <Written
      lines={["<!-- ::components-matrix -->"]}
      pages={PAGES.filter((page) => page.title !== "Calendar")}
    />
  )
  expect(text(tabs("Components shown"))).toEqual(["All", "Missing somewhere"])
  expect(one("article > div > p").textContent).toBe(
    "3 components in 2 frameworks, on 3 bases. 2 of them are on every one."
  )
  render(
    <Written
      lines={["<!-- ::components-matrix -->"]}
      pages={[
        ...component("Calendar", ["react/aria"]),
        ...component("Sheet", ["vue/reka"]),
      ]}
    />
  )
  await expect
    .poll(() => text(tabs("Components shown")))
    .toEqual(["All", "One base only", "Missing somewhere"])
  expect(one("article > div > p").textContent).toBe(
    "2 components in 2 frameworks, on 2 bases. 0 of them are on every one."
  )
  // One component, one framework, one base: each is counted as one.
  render(
    <Written
      lines={["<!-- ::components-matrix -->"]}
      pages={component("Sheet", ["vue/reka"])}
    />
  )
  await expect
    .poll(() => one("article > div > p").textContent)
    .toBe("1 component in 1 framework, on 1 base. 1 of them is on every one.")
})

it("is of the section an attribute names, and nothing where a section has no component", async () => {
  const guide: PageMeta = { ...INDEX, href: "/docs/start", section: "start" }
  const { render } = await mount(
    <Written
      lines={["Before.", "", "<!-- ::components-matrix -->"]}
      page={guide}
    />
  )
  // The page's own section has no component: nothing is drawn, not an empty table.
  expect(document.querySelector("table")).toBeNull()
  expect(all("article > *")).toHaveLength(1)
  render(
    <Written
      lines={['<!-- ::components-matrix section="components" -->']}
      page={guide}
    />
  )
  await expect.poll(names).toEqual(["Button", "Calendar", "Dialog", "Tooltip"])
})

it("draws its ticks as links only once the page runs, where a site asks for that", () => {
  const made = (links?: string) =>
    renderToString(
      <Site>
        <ComponentsMatrix section="components" {...(links ? { links } : {})} />
      </Site>
    )
  const ticks = (html: string) =>
    html.match(/href="[^"]+\/react-[a-z]+"/g) ?? []
  // As a page made ahead has it: every page it knows is a link in it.
  expect(ticks(made())).toHaveLength(6)
  // Or none, for a site whose build would follow each: the tick says it in words.
  const late = made("hydrated")
  expect(ticks(late)).toHaveLength(0)
  expect(late).toContain("On React with Base UI")
  expect(late).toContain('href="/docs/components/button"')
})

it("has the links once such a page runs", async () => {
  await mount(
    <Site>
      <ComponentsMatrix section="components" links="hydrated" />
    </Site>
  )
  expect(cells(1)).toEqual([
    "Button on React with Base UI",
    "Button on React with React Aria",
  ])
})

const MANY = [
  combination("react/base", "React", "Base UI"),
  combination("react/aria", "React", "React Aria"),
  combination("react/kirana", "React", "Kirana Primitives"),
  combination("react/radix", "React", "Radix"),
  combination("react/ark", "React", "Ark UI"),
  combination("react/uisdk", "React", "ui-sdk"),
  combination("vue/reka", "Vue", "Reka UI"),
  combination("vue/ark", "Vue", "Ark UI"),
  combination("svelte/bits", "Svelte", "Bits UI"),
  combination("solid/ark", "Solid", "Ark UI"),
  combination("angular/primitives", "Angular", "NG Primitives"),
]

it("scrolls a wide table in its own box on a phone, the names staying in view", async () => {
  await browser.viewport(390, 800)
  const ids = MANY.map((each) => each.id)
  await mount(
    <Written
      lines={["<!-- ::components-matrix -->"]}
      combinations={MANY}
      nav={[]}
      pages={[
        ...component("Button", ids, MANY),
        ...component(
          "A component with a very long name",
          ids.slice(0, 4),
          MANY
        ),
        ...component("Navigation Menu", ids, MANY, { new: true }),
      ]}
    />
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  // Six bases do not fit: the table scrolls, in its own box.
  const scroller = one('[data-slot="table-container"]')
  expect(style(scroller).overflowX).toBe("auto")
  expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth)
  expect(heads()).toHaveLength(7)
  const name = one('tbody th[scope="row"]')
  const left = box(name).left
  scroller.scrollLeft = 200
  await expect.poll(() => box(heads()[1]!).left).toBeLessThan(left)
  // The components' names stay where they were, over the columns that pass under them.
  expect(box(name).left).toBe(left)
  expect(style(name).backgroundColor).toBe(
    style(document.documentElement).backgroundColor
  )
  // A long name breaks in its column, and does not take the table's width.
  expect(box(all('tbody th[scope="row"]')[1]!).width).toBeLessThanOrEqual(160)

  // More frameworks than fit are swiped through, the last brought into view by the keyboard.
  const list = one('[role="tablist"][aria-label="Framework"]')
  expect(list.scrollWidth).toBeGreaterThan(list.clientWidth)
  // It starts at its first tab, whole, not in the middle of the row.
  expect(
    list.querySelector('[role="tab"]')!.getBoundingClientRect().left
  ).toBeGreaterThanOrEqual(list.getBoundingClientRect().left)
  tabs("Framework")[0]!.focus()
  await userEvent.keyboard("{End}")
  await expect
    .poll(() => box(tabs("Framework").at(-1)!).right)
    .toBeLessThanOrEqual(box(list).right + 1)
  // The overview too.
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => heads()).toHaveLength(6)
  expect(document.documentElement.scrollWidth).toBe(390)
  // A tick and a framework's name have a finger's size.
  expect(touchSize(one("thead button")).height).toEqual(["2.75rem"])
  await press("Framework", "React")
  await expect.poll(() => heads()).toHaveLength(7)
  expect(touchSize(one("tbody td a")).height).toEqual(["2.75rem"])
})

it("says its words in a site's own language", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Site>
      <ComponentsMatrix
        section="components"
        words={{
          component: "Komponen",
          frameworks: "Kerangka",
          all: "Semua kerangka",
          every: "Semua",
          only: (base) => (base ? `Hanya ${base}` : "Hanya satu dasar"),
          page: (name, framework, base) =>
            `${name} di ${framework} dengan ${base}`,
          summary: (matrix) => `${matrix.rows.length} komponen.`,
          fresh: "Baru",
        }}
      />
    </Site>
  )
  expect(one("article > div > p").textContent).toBe("4 komponen.")
  expect(text(tabs("Kerangka"))).toEqual(["React", "Vue", "Semua kerangka"])
  expect(text(tabs("Components shown"))).toEqual([
    "Semua",
    "Hanya React Aria",
    "Missing somewhere",
  ])
  expect(heads()[0]!.textContent).toBe("Komponen")
  expect(cells(1)[0]).toBe("Button di React dengan Base UI")
  expect(all('tbody th[scope="row"]')[0]!.textContent).toBe("Button Baru")
  expect(all('tbody th[scope="row"]')[1]!.textContent).toBe(
    "CalendarHanya React Aria"
  )
})

const looks = {
  list: css({ backgroundColor: "rgb(240, 240, 255)" }),
  tab: css({ letterSpacing: "1px" }),
}

it("takes a site's own marks for the bases, and its look for the choices", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Site>
      <ComponentsMatrix
        section="components"
        mark={(column) =>
          column.id === "vue/reka" ? null : <i data-mark={column.id} />
        }
        listSx={looks.list}
        tabSx={looks.tab}
      />
    </Site>
  )
  const marks = (within: string) =>
    all(`${within} [data-mark]`).map((mark) => mark.dataset.mark)
  expect(marks("thead")).toEqual(["react/base", "react/aria"])
  // After the name of a component one base has alone, that base's mark, and the words for a
  // screen reader.
  const calendar = 'tbody tr:nth-child(2) th[scope="row"]'
  expect(marks(calendar)).toEqual(["react/aria"])
  expect(one(calendar).textContent).toBe("Calendar React Aria only")
  for (const list of all('[role="tablist"]'))
    expect(style(list).backgroundColor).toBe("rgb(240, 240, 255)")
  for (const tab of all('[role="tab"]'))
    expect(style(tab).letterSpacing).toBe("1px")

  await press("Framework", "All frameworks")
  await expect
    .poll(() => marks("tbody tr:first-child td"))
    .toEqual(["react/base", "react/aria"])
  // A base the site has no mark for keeps its letters.
  const vue = one("tbody tr:first-child td:last-child [aria-hidden] > span")
  expect(vue.textContent).toBe("RU")
  // Faint where the component has no page, with no box in either place.
  const drawn = all("tbody tr:nth-child(3) td:nth-child(2) [data-mark]").map(
    (each) => style(each.parentElement!)
  )
  expect(drawn.map((each) => Number(each.opacity) < 1)).toEqual([false, true])
  expect(drawn.map((each) => each.boxShadow)).toEqual(["none", "none"])

  // The tooltip over a framework's name has them too, and letters for the one without.
  const said = () => document.querySelector('[data-slot="tooltip-content"]')
  await userEvent.hover(all("thead button")[0]!)
  await expect
    .poll(() => said()?.querySelectorAll("[data-mark]").length)
    .toBe(2)
  expect(said()!.textContent).toBe("Base UIReact Aria")
  await userEvent.hover(all("thead button")[1]!)
  await expect.poll(() => said()?.textContent).toBe("RUReka UI")
})

it("is readable by day and by night", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={["<!-- ::components-matrix -->"]} />)
  const read = async (scheme: string, elements: Element[], on?: Element) => {
    for (const element of elements)
      await expect
        .poll(() => contrast(element, on), {
          message: `${scheme}: ${element.textContent!.slice(0, 30)}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    await press("Framework", "React")
    await expect.poll(() => heads()).toHaveLength(3)
    await read(scheme, [
      one("article > div > p"),
      ...tabs("Framework"),
      ...heads(),
      ...all("thead th > span:last-child"),
      ...all('tbody th[scope="row"] a'),
      ...all("tbody td a"),
      ...all("tbody td > span"),
      one("article > div > div > div > p"),
    ])
    // A filled mark is read on its own ground, and so is what one base has alone.
    const mark = one("thead th [aria-hidden] > span")
    await read(scheme, [mark], mark)
    const only = all('tbody th[scope="row"] > span').find(
      (each) => each.textContent === "React Aria only"
    )!
    await read(scheme, [only], only)
    for (const tab of tabs("Components shown"))
      await read(scheme, [tab], tab.closest('[role="tablist"]')!)

    await press("Framework", "All frameworks")
    await expect.poll(() => all("thead button")).toHaveLength(2)
    await read(scheme, [
      ...all("thead button"),
      ...all("tbody td > span"),
      one("article > div > div > div > p"),
    ])
    for (const each of all("tbody td span[aria-hidden] > span")) {
      const filled = style(each).backgroundColor !== "rgba(0, 0, 0, 0)"
      await read(scheme, [each], filled ? each : undefined)
    }
  }
})

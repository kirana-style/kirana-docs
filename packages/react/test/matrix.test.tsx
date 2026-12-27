import { extensions } from "@kirana-docs/core/markdown"
import type { NavGroup, PageMeta } from "@kirana-docs/core/types"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { ComponentDocsProvider } from "../src/components.tsx"
import type { Combination } from "../src/components.tsx"
import { DocsDocument } from "../src/document.tsx"
import {
  ALL_FRAMEWORKS,
  componentsMatrix,
  coverage,
  markOf,
  matrixRows,
  pagesIn,
  useComponentsMatrix,
} from "../src/matrix.ts"
import { DocsProvider } from "../src/provider.tsx"
import { config, mount } from "./mount.tsx"

const COMBINATIONS: Combination[] = [
  {
    id: "react/base",
    label: "React · Base UI",
    framework: { id: "react", label: "React" },
    base: "Base UI",
  },
  {
    id: "react/aria",
    label: "React · React Aria",
    framework: { id: "react", label: "React" },
    base: "React Aria",
  },
  {
    id: "vue/reka",
    label: "Vue · Reka UI",
    framework: { id: "vue", label: "Vue.js" },
    base: "Reka UI",
  },
  // A combination no page is published in is no column.
  {
    id: "svelte/bits",
    label: "Svelte · Bits UI",
    framework: { id: "svelte", label: "Svelte" },
    base: "Bits UI",
  },
]

const LABELS: Record<string, string> = {
  "react/base": "React · Base UI",
  "react/aria": "React · React Aria",
  "vue/reka": "Vue · Reka UI",
  "solid/ark": "Solid · Ark UI",
  plain: "Plain",
}

/** A component's pages, one per variant it is published in, each naming its siblings. */
function component(
  name: string,
  ids: string[],
  extra: Partial<PageMeta> = {},
  section = "components"
): PageMeta[] {
  const of = `/docs/${section}/${name.toLowerCase()}`
  const href = (id: string) => `${of}/${id.replace("/", "-")}`
  return ids.map((id, index) => ({
    href: href(id),
    title: name,
    description: `The ${name}.`,
    section,
    order: 1,
    ...extra,
    variant: {
      id,
      label: LABELS[id]!,
      name,
      of,
      default: index === 0,
      siblings: ids
        .filter((other) => other !== id)
        .map((other) => ({
          id: other,
          label: LABELS[other]!,
          href: href(other),
        })),
    },
  }))
}

const PAGES: PageMeta[] = [
  ...component("Tooltip", ["react/base", "react/aria", "vue/reka"]),
  ...component("Button", ["react/base", "react/aria", "vue/reka"], {
    new: true,
  }),
  ...component("Calendar", ["react/aria"]),
  ...component("Dialog", ["vue/reka", "react/base"]),
  // A page of the section that is no component's variant, and a component of another section.
  {
    href: "/docs/components",
    title: "Components",
    description: "All of them.",
    section: "components",
    order: 0,
  },
  ...component("Chart", ["react/base"], {}, "charts"),
]

const NAV: NavGroup[] = [
  {
    slug: "components",
    label: "Components",
    items: [
      { title: "Components", href: "/docs/components" },
      { title: "Button", href: "/docs/components/button" },
      {
        label: "Overlays",
        items: [
          { title: "Dialog", href: "/docs/components/dialog", new: true },
          { title: "Tooltip (hover)", href: "/docs/components/tooltip" },
        ],
      },
    ],
  },
]

it("reads a section's variant pages as rows and columns, in the site's order", () => {
  const matrix = componentsMatrix(NAV, PAGES, "components", COMBINATIONS)
  // The combinations give the columns their order and their names, a framework's together.
  expect(matrix.frameworks).toEqual([
    {
      id: "react",
      label: "React",
      columns: [
        { id: "react/base", framework: "react", base: "Base UI" },
        { id: "react/aria", framework: "react", base: "React Aria" },
      ],
    },
    {
      id: "vue",
      label: "Vue.js",
      columns: [{ id: "vue/reka", framework: "vue", base: "Reka UI" }],
    },
  ])
  expect(matrix.columns.map((column) => column.id)).toEqual([
    "react/base",
    "react/aria",
    "vue/reka",
  ])
  // The rows are as the sidebar lists them, its branches' pages among them, by its titles;
  // then a component the navigation lacks.
  expect(matrix.rows.map((row) => [row.title, row.href])).toEqual([
    ["Button", "/docs/components/button"],
    ["Dialog", "/docs/components/dialog"],
    ["Tooltip (hover)", "/docs/components/tooltip"],
    ["Calendar", "/docs/components/calendar"],
  ])
  // New by its own front matter, or by the navigation's entry.
  expect(matrix.rows.map((row) => row.new)).toEqual([true, true, false, false])
  expect(matrix.rows[1]!.pages).toEqual({
    "vue/reka": "/docs/components/dialog/vue-reka",
    "react/base": "/docs/components/dialog/react-base",
  })
  expect(matrix.bases).toBe(3)
  expect(matrix.everywhere).toBe(2)
  // One component is on one base alone, and it is the only such base.
  expect(matrix.rows.map((row) => row.only)).toEqual([
    undefined,
    undefined,
    undefined,
    "React Aria",
  ])
  expect(matrix.exclusive).toBe(1)
  expect(matrix.sole).toBe("React Aria")
})

it("names a variant no combination names by its own label, after the others", () => {
  const pages = [
    ...component("Menu", ["solid/ark", "plain", "react/base"]),
    ...component("Sheet", ["solid/ark"]),
    ...component("Toast", ["react/base"]),
  ]
  const matrix = componentsMatrix([], pages, "components", COMBINATIONS)
  expect(matrix.frameworks).toEqual([
    {
      id: "react",
      label: "React",
      columns: [{ id: "react/base", framework: "react", base: "Base UI" }],
    },
    {
      id: "solid",
      label: "Solid",
      columns: [{ id: "solid/ark", framework: "solid", base: "Ark UI" }],
    },
    // A label of one name is its framework's id and its base's name.
    {
      id: "plain",
      label: "plain",
      columns: [{ id: "plain", framework: "plain", base: "Plain" }],
    },
  ])
  // With no navigation, the rows are as the pages have them.
  expect(matrix.rows.map((row) => row.title)).toEqual([
    "Menu",
    "Sheet",
    "Toast",
  ])
  // Two bases have a component alone, so none is "the" one.
  expect(matrix.exclusive).toBe(2)
  expect(matrix.sole).toBeUndefined()
  // With no combinations at all, the columns are as the pages publish them.
  expect(
    componentsMatrix([], pages, "components").columns.map((column) => column.id)
  ).toEqual(["solid/ark", "plain", "react/base"])
})

it("knows a component's other pages from one variant's siblings", () => {
  // A site that hands the provider the default variants alone.
  const defaults = PAGES.filter((page) => page.variant?.default !== false)
  const matrix = componentsMatrix(NAV, defaults, "components", COMBINATIONS)
  expect(matrix.rows[0]!.pages).toEqual({
    "react/base": "/docs/components/button/react-base",
    "react/aria": "/docs/components/button/react-aria",
    "vue/reka": "/docs/components/button/vue-reka",
  })
  expect(matrix.columns).toHaveLength(3)
})

it("has nothing for a section with no component, and calls no base the only one of one", () => {
  const empty = componentsMatrix(NAV, PAGES, "guides", COMBINATIONS)
  expect(empty).toEqual({
    frameworks: [],
    columns: [],
    rows: [],
    bases: 0,
    everywhere: 0,
    exclusive: 0,
  })
  expect(componentsMatrix(NAV, PAGES, undefined, COMBINATIONS).rows).toEqual([])
  // A library on one base: every component is on it alone, which says nothing.
  const one = componentsMatrix(NAV, PAGES, "charts", COMBINATIONS)
  expect(one.rows.map((row) => row.only)).toEqual([undefined])
  expect(one.exclusive).toBe(0)
  expect(one.everywhere).toBe(1)
})

it("filters the rows, counts a column, and says where a component is in a framework", () => {
  const matrix = componentsMatrix(NAV, PAGES, "components", COMBINATIONS)
  const [react, vue] = matrix.frameworks
  const titles = (rows: readonly { title: string }[]) =>
    rows.map((row) => row.title)
  expect(titles(matrixRows(matrix, matrix.columns, "all"))).toHaveLength(4)
  expect(titles(matrixRows(matrix, matrix.columns, "only"))).toEqual([
    "Calendar",
  ])
  // Missing somewhere among the columns shown; a component that is one base's alone is not.
  expect(titles(matrixRows(matrix, matrix.columns, "partial"))).toEqual([
    "Dialog",
  ])
  expect(titles(matrixRows(matrix, react!.columns, "partial"))).toEqual([
    "Dialog",
  ])
  expect(titles(matrixRows(matrix, vue!.columns, "partial"))).toEqual([])

  expect(matrix.columns.map((column) => pagesIn(matrix, column))).toEqual([
    3, 3, 3,
  ])
  const dialog = matrix.rows[1]!
  expect(coverage(dialog, react!)).toEqual({
    on: [react!.columns[0]],
    off: [react!.columns[1]],
  })
  expect(coverage(matrix.rows[3]!, vue!)).toEqual({ on: [], off: vue!.columns })
})

it("makes a mark of two letters from a name", () => {
  expect(markOf("Base UI")).toBe("BU")
  expect(markOf("React Aria")).toBe("RA")
  expect(markOf("ui-sdk")).toBe("us")
  expect(markOf("Kirana Primitives for React")).toBe("KP")
  expect(markOf("Radix")).toBe("Ra")
  expect(markOf("X")).toBe("X")
  expect(markOf("  ")).toBe("")
})

function Looked({ section }: { section?: string }) {
  const {
    matrix,
    framework,
    chooseFramework,
    filter,
    chooseFilter,
    columns,
    rows,
    hydrated,
  } = useComponentsMatrix(section)
  return (
    <section data-hydrated={hydrated}>
      <output>
        {framework} {filter}: {columns.map((column) => column.id).join(" ")} |{" "}
        {rows.map((row) => row.title).join(", ")}
      </output>
      {[
        ...matrix.frameworks.map((each) => each.id),
        ALL_FRAMEWORKS,
        "angular",
      ].map((id) => (
        <button key={id} type="button" onClick={() => chooseFramework(id)}>
          {id}
        </button>
      ))}
      {(["all", "only", "partial"] as const).map((each) => (
        <button key={each} type="button" onClick={() => chooseFilter(each)}>
          show {each}
        </button>
      ))}
    </section>
  )
}

function site(node: React.ReactNode, pages = PAGES) {
  return mount(
    <DocsProvider value={config({ nav: NAV, pages })}>
      <ComponentDocsProvider value={{ combinations: COMBINATIONS }}>
        {node}
      </ComponentDocsProvider>
    </DocsProvider>
  )
}

const said = () => document.querySelector("output")!.textContent
const press = (name: string) =>
  userEvent.click(browser.getByRole("button", { name, exact: true }))

it("shows the first framework's table, then the one a reader chooses, under a filter", async () => {
  site(<Looked section="components" />)
  await expect
    .poll(said)
    .toBe(
      "react all: react/base react/aria | Button, Dialog, Tooltip (hover), Calendar"
    )
  expect(document.querySelector("section")!.getAttribute("data-hydrated")).toBe(
    "true"
  )

  await press("vue")
  await expect
    .poll(said)
    .toBe("vue all: vue/reka | Button, Dialog, Tooltip (hover), Calendar")
  await press("show partial")
  await expect.poll(said).toBe("vue partial: vue/reka | ")
  await press(ALL_FRAMEWORKS)
  await expect
    .poll(said)
    .toBe("all partial: react/base react/aria vue/reka | Dialog")
  await press("show only")
  await expect
    .poll(said)
    .toBe("all only: react/base react/aria vue/reka | Calendar")
  // A framework the library is not in is not shown: the first is.
  await press("angular")
  await expect.poll(said).toBe("react only: react/base react/aria | Calendar")
  await press("show all")
  await expect
    .poll(said)
    .toBe(
      "react all: react/base react/aria | Button, Dialog, Tooltip (hover), Calendar"
    )
})

it("is of the page's own section where none is named, and of nothing where there is none", async () => {
  const { unmount } = site(
    <DocsDocument
      document={parseMarkdown("<!-- ::looked -->", { extensions })}
      directives={{ looked: Looked }}
      page={{
        href: "/docs/charts",
        title: "Charts",
        description: "",
        section: "charts",
        order: 0,
      }}
    />
  )
  await expect.poll(said).toBe("react all: react/base | Chart")
  unmount()
  document.body.replaceChildren()
  // No page, no section: every framework at once is all there is to show, and it is empty.
  site(<Looked />)
  await expect.poll(said).toBe("all all:  | ")
})

it("shows everything under a filter the library has nothing for", async () => {
  // No component is on one base alone here.
  site(
    <Looked section="components" />,
    PAGES.filter((page) => page.title !== "Calendar")
  )
  await press("show only")
  await expect
    .poll(said)
    .toBe("react all: react/base react/aria | Button, Dialog, Tooltip (hover)")
})

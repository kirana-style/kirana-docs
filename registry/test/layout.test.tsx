import type { NavGroup, PageMeta } from "@kirana-docs/core/types"
import type { LinkedTab } from "@kirana-docs/react/navigation"
import type { DocsConfig } from "@kirana-docs/react/provider"
import { css } from "@kirana-style/core"
import { expect, it, vi } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { DocsLayout } from "@/components/docs/layout"
import { Docs, mount, styled, touchSize } from "./page.tsx"

const NAV: readonly NavGroup[] = [
  {
    slug: "start",
    label: "Get started",
    items: [{ title: "Installation", href: "/docs/install" }],
  },
  {
    slug: "styling",
    label: "Styling",
    items: [
      { title: "Tokens", href: "/docs/tokens" },
      { title: "Themes", href: "/docs/themes" },
    ],
  },
  {
    slug: "reference",
    label: "Reference",
    items: [{ title: "The command", href: "/docs/cli", kind: "cli" }],
  },
]
const meta = (href: string, title: string, section: string) =>
  ({ href, title, description: "", section, order: 1 }) satisfies PageMeta
const PAGES: readonly PageMeta[] = [
  meta("/docs/install", "Installation", "start"),
  meta("/docs/tokens", "Tokens", "styling"),
  meta("/docs/themes", "Themes", "styling"),
  meta("/docs/cli", "The command", "reference"),
  {
    ...meta("/docs/components/react/button", "Button", "reference"),
    variant: {
      id: "react",
      label: "React",
      name: "button",
      of: "/docs/components/button",
      default: true,
      siblings: [],
    },
  },
]
const TABS: readonly LinkedTab[] = [
  {
    id: "learn",
    label: "Learn",
    href: "/docs/install",
    sections: ["start", "styling"],
  },
  {
    id: "reference",
    label: "Reference",
    href: "/docs/cli",
    sections: ["reference"],
  },
]

const looks = {
  frame: css({ backgroundColor: "rgb(250, 250, 250)" }),
  label: css({ color: "rgb(128, 0, 128)" }),
  mark: css({ backgroundColor: "rgb(255, 0, 128)" }),
  switcher: css({ backgroundColor: "rgb(240, 240, 255)" }),
  sheet: css({ gap: "1rem" }),
  dialog: css({ borderRadius: "1rem" }),
  heading: css({ textTransform: "uppercase" }),
}

function Shown({
  value,
  ...props
}: Partial<Parameters<typeof DocsLayout>[0]> & {
  value?: Partial<DocsConfig>
}) {
  return (
    <Docs value={{ nav: NAV, pages: PAGES, ...value }}>
      <DocsLayout
        current="/docs/tokens"
        tabs={TABS}
        logo={<a href="/">Kirana Docs</a>}
        badge="Docs"
        {...props}
      >
        <h1>Tokens</h1>
        <div style={{ height: 2400 }} />
      </DocsLayout>
    </Docs>
  )
}

const bar = () => document.querySelector("header")!
const column = () => document.querySelector("aside")!
const main = () => document.querySelector("main")!
const box = (element: Element) => element.getBoundingClientRect()
const shownAs = (element: Element) => getComputedStyle(element).display
const named = (role: string, name: string | RegExp) =>
  browser.getByRole(role, { name }).query() as HTMLElement | null
const rows = (within: ParentNode = document) =>
  [...within.querySelectorAll<HTMLElement>("[data-row]")].map(
    (row) => row.dataset.row
  )
const sheet = () => document.querySelector<HTMLElement>('[role="dialog"]')
/** A control by its name, shown or not: one that is not shown has no role to be found by. */
const labelled = (name: string) =>
  document.querySelector<HTMLElement>(`button[aria-label="${name}"]`)!
const field = () =>
  [...document.querySelectorAll<HTMLElement>("header button")].find((button) =>
    button.textContent!.startsWith("Search…")
  )!

it("frames a page on a wide screen: the bar, the sections, the sidebar and the page", async () => {
  await browser.viewport(1440, 900)
  await mount(<Shown actions={<button type="button">Source</button>} />)

  // The bar: the logo over the sidebar's column, the sections, the search, the site's own.
  expect(box(bar()).top).toBe(0)
  expect(box(bar()).height).toBe(64)
  const brand = bar().firstElementChild!
  expect(brand.textContent).toBe("Kirana DocsDocs")
  expect(box(brand).width).toBe(272)
  const tabs = named("navigation", "Documentation sections")!
  expect(shownAs(tabs.parentElement!)).toBe("flex")
  expect(tabs.querySelector('[aria-current="true"]')!.textContent).toBe("Learn")
  expect(box(tabs).left).toBe(272)
  expect(shownAs(field())).toBe("flex")
  expect(shownAs(labelled("Search documentation"))).toBe("none")
  expect(named("button", "Source")).not.toBeNull()
  expect(shownAs(labelled("Open the documentation menu"))).toBe("none")

  // The sidebar: the reader's tab's sections alone, the reader's page marked, no search of its own.
  expect(shownAs(column())).toBe("block")
  expect(box(column()).width).toBe(272)
  expect(rows(column())).toEqual([
    "/docs/install",
    "/docs/tokens",
    "/docs/themes",
  ])
  expect(column().querySelector('[aria-current="page"]')!.textContent).toBe(
    "Tokens"
  )
  expect(column().querySelector("input")).toBeNull()
  // The page beside it.
  expect(box(main()).left).toBe(272)
  expect(box(main()).right).toBe(1440)
  expect(main().querySelector("h1")!.textContent).toBe("Tokens")
})

it("lets the keyboard skip to the page before anything else", async () => {
  await browser.viewport(1440, 900)
  await mount(<Shown />)
  const skip = named("link", "Skip to the page")!
  expect(skip.getAttribute("href")).toBe("#docs-content")
  expect(main().id).toBe("docs-content")
  expect(main().tabIndex).toBe(-1)
  // Off the screen until the keyboard reaches it, and it is the first thing reached.
  expect(box(skip).bottom).toBeLessThan(0)
  await userEvent.tab()
  expect(document.activeElement).toBe(skip)
  await expect.poll(() => box(skip).top).toBeGreaterThanOrEqual(0)
})

it("keeps the bar at the top and the sidebar under it as the page scrolls", async () => {
  await browser.viewport(1440, 900)
  await mount(<Shown />)
  window.scrollTo(0, 800)
  await expect.poll(() => box(main()).top).toBeLessThan(0)
  expect(box(bar()).top).toBe(0)
  expect(box(column()).top).toBe(64)
  expect(box(column()).height).toBe(900 - 64)
})

it("folds the sidebar to a rail and opens it again, by its edge, its button and the key", async () => {
  await browser.viewport(1440, 900)
  await mount(<Shown />)
  const edge = named("button", "Collapse the sidebar")!
  expect(edge.tabIndex).toBe(-1)
  expect(edge.title).toBe("Collapse the sidebar (Ctrl+B)")

  await userEvent.click(edge)
  await expect.poll(() => box(column()).width).toBe(52)
  expect(localStorage.getItem("docs-ui:sidebar-collapsed")).toBe("1")
  expect(rows(column())).toEqual([])
  expect(box(main()).left).toBe(52)
  // The logo keeps its own width beside the rail.
  expect(box(bar().firstElementChild!).width).toBeLessThan(272)

  // The rail's button is reached by the keyboard; the edge now opens.
  const [open, strip] = browser
    .getByRole("button", { name: "Expand the sidebar" })
    .elements() as HTMLElement[]
  expect(open!.tabIndex).toBe(0)
  expect(open!.getAttribute("aria-keyshortcuts")).toBe("Control+B Meta+B")
  expect(strip).toBe(edge)
  await userEvent.click(open!)
  await expect.poll(() => box(column()).width).toBe(272)
  expect(rows(column())).toContain("/docs/tokens")

  await userEvent.keyboard("{Control>}b{/Control}")
  await expect.poll(() => box(column()).width).toBe(52)
  await userEvent.keyboard("{Control>}b{/Control}")
  await expect.poll(() => box(column()).width).toBe(272)
})

it("keeps the last tab whole and clear of the search where the bar is full", async () => {
  const tabs = ["Docs", "Components", "AI Elements", "Kirana", "Registry"].map(
    (label): LinkedTab => ({ id: label, label, href: "/docs", sections: [] })
  )
  const actions = (width: number) => (
    <button type="button" style={{ width, flexShrink: 0 }}>
      Source
    </button>
  )
  await browser.viewport(1280, 800)
  const { render } = await mount(<Shown tabs={tabs} actions={actions(200)} />)
  const row = named("navigation", "Documentation sections")!
  const last = () => box(row.querySelector("li:last-child, a:last-child")!)
  expect(box(field()).width).toBe(240)

  // The search gives way first.
  render(<Shown tabs={tabs} actions={actions(360)} />)
  expect(box(field()).width).toBeLessThan(240)
  expect(last().right - box(row).right).toBeLessThan(0.5)
  expect(box(field()).left - box(row).right).toBe(16)

  // Then the tabs, which scroll in their own row; the page never does.
  render(<Shown tabs={tabs} actions={actions(560)} />)
  expect(box(field()).width).toBe(128)
  expect(row.scrollWidth).toBeGreaterThan(row.clientWidth)
  expect(box(field()).left - box(row).right).toBe(16)
  expect(document.documentElement.scrollWidth).toBe(1280)
})

it("moves the search to an icon where the bar is narrower", async () => {
  await browser.viewport(1100, 800)
  await mount(<Shown />)
  // Still the sections and the sidebar, the field as an icon among the actions.
  expect(shownAs(column())).toBe("block")
  expect(
    shownAs(named("navigation", "Documentation sections")!.parentElement!)
  ).toBe("flex")
  expect(shownAs(field().parentElement!)).toBe("none")
  const icon = named("button", "Search documentation")!
  // A flex item, so its own `inline-grid` is read as `grid`.
  expect(shownAs(icon)).toBe("grid")
  expect(box(icon).right).toBeLessThanOrEqual(1100)
})

it("is a bar and a menu on a phone: the sections and the pages open in a sheet", async () => {
  await browser.viewport(390, 800)
  const navigate = vi.fn()
  await mount(<Shown value={{ navigate }} />)
  expect(shownAs(column())).toBe("none")
  expect(document.documentElement.scrollWidth).toBe(390)
  expect(box(main()).left).toBe(0)
  expect(box(main()).width).toBe(390)
  // No room for what the site is of, nor for the sections in the bar.
  expect(bar().firstElementChild!.textContent).toBe("Kirana DocsDocs")
  expect(shownAs(bar().querySelector("header > div > span")!)).toBe("none")
  const menu = named("button", "Open the documentation menu")!
  expect(shownAs(menu)).not.toBe("none")
  expect(touchSize(menu)).toEqual({ width: ["2.75rem"], height: ["2.75rem"] })
  expect(box(menu).right).toBeLessThanOrEqual(390)
  expect(sheet()).toBeNull()

  await userEvent.click(menu)
  await expect.poll(sheet).not.toBeNull()
  await styled()
  expect(named("dialog", "Documentation")).toBe(sheet())
  expect(box(sheet()!).left).toBe(0)
  expect(box(sheet()!).right).toBeLessThan(390)
  // The reader's section, a filter, and that section's pages.
  expect(
    sheet()!.querySelector('button[aria-haspopup="menu"]')!.textContent
  ).toBe("LearnSwitch section")
  expect(
    browser.getByRole("textbox", { name: "Filter pages" }).query()
  ).not.toBeNull()
  expect(rows(sheet()!)).toEqual([
    "/docs/install",
    "/docs/tokens",
    "/docs/themes",
  ])

  // A press on what is not a page leaves the menu open; a page pressed closes it.
  await userEvent.click(sheet()!.querySelector("nav span")!)
  await userEvent.click(browser.getByRole("textbox", { name: "Filter pages" }))
  expect(sheet()).not.toBeNull()
  await userEvent.click(sheet()!.querySelector('[data-row="/docs/themes"]')!)
  await expect.poll(sheet).toBeNull()

  // So does Enter in the filter, which goes to the first page found.
  await userEvent.click(menu)
  await expect.poll(sheet).not.toBeNull()
  await userEvent.type(
    browser.getByRole("textbox", { name: "Filter pages" }),
    "command"
  )
  await expect.poll(() => rows(sheet()!)).toEqual(["/docs/cli"])
  await userEvent.keyboard("{Enter}")
  expect(navigate).toHaveBeenCalledExactlyOnceWith("/docs/cli")
  await expect.poll(sheet).toBeNull()

  // And a section chosen. Escape closes it too, and the focus goes back to the menu's button.
  await userEvent.click(menu)
  await expect.poll(sheet).not.toBeNull()
  await userEvent.click(sheet()!.querySelector('button[aria-haspopup="menu"]')!)
  await userEvent.click(browser.getByRole("menuitem", { name: "Reference" }))
  await expect.poll(sheet).toBeNull()

  await userEvent.click(menu)
  await expect.poll(sheet).not.toBeNull()
  await userEvent.keyboard("{Escape}")
  await expect.poll(sheet).toBeNull()
  await expect.poll(() => document.activeElement).toBe(menu)
})

it("lists every section for docs without tabs, and finds a page by the address its variants share", async () => {
  await browser.viewport(1440, 900)
  const { render } = await mount(<Shown tabs={[]} badge={undefined} />)
  expect(named("navigation", "Documentation sections")).toBeNull()
  expect(bar().firstElementChild!.textContent).toBe("Kirana Docs")
  expect(rows(column())).toEqual([
    "/docs/install",
    "/docs/tokens",
    "/docs/themes",
    "/docs/cli",
  ])

  // With tabs again, on a page published once for each variant.
  render(<Shown current="/docs/components/button" />)
  await expect
    .poll(
      () =>
        named("navigation", "Documentation sections")?.querySelector(
          '[aria-current="true"]'
        )?.textContent
    )
    .toBe("Reference")
  expect(rows(column())).toEqual(["/docs/cli"])

  await browser.viewport(390, 800)
  render(<Shown tabs={[]} />)
  await userEvent.click(named("button", "Open the documentation menu")!)
  await expect.poll(sheet).not.toBeNull()
  expect(sheet()!.querySelector('button[aria-haspopup="menu"]')).toBeNull()
  expect(rows(sheet()!)).toHaveLength(4)
})

it("takes a strip above the bar, and shortens the sidebar while it is on screen", async () => {
  await browser.viewport(1440, 900)
  await mount(
    <Shown banner={<p style={{ height: 40, margin: 0 }}>A notice</p>} />
  )
  expect(box(bar()).top).toBe(40)
  await expect.poll(() => box(column()).height).toBe(900 - 64 - 40)
  expect(box(column()).bottom).toBe(900)

  window.scrollTo(0, 300)
  await expect.poll(() => box(column()).height).toBe(900 - 64)
  expect(box(bar()).top).toBe(0)
})

it("takes links out of the docs, a site's own parts in the sidebar, and its words", async () => {
  await browser.viewport(1440, 900)
  await mount(
    <Shown
      links={[{ label: "Blog", href: "/blog" }]}
      sidebarHeader={<p>Version 2</p>}
      sidebarFooter={<p>Made with care</p>}
      words={{ skip: "To the content", collapse: "Hide the pages" }}
    />
  )
  expect(named("link", "To the content")).not.toBeNull()
  expect(named("button", "Hide the pages")).not.toBeNull()
  const tabs = named("navigation", "Documentation sections")!
  expect(
    [...tabs.querySelectorAll("a")].map((link) => link.textContent)
  ).toEqual(["Learn", "Reference", "Blog"])
  expect(column().textContent).toContain("Version 2")
  expect(column().textContent).toContain("Made with care")

  // Links alone make a row too, for docs without tabs.
  await mount(<Shown tabs={[]} links={[{ label: "Blog", href: "/blog" }]} />)
  expect(
    browser.getByRole("link", { name: "Blog" }).elements().length
  ).toBeGreaterThan(1)
})

it("passes a site's own marks and colours on to its tabs, its sidebar and its frame", async () => {
  await browser.viewport(1440, 900)
  await mount(
    <Shown
      sx={looks.frame}
      tabMark={(tab) => <i data-bud={tab.id} />}
      pageIcon={(item) =>
        item.href === "/docs/tokens" ? <b data-logo>T</b> : null
      }
      labelSx={looks.label}
      markSx={looks.mark}
    />
  )
  expect(getComputedStyle(bar().parentElement!).backgroundColor).toBe(
    "rgb(250, 250, 250)"
  )
  // Each tab has its mark before its name.
  const tabs = named("navigation", "Documentation sections")!
  expect(
    [...tabs.querySelectorAll("a")].map((link) =>
      link.querySelector("i")!.getAttribute("data-bud")
    )
  ).toEqual(["learn", "reference"])
  // The sidebar: a page's logo before its title, a section's name and the current page's mark
  // in the site's colours.
  const row = column().querySelector<HTMLElement>('[data-row="/docs/tokens"]')!
  expect(row.querySelector("[data-logo]")).not.toBeNull()
  expect(column().querySelectorAll("[data-logo]")).toHaveLength(1)
  const mark = row.querySelector<HTMLElement>("span[aria-hidden]")!
  expect(getComputedStyle(mark).backgroundColor).toBe("rgb(255, 0, 128)")
  const label = [...column().querySelectorAll<HTMLElement>("span")].find(
    (element) => element.textContent === "Styling"
  )!
  expect(getComputedStyle(label).color).toBe("rgb(128, 0, 128)")
})

it("passes a site's own look on to the phone's sheet, its switcher and the search", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Shown
      value={{
        search: () => [
          {
            record: {
              id: "/docs/tokens",
              href: "/docs/tokens",
              page: "Tokens",
              section: "styling",
              text: "Name a design decision once.",
            },
            title: "Tokens",
            snippet: "Name a design decision once.",
            terms: [],
          } as never,
        ],
      }}
      sheetSx={looks.sheet}
      switcherMark={(tab) => <i data-glyph={tab.id} />}
      switcherSx={looks.switcher}
      pageIcon={(item) =>
        item.href === "/docs/tokens" ? <b data-logo>T</b> : null
      }
      labelSx={looks.label}
      markSx={looks.mark}
      searchDialogSx={looks.dialog}
      searchHeadingSx={looks.heading}
    />
  )
  await userEvent.click(named("button", "Open the documentation menu")!)
  await expect.poll(sheet).not.toBeNull()
  await styled()
  expect(getComputedStyle(sheet()!).rowGap).toBe("16px")
  const switcher = sheet()!.querySelector<HTMLElement>(
    'button[aria-haspopup="menu"]'
  )!
  expect(switcher.querySelector("i")!.getAttribute("data-glyph")).toBe("learn")
  expect(getComputedStyle(switcher).backgroundColor).toBe("rgb(240, 240, 255)")
  // The sidebar in the sheet has the same marks as the one beside the page.
  const row = sheet()!.querySelector<HTMLElement>('[data-row="/docs/tokens"]')!
  expect(row.querySelector("[data-logo]")).not.toBeNull()
  expect(
    getComputedStyle(row.querySelector("span[aria-hidden]")!).backgroundColor
  ).toBe("rgb(255, 0, 128)")
  await userEvent.keyboard("{Escape}")
  await expect.poll(sheet).toBeNull()

  // The search, from the bar's icon.
  await userEvent.click(named("button", "Search documentation")!)
  await expect.poll(sheet).not.toBeNull()
  await styled()
  expect(getComputedStyle(sheet()!).borderRadius).toBe("16px")
  await userEvent.keyboard("token")
  await expect
    .poll(() => document.querySelectorAll('[role="option"]').length)
    .toBe(1)
  const heading = [...sheet()!.querySelectorAll<HTMLElement>("*")].find(
    (element) =>
      element.childElementCount === 0 && element.textContent === "Styling"
  )!
  expect(getComputedStyle(heading).textTransform).toBe("uppercase")
})

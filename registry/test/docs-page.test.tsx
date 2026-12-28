import type { NavGroup, PageMeta } from "@kirana-docs/core/types"
import type { LinkedTab } from "@kirana-docs/react/navigation"
import { css } from "@kirana-style/core"
import { expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { DocsPage } from "@/components/docs/page"
import { Docs, mount } from "./page.tsx"

const NAV: readonly NavGroup[] = [
  { slug: "start", label: "Get started", items: [] },
  { slug: "styling", label: "Styling", items: [] },
]
const TABS: readonly LinkedTab[] = [
  {
    id: "learn",
    label: "Learn",
    href: "/docs",
    sections: ["start", "styling"],
  },
]
const meta = (href: string, title: string, section = "styling") =>
  ({ href, title, description: "", section, order: 1 }) satisfies PageMeta
const TOKENS = meta("/docs/tokens", "Tokens")
const HEADINGS = [
  { id: "naming", text: "Naming a token", level: 2 },
  { id: "themes", text: "Themes", level: 2 },
]

const own = css({ backgroundColor: "rgb(250, 250, 250)" })
const looks = {
  tile: css({ backgroundColor: "rgb(0, 128, 255)" }),
  mark: css({ backgroundColor: "rgb(255, 0, 128)" }),
  width: css({ width: "2rem", height: "2rem" }),
}

function Shown(props: Partial<Parameters<typeof DocsPage>[0]>) {
  return (
    <DocsPage
      page={TOKENS}
      headings={HEADINGS}
      previous={meta("/docs/install", "Installation", "start")}
      next={meta("/docs/themes", "Themes")}
      tabs={TABS}
      {...props}
    >
      <h1>Tokens</h1>
      {HEADINGS.map((heading) => (
        <section key={heading.id} style={{ height: 900 }}>
          <h2 id={heading.id}>{heading.text}</h2>
        </section>
      ))}
    </DocsPage>
  )
}

const article = () => document.querySelector("article")!
const rail = () => document.querySelector("aside")!
const landmark = (name: string) =>
  browser.getByRole("navigation", { name }).query()
const box = (element: Element) => element.getBoundingClientRect()

it("puts the page's parts round the article, and the table of contents beside it", async () => {
  await browser.viewport(1440, 900)
  await mount(
    <Docs value={{ nav: NAV }}>
      <Shown />
    </Docs>
  )
  // In reading order: where the page is, what to do with it, the article, its neighbours.
  expect(landmark("Breadcrumb")!.textContent).toBe("LearnStyling")
  expect(
    browser.getByRole("button", { name: "Full width" }).query()
  ).not.toBeNull()
  expect(
    browser.getByRole("button", { name: /^Copy page/ }).query()
  ).not.toBeNull()
  expect(
    browser.getByRole("link", { name: "Previous: Installation" }).query()
  ).not.toBeNull()
  expect(
    browser.getByRole("link", { name: "Next: Themes" }).query()
  ).not.toBeNull()
  expect(article().querySelector("h1")!.textContent).toBe("Tokens")
  const pager = landmark("Pagination")!
  expect(article().contains(pager)).toBe(true)
  expect(box(pager).top).toBeGreaterThan(
    box(article().querySelector("#themes")!).top
  )
  expect(
    [...pager.querySelectorAll("a")].map((link) => link.getAttribute("href"))
  ).toEqual(["/docs/install", "/docs/themes"])

  // A width to read at, in the middle of its column, with the rail at the page's end.
  expect(box(article()).width).toBe(736)
  expect(getComputedStyle(rail()).display).toBe("block")
  expect(box(rail()).width).toBe(240)
  expect(box(rail()).left).toBeGreaterThan(box(article()).right)
  expect(rail().contains(landmark("On this page"))).toBe(true)
  expect(
    [...landmark("On this page")!.querySelectorAll("a")].map(
      (link) => link.textContent
    )
  ).toEqual(["Naming a token", "Themes"])
})

it("keeps the table of contents under the bar as the page scrolls", async () => {
  await browser.viewport(1440, 900)
  await mount(
    <Docs value={{ nav: NAV }}>
      <Shown />
    </Docs>
  )
  expect(getComputedStyle(rail()).position).toBe("sticky")
  window.scrollTo(0, 700)
  // The bar's height, and a line's worth under it.
  await expect.poll(() => box(rail()).top).toBe(80)
  expect(box(article()).top).toBeLessThan(0)
  await expect
    .poll(() => rail().querySelector('[aria-current="location"]')?.textContent)
    .toBe("Naming a token")
})

it("fills the column when the reader asks for the whole width, and remembers it", async () => {
  await browser.viewport(1440, 900)
  await mount(
    <Docs value={{ nav: NAV }}>
      <Shown />
    </Docs>
  )
  const toggle = browser.getByRole("button", { name: "Full width" })
  expect(article().hasAttribute("data-wide")).toBe(false)

  await userEvent.click(toggle)
  await expect.poll(() => article().hasAttribute("data-wide")).toBe(true)
  expect(box(article()).width).toBeGreaterThan(900)
  expect(box(article()).right).toBeLessThan(box(rail()).left)
  expect(localStorage.getItem("docs-ui:wide")).toBe("1")

  await userEvent.click(toggle)
  await expect.poll(() => box(article()).width).toBe(736)
})

it("is one column on a narrow screen, with nothing to scroll sideways", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Docs value={{ nav: NAV }}>
      <Shown />
    </Docs>
  )
  expect(getComputedStyle(rail()).display).toBe("none")
  expect(document.documentElement.scrollWidth).toBe(390)
  expect(box(article()).left).toBe(20)
  expect(box(article()).right).toBe(370)
  // The page's tools go under the breadcrumb where they do not fit beside it.
  const copy = browser.getByRole("button", { name: /^Copy page/ }).query()!
  expect(box(copy).right).toBeLessThanOrEqual(370)
  expect(
    getComputedStyle(
      browser
        .getByRole("button", { name: "Full width", includeHidden: true })
        .query()!
    ).display
  ).toBe("none")
})

it("takes a site's own lead and rail, and a page with nothing beside it", async () => {
  await browser.viewport(1440, 900)
  await mount(
    <Docs value={{ nav: NAV }}>
      <Shown
        page={meta("/docs/install", "Installation", "start")}
        headings={[]}
        previous={undefined}
        next={undefined}
        tabs={[]}
        lead={<b data-logo>K</b>}
        railFooter={<p>Sponsored by a friend</p>}
        sx={own}
      />
    </Docs>
  )
  expect(getComputedStyle(article().parentElement!).backgroundColor).toBe(
    "rgb(250, 250, 250)"
  )
  // No tabs: the section alone, after the site's mark.
  const crumbs = landmark("Breadcrumb")!
  expect(crumbs.textContent).toBe("Get started")
  expect(crumbs.previousElementSibling!.hasAttribute("data-logo")).toBe(true)
  // No neighbours, no headings: no arrows, no pager and no list, and the site's part still.
  expect(
    browser.getByRole("link", { name: /^(Previous|Next):/ }).query()
  ).toBeNull()
  expect(landmark("Pagination")).toBeNull()
  expect(landmark("On this page")).toBeNull()
  expect(rail().textContent).toBe("Sponsored by a friend")
})

it("passes a site's own marks on to the pager, the table of contents and the width control", async () => {
  await browser.viewport(1440, 900)
  await mount(
    <Docs value={{ nav: NAV }}>
      <Shown
        pagerTile={(side) => <b data-side={side}>{side}</b>}
        pagerTileSx={looks.tile}
        tocMarkSx={looks.mark}
        widthToggleSx={looks.width}
      />
    </Docs>
  )
  const tiles = [
    ...landmark("Pagination")!.querySelectorAll<HTMLElement>(
      "a > [aria-hidden]"
    ),
  ]
  expect(tiles.map((tile) => tile.textContent)).toEqual(["previous", "next"])
  for (const tile of tiles)
    expect(getComputedStyle(tile).backgroundColor).toBe("rgb(0, 128, 255)")
  const mark = rail().querySelector<HTMLElement>("nav [aria-hidden]")!
  await expect
    .poll(() => getComputedStyle(mark).backgroundColor)
    .toBe("rgb(255, 0, 128)")
  // The mark still stands beside its list, where the item puts it.
  expect(getComputedStyle(mark).position).toBe("absolute")
  const width = browser.getByRole("button", { name: "Full width" }).query()!
  expect(box(width).width).toBe(32)
  expect(box(width).height).toBe(32)
})

it("passes a site's assistants on to the page's menu, or none of them", async () => {
  await browser.viewport(1440, 900)
  const { render } = await mount(
    <Docs value={{ nav: NAV }}>
      <Shown
        assistants={[
          {
            name: "Helper",
            href: "https://helper.example/?q=",
            icon: <svg data-logo="helper" width="16" height="16" />,
          },
        ]}
      />
    </Docs>
  )
  const more = browser.getByRole("button", {
    name: "More ways to use this page",
  })
  await userEvent.click(more)
  await expect
    .poll(() => document.querySelectorAll('[role="menuitem"]').length)
    .toBe(3)
  const last = [...document.querySelectorAll('[role="menuitem"]')].at(-1)!
  expect(last.textContent).toContain("Open in Helper")
  expect(last.querySelector('[data-logo="helper"]')).not.toBeNull()
  await userEvent.keyboard("{Escape}")
  await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull()

  render(
    <Docs value={{ nav: NAV }}>
      <Shown assistants={[]} />
    </Docs>
  )
  await userEvent.click(more)
  await expect
    .poll(() => document.querySelectorAll('[role="menuitem"]').length)
    .toBe(2)
})

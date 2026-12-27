import type { NavGroup } from "@kirana-docs/core/types"
import { css } from "@kirana-style/core"
import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { Sidebar } from "@/components/docs/sidebar"
import { Docs, contrast, mount, reducedDurations, touchSize } from "./page.tsx"

const NAV: readonly NavGroup[] = [
  {
    slug: "start",
    label: "Get started",
    items: [
      { title: "Installation", href: "/docs/install" },
      {
        label: "Frameworks",
        items: [
          { title: "React", href: "/docs/frameworks/react" },
          { title: "Vue", href: "/docs/frameworks/vue" },
        ],
      },
    ],
  },
  {
    slug: "styling",
    label: "Styling",
    items: [
      { title: "Tokens", href: "/docs/tokens", new: true },
      { title: "Themes", href: "/docs/themes" },
    ],
  },
  {
    slug: "reference",
    label: "Reference",
    items: [{ title: "The command", href: "/docs/cli", kind: "cli" }],
  },
]

const own = {
  place: css({ maxWidth: "18rem" }),
  label: css({ letterSpacing: "0.08em" }),
  mark: css({ backgroundColor: "rgb(0, 128, 255)" }),
}

const list = () => document.querySelector("nav")
const row = (key: string) =>
  document.querySelector<HTMLElement>(`[data-row="${key}"]`)!
const rows = () =>
  [...document.querySelectorAll<HTMLElement>("nav [data-row]")].map(
    (each) => each.dataset.row
  )
const plate = () => list()!.querySelector<HTMLElement>(":scope > div")!
const box = (element: Element) => element.getBoundingClientRect()
/** The plate is where a row is, once it has stopped moving. */
async function plateOn(key: string) {
  await expect.poll(() => plate().getAnimations().length).toBe(0)
  expect(Math.abs(box(plate()).top - box(row(key)).top)).toBeLessThan(0.75)
  expect(Math.abs(box(plate()).height - box(row(key)).height)).toBeLessThan(
    0.75
  )
}
const filterField = () =>
  page
    .getByRole("textbox", { name: "Filter pages" })
    .query() as HTMLInputElement

function Shown(props: Partial<Parameters<typeof Sidebar>[0]>) {
  return (
    <div style={{ width: 280, height: 420 }}>
      <Sidebar current="/docs/tokens" groups={NAV} {...props} />
    </div>
  )
}

it("lists the sections with their pages, and marks the page a reader is on", async () => {
  await mount(
    <Docs value={{ nav: NAV }}>
      <Shown />
    </Docs>
  )
  expect(list()!.getAttribute("aria-label")).toBe("Documentation")
  expect(
    [...list()!.querySelectorAll(":scope > div + div > span:first-child")].map(
      (label) => label.textContent
    )
  ).toEqual(["Get started", "Styling", "Reference"])
  // The pages, with a branch's row among them: its own pages are not drawn while it is closed.
  expect(rows()).toEqual([
    "/docs/install",
    "branch:Frameworks",
    "/docs/tokens",
    "/docs/themes",
    "/docs/cli",
  ])
  expect(row("/docs/install").tagName).toBe("A")
  expect(row("/docs/install").getAttribute("href")).toBe("/docs/install")

  // One page is where the reader is: said, in the page's ink, with a mark before its name.
  const here = [...list()!.querySelectorAll('[aria-current="page"]')]
  expect(here).toEqual([row("/docs/tokens")])
  expect(getComputedStyle(row("/docs/tokens")).color).not.toBe(
    getComputedStyle(row("/docs/themes")).color
  )
  const mark = row("/docs/tokens").firstElementChild!
  expect(mark.getAttribute("aria-hidden")).toBe("true")
  expect(box(mark).width).toBe(8)
  expect(
    row("/docs/themes").firstElementChild!.getAttribute("aria-hidden")
  ).toBeNull()

  // A page that is new says so, and a reference page says what it documents.
  expect(row("/docs/tokens").textContent).toBe("Tokens New")
  expect(
    row("/docs/tokens").querySelector("[title]")!.getAttribute("title")
  ).toBe("New")
  expect(row("/docs/cli").lastElementChild!.textContent).toBe("cli")
  expect(touchSize(row("/docs/themes")).height).toEqual(["2.75rem"])
})

it("rests a plate behind the reader's page, and slides it under the pointer", async () => {
  await mount(
    <Docs value={{ nav: NAV }}>
      <Shown />
    </Docs>
  )
  // It fades in where it first stands, and never takes the pointer.
  await expect.poll(() => getComputedStyle(plate()).opacity).toBe("1")
  expect(getComputedStyle(plate()).pointerEvents).toBe("none")
  await plateOn("/docs/tokens")

  await userEvent.hover(row("/docs/install"))
  await plateOn("/docs/install")
  // A branch's own row is one too.
  await userEvent.hover(row("branch:Frameworks"))
  await plateOn("branch:Frameworks")
  await userEvent.unhover(list()!)
  await plateOn("/docs/tokens")

  expect(reducedDurations(plate())).toEqual(["0s"])
})

it("opens a branch when it is pressed, and when the reader's page is in it", async () => {
  const { render } = await mount(
    <Docs value={{ nav: NAV }}>
      <Shown />
    </Docs>
  )
  const branch = row("branch:Frameworks")
  expect(branch.tagName).toBe("BUTTON")
  expect(branch.getAttribute("aria-expanded")).toBe("false")
  const arrow = branch.querySelector("svg")!.parentElement!
  expect(getComputedStyle(arrow).rotate).toBe("0deg")

  await userEvent.click(branch)
  await expect.poll(() => branch.getAttribute("aria-expanded")).toBe("true")
  await expect.poll(() => rows()).toContain("/docs/frameworks/react")
  await expect.poll(() => getComputedStyle(arrow).rotate).toBe("90deg")
  // The plate keeps to the reader's page as the rows under the branch move down.
  await userEvent.unhover(list()!)
  await plateOn("/docs/tokens")

  // From the keyboard too.
  branch.focus()
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => branch.getAttribute("aria-expanded")).toBe("false")

  // Going to a page in it opens it, and the plate is on that page.
  render(
    <Docs value={{ nav: NAV }}>
      <Shown current="/docs/frameworks/vue" />
    </Docs>
  )
  await expect.poll(() => branch.getAttribute("aria-expanded")).toBe("true")
  await expect.poll(() => rows()).toContain("/docs/frameworks/vue")
  expect(row("/docs/frameworks/vue").getAttribute("aria-current")).toBe("page")
  await plateOn("/docs/frameworks/vue")
})

it("filters every page by its title, and goes to the first with Enter", async () => {
  const navigate = vi.fn()
  const onNavigate = vi.fn()
  const closed = vi.fn()
  await mount(
    <Docs value={{ nav: NAV, navigate }}>
      {/* What a sheet round the sidebar does with Escape. */}
      <div
        onKeyDown={(event) => {
          if (event.key === "Escape") closed()
        }}
      >
        <Shown filter groups={[NAV[1]!]} onNavigate={onNavigate} />
      </div>
    </Docs>
  )
  // Only the section it was given, until something is typed.
  expect(rows()).toEqual(["/docs/tokens", "/docs/themes"])
  expect(
    page.getByRole("button", { name: "Clear the filter" }).query()
  ).toBeNull()

  await userEvent.type(filterField(), "re")
  // Found across the whole navigation: by a title, and by the place a page is in.
  await expect.poll(rows).toEqual(["/docs/frameworks/react", "/docs/cli"])
  expect(list()!.querySelector('[role="status"]')!.textContent).toBe(
    "2 pages in every section"
  )
  expect(row("/docs/frameworks/react").textContent).toBe(
    "ReactGet started › Frameworks"
  )
  expect(
    [...row("/docs/frameworks/react").querySelectorAll("mark")].map(
      (mark) => mark.textContent
    )
  ).toEqual(["Re"])
  // Found by "Reference", its section: nothing in the title to mark.
  expect(row("/docs/cli").querySelector("mark")).toBeNull()
  await expect
    .poll(() => contrast(row("/docs/cli").querySelector("span > span")!))
    .toBeGreaterThanOrEqual(4.5)

  await userEvent.clear(filterField())
  await userEvent.type(filterField(), "vue")
  await expect.poll(rows).toEqual(["/docs/frameworks/vue"])
  expect(list()!.querySelector('[role="status"]')!.textContent).toBe(
    "1 page in every section"
  )
  await userEvent.keyboard("{Enter}")
  expect(navigate).toHaveBeenCalledExactlyOnceWith("/docs/frameworks/vue")
  expect(onNavigate).toHaveBeenCalledTimes(1)
  await expect.poll(() => filterField().value).toBe("")
  expect(rows()).toEqual(["/docs/tokens", "/docs/themes"])
  // Nothing typed, nothing found: Enter goes nowhere.
  await userEvent.keyboard("{Enter}")
  expect(navigate).toHaveBeenCalledTimes(1)

  // Escape clears what was typed, and only then reaches what the sidebar is in.
  await userEvent.type(filterField(), "zzz")
  await expect
    .poll(() => list()!.querySelector('[role="status"]')?.textContent)
    .toBe(
      "No page titles matchTry fewer words, or search the text of every page."
    )
  expect(rows()).toEqual([])
  await userEvent.keyboard("{Enter}")
  expect(navigate).toHaveBeenCalledTimes(1)
  await userEvent.keyboard("{Escape}")
  await expect.poll(() => filterField().value).toBe("")
  expect(closed).not.toHaveBeenCalled()
  await userEvent.keyboard("{Escape}")
  expect(closed).toHaveBeenCalledTimes(1)

  await userEvent.type(filterField(), "tok")
  await userEvent.click(page.getByRole("button", { name: "Clear the filter" }))
  await expect.poll(() => filterField().value).toBe("")
})

it("keeps the list where the reader left it, for the visit", async () => {
  sessionStorage.setItem("docs-ui:sidebar-scroll", "60")
  const many: NavGroup[] = [
    {
      slug: "all",
      label: "Every page",
      items: Array.from({ length: 40 }, (_, index) => ({
        title: `Page ${index + 1}`,
        href: `/docs/page-${index + 1}`,
      })),
    },
  ]
  await mount(
    <Docs value={{ nav: many }}>
      <Shown groups={many} current="/docs/page-3" />
    </Docs>
  )
  const scroller = list()!.parentElement!
  expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight)
  expect(scroller.scrollTop).toBe(60)
  // The list scrolls, not the page it is on.
  expect(document.documentElement.scrollHeight).toBe(
    document.documentElement.clientHeight
  )

  scroller.scrollTo(0, 240)
  await expect
    .poll(() => sessionStorage.getItem("docs-ui:sidebar-scroll"))
    .toBe("240")
})

it("takes what a site leads it with, its own marks and words, and its place", async () => {
  await mount(
    <Docs value={{ nav: NAV }}>
      <Shown
        filter
        head={<button type="button">Search…</button>}
        header={<p>Version 2</p>}
        footer={<p>Made with care</p>}
        icon={(item) =>
          item.href === "/docs/themes" ? <b data-logo>T</b> : null
        }
        scrollKey="mine"
        words={{
          name: "Pages",
          placeholder: "Find a page",
          count: (pages) => `${pages} found`,
          fresh: "Just added",
        }}
        sx={own.place}
        labelSx={own.label}
        markSx={own.mark}
      />
    </Docs>
  )
  const root = list()!.parentElement!.parentElement!
  expect(getComputedStyle(root).maxWidth).toBe("288px")
  // In reading order: what leads, the filter, the site's header, the list, the site's foot.
  expect(
    [...root.children].map((part) => part.textContent!.slice(0, 9))
  ).toEqual(["Search…", "", "Version 2", "Get start", "Made with"])
  expect(list()!.getAttribute("aria-label")).toBe("Pages")
  expect(filterField().placeholder).toBe("Find a page")
  expect(row("/docs/tokens").textContent).toBe("Tokens Just added")
  expect(row("/docs/themes").querySelector("[data-logo]")).not.toBeNull()
  expect(row("/docs/install").querySelector("[data-logo]")).toBeNull()
  expect(
    getComputedStyle(row("/docs/tokens").firstElementChild!).backgroundColor
  ).toBe("rgb(0, 128, 255)")
  const label = list()!.querySelector(":scope > div + div > span")!
  expect(getComputedStyle(label).letterSpacing).not.toBe("normal")

  list()!.parentElement!.scrollTo(0, 10)
  await userEvent.type(filterField(), "the")
  await expect
    .poll(() => list()!.querySelector('[role="status"]')?.textContent)
    .toBe("2 found")
  // A word not given stays the item's.
  expect(filterField().getAttribute("aria-label")).toBe("Filter pages")
})

it("is readable on the page by day and by night", async () => {
  await mount(
    <Docs value={{ nav: NAV }}>
      <Shown />
    </Docs>
  )
  const label = list()!.querySelector(":scope > div + div > span")!
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [
      label,
      row("/docs/themes"),
      row("/docs/tokens"),
      row("/docs/cli").lastElementChild!,
    ])
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

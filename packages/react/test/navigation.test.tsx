import { useEffect } from "react"
import type { NavBranch, NavGroup, PageMeta } from "@kirana-docs/core/types"
import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import {
  filterNav,
  groupsOf,
  matchParts,
  sectionOf,
  sectionPages,
  tabFor,
  trailOf,
  useBranch,
  useRowPlate,
  useScrollMemory,
  useTabPlate,
} from "../src/navigation.ts"
import { mount } from "./mount.tsx"

const FRAMEWORKS: NavBranch = {
  label: "Frameworks",
  items: [
    { title: "React", href: "/docs/frameworks/react" },
    { title: "Vue", href: "/docs/frameworks/vue" },
  ],
}

const NAV: readonly NavGroup[] = [
  {
    slug: "start",
    label: "Get started",
    items: [{ title: "Installation", href: "/docs/install" }, FRAMEWORKS],
  },
  {
    slug: "styling",
    label: "Styling",
    items: [{ title: "Tokens", href: "/docs/tokens" }],
  },
  {
    slug: "reference",
    label: "Reference",
    items: [{ title: "The command", href: "/docs/cli", kind: "cli" }],
  },
]

const TABS = [
  { id: "learn", label: "Learn", sections: ["styling", "gone", "start"] },
  { id: "reference", label: "Reference", sections: ["reference"] },
]

const meta = (href: string, section: string, extra?: Partial<PageMeta>) =>
  ({
    href,
    title: href,
    description: "",
    section,
    order: 1,
    ...extra,
  }) satisfies PageMeta

it("finds a page's section, a variant's by the address its variants share too", () => {
  const pages = [
    meta("/docs/tokens", "styling"),
    meta("/docs/components/react/button", "components", {
      variant: {
        id: "react",
        label: "React",
        name: "button",
        of: "/docs/components/button",
        default: true,
        siblings: [],
      },
    }),
  ]
  expect(sectionOf(pages, "/docs/tokens")).toBe("styling")
  expect(sectionOf(pages, "/docs/components/react/button")).toBe("components")
  expect(sectionOf(pages, "/docs/components/button")).toBe("components")
  expect(sectionOf(pages, "/docs/nowhere")).toBeUndefined()
})

it("lists a section's pages in the navigation's order, without its index", () => {
  const nav: readonly NavGroup[] = [
    {
      slug: "components",
      label: "Components",
      items: [
        { title: "Components", href: "/docs/components" },
        { title: "Button", href: "/docs/components/button", new: true },
        {
          label: "Forms",
          items: [
            { title: "Field", href: "/docs/components/field" },
            { title: "Input", href: "/docs/components/input", kind: "api" },
          ],
        },
      ],
    },
  ]
  const variant = (id: string, isDefault: boolean) => ({
    id,
    label: id,
    name: "button",
    of: "/docs/components/button",
    default: isDefault,
    siblings: [],
  })
  const pages = [
    meta("/docs/components", "components", { description: "All of them." }),
    // A page published once per variant is described by its default variant.
    meta("/docs/components/aria/button", "components", {
      description: "On React Aria.",
      variant: variant("aria", false),
    }),
    meta("/docs/components/base/button", "components", {
      description: "A button.",
      variant: variant("base", true),
    }),
    meta("/docs/components/field", "components", { description: "A field." }),
    meta("/docs/components/input", "components"),
  ]
  // A branch's pages are among them; the index, at the section's slug, is not.
  expect(sectionPages(nav, pages, "components")).toEqual([
    {
      title: "Button",
      href: "/docs/components/button",
      new: true,
      description: "A button.",
    },
    {
      title: "Field",
      href: "/docs/components/field",
      description: "A field.",
    },
    // A page that says nothing about itself has no description, not an empty one.
    { title: "Input", href: "/docs/components/input", kind: "api" },
  ])
  // An index named is the one left out, and so is one under another address for the docs.
  expect(
    sectionPages(nav, pages, "components", {
      index: "/docs/components/button",
    }).map((listed) => listed.title)
  ).toEqual(["Components", "Field", "Input"])
  expect(
    sectionPages(nav, pages, "components", { basePath: "/guide" })
  ).toHaveLength(4)
  expect(
    sectionPages(
      [{ ...nav[0]!, items: [{ title: "Start", href: "/guide/components" }] }],
      [],
      "components",
      { basePath: "/guide" }
    )
  ).toEqual([])
  // A section the navigation lacks, or none, lists nothing.
  expect(sectionPages(nav, pages, "gone")).toEqual([])
  expect(sectionPages(nav, pages, undefined)).toEqual([])
})

it("says where a page is: its tab, linked, then its section", () => {
  const tabs = TABS.map((tab) => ({ ...tab, href: `/docs/${tab.id}` }))
  expect(trailOf(NAV, tabs, "styling")).toEqual([
    { label: "Learn", href: "/docs/learn" },
    { label: "Styling" },
  ])
  // A section named as its tab is said once, as where the reader is.
  expect(trailOf(NAV, tabs, "reference")).toEqual([{ label: "Reference" }])
  // A section the navigation lacks: the page is in its tab, or the first one.
  expect(trailOf(NAV, tabs, "gone")).toEqual([
    { label: "Learn", href: "/docs/learn" },
  ])
  expect(trailOf(NAV, tabs, undefined)).toEqual([
    { label: "Learn", href: "/docs/learn" },
  ])
  // Docs without tabs have sections alone, and nothing is said of a page in none.
  expect(trailOf(NAV, [], "start")).toEqual([{ label: "Get started" }])
  expect(trailOf(NAV, [], "gone")).toEqual([])
})

it("gives a page the tab that owns its section, and the first tab otherwise", () => {
  // What a frame adds to a tab is kept.
  expect(tabFor(TABS, "reference")?.label).toBe("Reference")
  expect(tabFor(TABS, "start")?.id).toBe("learn")
  expect(tabFor(TABS, "unlisted")?.id).toBe("learn")
  expect(tabFor(TABS, undefined)?.id).toBe("learn")
  expect(tabFor([], "start")).toBeUndefined()
})

it("lists a tab's groups in the tab's order, without a section the navigation lacks", () => {
  expect(groupsOf(NAV, TABS[0]).map((group) => group.slug)).toEqual([
    "styling",
    "start",
  ])
  expect(groupsOf(NAV, undefined)).toEqual([])
})

it("filters the pages by every word, in a title or in where the page is", () => {
  const found = (query: string) =>
    filterNav(NAV, query).map(({ item, trail }) => `${trail}: ${item.title}`)
  expect(found("  ")).toEqual([])
  expect(found("vue")).toEqual(["Get started › Frameworks: Vue"])
  // A branch's name finds its pages; so does the group's, for every page in it.
  expect(found("frameworks")).toEqual([
    "Get started › Frameworks: React",
    "Get started › Frameworks: Vue",
  ])
  expect(found("Started REACT started")).toEqual([
    "Get started › Frameworks: React",
  ])
  expect(found("reference command")).toEqual(["Reference: The command"])
  expect(found("tokens vue")).toEqual([])
  expect(filterNav(NAV, "tokens")[0]).toEqual({
    item: { title: "Tokens", href: "/docs/tokens" },
    group: "Styling",
    trail: "Styling",
  })
})

function Branch({ current }: { current: string }) {
  const [open, setOpen] = useBranch(FRAMEWORKS, current)
  return (
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
      Frameworks
    </button>
  )
}

const branch = () => page.getByRole("button", { name: "Frameworks" })
const expanded = (value: boolean) =>
  expect.element(branch()).toHaveAttribute("aria-expanded", String(value))

it("opens a branch that holds the page, and again when the reader navigates into it", async () => {
  const { render } = mount(<Branch current="/docs/install" />)
  await expanded(false)

  // Into the branch: it opens.
  render(<Branch current="/docs/frameworks/vue" />)
  await expanded(true)

  // Closed by the reader, it stays closed on the branch's other page and outside it.
  await userEvent.click(branch())
  await expanded(false)
  render(<Branch current="/docs/frameworks/react" />)
  render(<Branch current="/docs/tokens" />)
  await expanded(false)

  // Opened by the reader outside the branch, it stays open.
  await userEvent.click(branch())
  await expanded(true)
  render(<Branch current="/docs/install" />)
  await expanded(true)
})

it("starts a branch open on one of its own pages", async () => {
  mount(<Branch current="/docs/frameworks/react" />)
  await expanded(true)
})

function Sidebar({ name = "test:sidebar" }: { name?: string }) {
  const scroller = useScrollMemory(name)
  return (
    <div ref={scroller} data-scroller style={{ height: 100, overflow: "auto" }}>
      <div style={{ height: 1000 }} />
    </div>
  )
}

const scroller = () => document.querySelector<HTMLElement>("[data-scroller]")
const scrolled = () => scroller()?.scrollTop

it("returns a scroller to where the reader left it on the page before", async () => {
  sessionStorage.removeItem("test:sidebar")
  const first = mount(<Sidebar />)
  await expect.poll(scrolled).toBe(0)
  scroller()!.scrollTop = 240
  await expect.poll(() => sessionStorage.getItem("test:sidebar")).toBe("240")

  // The next page draws the sidebar again.
  first.unmount()
  document.body.replaceChildren()
  const second = mount(<Sidebar />)
  await expect.poll(scrolled).toBe(240)

  // Another key is another scroller: it starts at the top, and the first one's place is kept.
  second.render(<Sidebar name="test:other" />)
  await expect.poll(scrolled).toBe(0)
  scroller()!.scrollTop = 60
  await expect.poll(() => sessionStorage.getItem("test:other")).toBe("60")
  expect(sessionStorage.getItem("test:sidebar")).toBe("240")
  sessionStorage.clear()
})

it("takes no element, as a ref joined with others by hand is given when its element goes", async () => {
  const given: ReturnType<typeof useScrollMemory>[] = []
  function Held() {
    const memory = useScrollMemory("test:held")
    useEffect(() => {
      given.push(memory)
    }, [memory])
    return null
  }
  mount(<Held />)
  await expect.poll(() => given.length).toBe(1)
  expect(given[0]!(null)).toBeUndefined()
  expect(sessionStorage.getItem("test:held")).toBeNull()
})

it("starts at the top, and keeps nothing, where storage is refused", async () => {
  const refused = () => {
    throw new DOMException("refused", "SecurityError")
  }
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(refused)
  const kept = vi
    .spyOn(Storage.prototype, "setItem")
    .mockImplementation(refused)
  mount(<Sidebar />)
  await expect.poll(scrolled).toBe(0)
  scroller()!.scrollTop = 120
  await expect.poll(() => kept.mock.calls.length).toBeGreaterThan(0)
  expect(scrolled()).toBe(120)
})

it("cuts a title where a query's words are in it, whatever their case", () => {
  expect(matchParts("Design tokens", "token")).toEqual([
    { text: "Design ", match: false },
    { text: "token", match: true },
    { text: "s", match: false },
  ])
  expect(matchParts("Tokens and tokens", "TOKENS")).toEqual([
    { text: "Tokens", match: true },
    { text: " and ", match: false },
    { text: "tokens", match: true },
  ])
  // Every word of the query, in the order the title has them.
  expect(
    matchParts("Install the command", "  the   install the ")
      .filter((part) => part.match)
      .map((part) => part.text)
  ).toEqual(["Install", "the"])
  // A word is read as it is typed, not as a pattern.
  expect(matchParts("C++ (beta)", "c++ (")).toEqual([
    { text: "C++", match: true },
    { text: " ", match: false },
    { text: "(", match: true },
    { text: "beta)", match: false },
  ])
  expect(matchParts("Tokens", "x")).toEqual([{ text: "Tokens", match: false }])
  expect(matchParts("Tokens", "  ")).toEqual([{ text: "Tokens", match: false }])
  expect(matchParts("", "tokens")).toEqual([])
  expect(matchParts("", "")).toEqual([])
})

/** A sidebar as a frame draws it: rows 30 px tall under a label, one in a branch that can close. */
function Rows({
  current,
  branchOpen = true,
  onPlace,
}: {
  current: string
  branchOpen?: boolean
  onPlace?: (place: () => void) => void
}) {
  const { list, plate, place, onPointerOver, onPointerLeave } = useRowPlate<
    HTMLElement,
    HTMLDivElement
  >(current)
  onPlace?.(place)
  const row = (href: string) => (
    <a href={href} data-row={href} style={{ display: "block", height: 30 }}>
      <span>{href}</span>
    </a>
  )
  return (
    <nav
      ref={list}
      onPointerOver={onPointerOver}
      onPointerLeave={onPointerLeave}
      style={{ position: "relative", width: 200, marginTop: 40 }}
    >
      <div
        ref={plate}
        data-plate
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          pointerEvents: "none",
        }}
      />
      <p data-label style={{ height: 20, margin: 0 }}>
        Styling
      </p>
      {row("/docs/tokens")}
      {row("/docs/themes")}
      <div data-branch style={{ display: branchOpen ? "block" : "none" }}>
        {row("/docs/frameworks/react")}
      </div>
    </nav>
  )
}

const plateOf = () => document.querySelector<HTMLElement>("[data-plate]")!
const rowAt = (href: string) =>
  document.querySelector<HTMLElement>(`[data-row="${href}"]`)!
/** Where a row is in its list, as the plate is told. */
const placeOf = (href: string) => {
  const list = document.querySelector("nav")!.getBoundingClientRect()
  const row = rowAt(href).getBoundingClientRect()
  return [`0px ${row.top - list.top}px`, `${row.height}px`]
}
const plateAt = () => [plateOf().style.translate, plateOf().style.height]

it("rests the plate on the current page's row and slides it under the pointer", async () => {
  const { unmount } = mount(<Rows current="/docs/tokens" />)
  await expect.poll(() => plateOf()?.dataset.placed).toBe("")
  expect(plateOf().dataset.shown).toBe("")
  expect(plateAt()).toEqual(["0px 20px", "30px"])

  // Over a row, and over what is inside a row.
  await userEvent.hover(rowAt("/docs/themes").querySelector("span")!)
  await expect.poll(plateAt).toEqual(placeOf("/docs/themes"))
  // To another part of the same row: nothing to move.
  await userEvent.hover(rowAt("/docs/themes"))
  expect(plateAt()).toEqual(placeOf("/docs/themes"))

  // Between rows nothing is hovered, and outside the list neither: back to the page's own.
  await userEvent.hover(document.querySelector("[data-label]")!)
  await expect.poll(plateAt).toEqual(placeOf("/docs/tokens"))
  await userEvent.hover(rowAt("/docs/frameworks/react"))
  await expect.poll(plateAt).toEqual(placeOf("/docs/frameworks/react"))
  await userEvent.unhover(document.querySelector("nav")!)
  await expect.poll(plateAt).toEqual(placeOf("/docs/tokens"))

  unmount()
})

it("shows no plate for a page in a closed branch, and places it again when asked", async () => {
  let place = () => {}
  const keep = (next: () => void) => {
    place = next
  }
  const { render } = mount(
    <Rows current="/docs/frameworks/react" branchOpen={false} onPlace={keep} />
  )
  await expect
    .poll(() => document.querySelector("[data-branch]"))
    .not.toBeNull()
  expect(plateOf().dataset.shown).toBeUndefined()
  expect(plateOf().dataset.placed).toBeUndefined()

  // The branch opens with no render of the sidebar: a collapsible's own state.
  document.querySelector<HTMLElement>("[data-branch]")!.style.display = "block"
  place()
  expect(plateOf().dataset.shown).toBe("")
  expect(plateAt()).toEqual(placeOf("/docs/frameworks/react"))

  // Another page: the plate follows the render.
  render(<Rows current="/docs/themes" onPlace={keep} />)
  await expect.poll(plateAt).toEqual(placeOf("/docs/themes"))
  // And a page the sidebar does not list has none.
  render(<Rows current="/docs/elsewhere" onPlace={keep} />)
  await expect.poll(() => plateOf().dataset.shown).toBeUndefined()
})

/** A row of tabs as a frame draws it: each tab its own width, the active one with its plate. */
function TabRow({
  active,
  still = false,
}: {
  active?: string
  /** A reader who asked for less motion: the plate's styles give it no transition. */
  still?: boolean
}) {
  const { row, plate } = useTabPlate<HTMLElement, HTMLSpanElement>(active)
  return (
    <nav
      ref={row}
      style={{ display: "flex", gap: 8, width: 200, overflowX: "auto" }}
    >
      {/* The plate's look is a stylesheet's, as in a frame: the hook writes on the element. */}
      <style>{`
        [data-tab-plate] { position: absolute; inset: 0; }
        [data-tab-plate="moving"] { transition: translate 300ms linear, right 300ms linear; }
      `}</style>
      {[
        ["learn", 60],
        ["styling", 90],
        ["reference", 120],
      ].map(([id, width]) => (
        <a
          key={id}
          href={`#${id}`}
          data-tab={id}
          style={{ position: "relative", flexShrink: 0, width, height: 30 }}
        >
          {id === active ? (
            <span ref={plate} data-tab-plate={still ? "still" : "moving"} />
          ) : null}
        </a>
      ))}
    </nav>
  )
}

const tabPlate = () => document.querySelector<HTMLElement>("[data-tab-plate]")!
const tabBox = (id: string) =>
  document.querySelector(`[data-tab="${id}"]`)!.getBoundingClientRect()
const near = (a: DOMRect, b: DOMRect) =>
  Math.abs(a.left - b.left) < 1 && Math.abs(a.width - b.width) < 1

it("slides the plate from the tab it was under to the active one, with its own transition", async () => {
  const { render } = mount(<TabRow active="learn" />)
  await expect.poll(() => tabPlate()).not.toBeNull()
  // The first plate is drawn where it stands.
  expect(tabPlate().getAnimations()).toEqual([])
  expect(near(tabPlate().getBoundingClientRect(), tabBox("learn"))).toBe(true)

  render(<TabRow active="styling" />)
  // It starts over the tab it left, and travels.
  await expect.poll(() => tabPlate().getAnimations().length).toBe(2)
  expect(near(tabPlate().getBoundingClientRect(), tabBox("styling"))).toBe(
    false
  )
  // Nothing of the move is left on the element once it is let go.
  expect(tabPlate().style.translate).toBe("")
  expect(tabPlate().style.right).toBe("")
  expect(tabPlate().style.transition).toBe("")
  await expect
    .poll(() => tabPlate().getAnimations().length, { timeout: 2000 })
    .toBe(0)
  expect(near(tabPlate().getBoundingClientRect(), tabBox("styling"))).toBe(true)

  // The same tab again moves nothing.
  render(<TabRow active="styling" />)
  await new Promise((resolve) => requestAnimationFrame(resolve))
  expect(tabPlate().getAnimations()).toEqual([])
})

it("measures in a row that has been scrolled, and draws in place where the styles give no motion", async () => {
  const { render } = mount(<TabRow active="learn" still />)
  await expect.poll(() => tabPlate()).not.toBeNull()
  render(<TabRow active="reference" still />)
  await expect
    .poll(() => near(tabPlate().getBoundingClientRect(), tabBox("reference")))
    .toBe(true)
  expect(tabPlate().getAnimations()).toEqual([])

  // Scrolled to its end, then back to the first tab: the move is told from the row's start.
  document.querySelector("nav")!.scrollLeft = 200
  render(<TabRow active="learn" />)
  await expect.poll(() => tabPlate().getAnimations().length).toBe(2)
  await expect
    .poll(() => tabPlate().getAnimations().length, { timeout: 2000 })
    .toBe(0)
  expect(near(tabPlate().getBoundingClientRect(), tabBox("learn"))).toBe(true)
})

it("draws the plate in place after a page with no active tab", async () => {
  const { render } = mount(<TabRow active="learn" />)
  await expect.poll(() => tabPlate()).not.toBeNull()
  render(<TabRow />)
  await expect.poll(() => document.querySelector("[data-tab-plate]")).toBeNull()
  render(<TabRow active="reference" />)
  await expect
    .poll(() => document.querySelector("[data-tab-plate]"))
    .not.toBeNull()
  expect(tabPlate().getAnimations()).toEqual([])
  expect(near(tabPlate().getBoundingClientRect(), tabBox("reference"))).toBe(
    true
  )
})

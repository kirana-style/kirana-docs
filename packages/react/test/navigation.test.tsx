import { useEffect } from "react"
import type { NavBranch, NavGroup, PageMeta } from "@kirana-docs/core/types"
import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import {
  filterNav,
  groupsOf,
  sectionOf,
  tabFor,
  trailOf,
  useBranch,
  useScrollMemory,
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

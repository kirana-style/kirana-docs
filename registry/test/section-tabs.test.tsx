import type { LinkedTab } from "@kirana-docs/react/navigation"
import { css } from "@kirana-style/core"
import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { SectionSwitcher } from "@/components/docs/section-switcher"
import { SectionTabs } from "@/components/docs/section-tabs"
import {
  Docs,
  contrast,
  mount,
  reducedDurations,
  styled,
  touchSize,
} from "./page.tsx"

const TABS: readonly LinkedTab[] = [
  { id: "learn", label: "Learn", href: "/docs", sections: ["start"] },
  {
    id: "styling",
    label: "Styling",
    href: "/docs/tokens",
    sections: ["styling"],
  },
  {
    id: "reference",
    label: "Reference",
    href: "/docs/cli",
    sections: ["reference"],
  },
]

const own = css({ marginBlockStart: "8px" })

const row = () => document.querySelector("nav")
const tab = (name: string) =>
  page.getByRole("link", { name }).query() as HTMLAnchorElement
const plate = () => row()!.querySelector<HTMLElement>("a > span[aria-hidden]")
const box = (element: Element) => element.getBoundingClientRect()
const under = (name: string) =>
  Math.abs(box(plate()!).left - box(tab(name)).left) < 0.75 &&
  Math.abs(box(plate()!).width - box(tab(name)).width) < 0.75

it("lists the sections as links, the reader's one said and in the page's ink", async () => {
  await mount(
    <Docs>
      <SectionTabs tabs={TABS} active="styling" />
    </Docs>
  )
  expect(row()!.getAttribute("aria-label")).toBe("Documentation sections")
  expect(
    [...row()!.querySelectorAll("a")].map((link) => [
      link.textContent,
      link.getAttribute("href"),
      link.getAttribute("aria-current"),
    ])
  ).toEqual([
    ["Learn", "/docs", null],
    ["Styling", "/docs/tokens", "true"],
    ["Reference", "/docs/cli", null],
  ])
  expect(getComputedStyle(tab("Styling")).color).not.toBe(
    getComputedStyle(tab("Learn")).color
  )
  // One plate, under the reader's section, behind its name.
  expect(row()!.querySelectorAll("a > span[aria-hidden]")).toHaveLength(1)
  expect(under("Styling")).toBe(true)
  expect(plate()!.getAnimations()).toEqual([])
  expect(getComputedStyle(plate()!).backgroundColor).not.toBe(
    getComputedStyle(row()!).backgroundColor
  )
})

it("slides the plate to the section a reader goes to, and holds it still for less motion", async () => {
  const { render } = await mount(
    <Docs>
      <SectionTabs tabs={TABS} active="learn" />
    </Docs>
  )
  expect(under("Learn")).toBe(true)

  render(
    <Docs>
      <SectionTabs tabs={TABS} active="reference" />
    </Docs>
  )
  await expect.poll(() => plate()!.getAnimations().length).toBeGreaterThan(0)
  expect(under("Reference")).toBe(false)
  await expect
    .poll(() => plate()!.getAnimations().length, { timeout: 2000 })
    .toBe(0)
  expect(under("Reference")).toBe(true)
  expect(reducedDurations(plate()!)).toEqual(["0s"])

  // A page in no section of the tabs has no plate.
  render(
    <Docs>
      <SectionTabs tabs={TABS} active={undefined} />
    </Docs>
  )
  await expect.poll(plate).toBeNull()
  expect(row()!.querySelector("[aria-current]")).toBeNull()
})

it("takes links that lead out of the docs, a site's marks, name and place", async () => {
  await mount(
    <Docs>
      <SectionTabs
        tabs={TABS}
        active="learn"
        links={[{ label: "Blog", href: "/blog" }]}
        mark={(each) => <i data-mark>{each.id.slice(0, 1)}</i>}
        label="Parts"
        sx={own}
      />
    </Docs>
  )
  expect(row()!.getAttribute("aria-label")).toBe("Parts")
  expect(getComputedStyle(row()!).marginBlockStart).toBe("8px")
  const links = [...row()!.querySelectorAll("a")]
  expect(links.map((link) => link.textContent)).toEqual([
    "lLearn",
    "sStyling",
    "rReference",
    "Blog",
  ])
  // A link out is never where the reader is, and has no mark of a section.
  expect(links[3]!.getAttribute("href")).toBe("/blog")
  expect(links[3]!.hasAttribute("aria-current")).toBe(false)
  expect(links[3]!.querySelector("[data-mark]")).toBeNull()
})

it("scrolls in a narrow place, keeps the focus ring inside, and is readable in both schemes", async () => {
  await page.viewport(390, 600)
  await mount(
    <Docs>
      <div style={{ width: 180 }}>
        <SectionTabs tabs={TABS} active="learn" />
      </div>
    </Docs>
  )
  expect(row()!.scrollWidth).toBeGreaterThan(row()!.clientWidth)
  expect(document.documentElement.scrollWidth).toBe(390)
  await userEvent.tab()
  expect(document.activeElement).toBe(tab("Learn"))
  expect(getComputedStyle(tab("Learn")).outlineOffset).toBe("-2px")
  expect(getComputedStyle(tab("Learn")).outlineStyle).not.toBe("none")

  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [tab("Learn"), tab("Styling")])
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

const switcher = () =>
  document.querySelector<HTMLElement>('button[aria-haspopup="menu"]')
const choices = () =>
  [...document.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]')].map(
    (item) => [item.tagName, item.textContent, item.getAttribute("href")]
  )

it("shows the reader's section as one row, and opens the others as links", async () => {
  const onNavigate = vi.fn()
  await mount(
    <Docs>
      <div style={{ width: 300 }}>
        <SectionSwitcher tabs={TABS} active="styling" onNavigate={onNavigate} />
      </div>
    </Docs>
  )
  expect(switcher()!.textContent).toBe("StylingSwitch section")
  expect(box(switcher()!).width).toBe(300)
  expect(box(switcher()!).height).toBeGreaterThanOrEqual(44)
  expect(switcher()!.querySelector("svg")!.childElementCount).toBeGreaterThan(0)
  expect(document.querySelector('[role="menu"]')).toBeNull()

  await userEvent.click(switcher()!)
  await expect.poll(() => choices().length).toBe(2)
  await styled()
  expect(choices()).toEqual([
    ["A", "Learn", "/docs"],
    ["A", "Reference", "/docs/cli"],
  ])
  expect(
    touchSize(document.querySelector('[role="menuitem"]')!).height
  ).toEqual(["2.75rem"])

  // Choosing one tells what holds the switcher, and the menu goes.
  await userEvent.click(page.getByRole("menuitem", { name: "Reference" }))
  expect(onNavigate).toHaveBeenCalledTimes(1)
  await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull()
})

it("is worked from the keyboard, and says so when no section is the reader's", async () => {
  await mount(
    <Docs>
      <SectionSwitcher
        tabs={TABS}
        active={undefined}
        label="Parts"
        hint="Choose one"
        sx={own}
        mark={(each) => <i data-mark>{each.id.slice(0, 1)}</i>}
      />
    </Docs>
  )
  // No section is the reader's: every one is offered, and the row has no mark of one.
  expect(switcher()!.textContent).toBe("PartsChoose one")
  expect(switcher()!.querySelector("[data-mark]")).toBeNull()
  expect(getComputedStyle(switcher()!).marginBlockStart).toBe("8px")

  await userEvent.tab()
  expect(document.activeElement).toBe(switcher())
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => choices().length).toBe(3)
  expect(choices().map(([, text]) => text)).toEqual([
    "lLearn",
    "sStyling",
    "rReference",
  ])
  await userEvent.keyboard("{Escape}")
  await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull()
  await expect.poll(() => document.activeElement).toBe(switcher())
})

it("draws the reader's section's mark on its row", async () => {
  await mount(
    <Docs>
      <SectionSwitcher
        tabs={TABS}
        active="learn"
        mark={(each) => <i data-mark>{each.id.slice(0, 1)}</i>}
      />
    </Docs>
  )
  expect(switcher()!.querySelector("[data-mark]")!.textContent).toBe("l")
  expect(switcher()!.textContent).toBe("lLearnSwitch section")
})

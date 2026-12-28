import type { PageMeta } from "@kirana-docs/core/types"
import { css } from "@kirana-style/core"
import { expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { DocsPage } from "@/components/docs/page"
import { PageSource } from "@/components/docs/page-source"
import { Docs, contrast, mount } from "./page.tsx"

const PAGE: PageMeta = {
  href: "/docs/tokens",
  file: "content/docs/tokens.md",
  title: "Tokens",
  description: "",
  section: "styling",
  order: 1,
}
const EDIT = "https://github.com/acme/site/edit/main/apps/docs"
const DAY = "2026-12-28"

const own = css({ marginBlockStart: "24px" })

const main = () => document.querySelector("main")!
const row = () => main().firstElementChild
const link = () => document.querySelector<HTMLAnchorElement>("main a")
const time = () => document.querySelector("main time")
const box = (element: Element) => element.getBoundingClientRect()

it("links to the page's source and says the day it changed, at the ends of one line", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Docs value={{ editUrl: EDIT }}>
      <main>
        <PageSource page={PAGE} updated={DAY} sx={own} />
      </main>
    </Docs>
  )
  expect(link()!.href).toBe(`${EDIT}/content/docs/tokens.md`)
  expect(link()!.target).toBe("_blank")
  expect(link()!.rel).toBe("noreferrer")
  expect(link()!.textContent).toBe("Edit this page")
  expect(row()!.textContent).toBe(
    "Edit this pageLast updated December 28, 2026"
  )
  expect(time()!.getAttribute("datetime")).toBe(DAY)

  // The pencil is drawn, before the words, and not read out.
  const pencil = link()!.querySelector("svg")!
  expect(pencil.childElementCount).toBeGreaterThan(0)
  expect(pencil.getAttribute("aria-hidden")).toBe("true")
  expect(box(pencil).width).toBe(14)
  expect(box(pencil).left).toBe(box(link()!).left)

  expect(box(link()!).left).toBe(box(row()!).left)
  expect(box(time()!).right).toBeCloseTo(box(row()!).right, 0)
  expect(box(time()!).top).toBeLessThan(box(link()!).bottom)
  expect(getComputedStyle(row()!).marginBlockStart).toBe("24px")
})

it("turns with the line's direction", async () => {
  document.documentElement.dir = "rtl"
  await mount(
    <Docs value={{ editUrl: EDIT }}>
      <main>
        <PageSource page={PAGE} updated={DAY} />
      </main>
    </Docs>
  )
  expect(box(link()!).right).toBe(box(row()!).right)
  expect(box(link()!.querySelector("svg")!).right).toBe(box(link()!).right)
  expect(box(time()!.parentElement!).left).toBeCloseTo(box(row()!).left, 0)
})

it("draws either part alone, and nothing for a page with neither", async () => {
  const { render } = await mount(
    <Docs value={{ editUrl: EDIT }}>
      <main>
        <PageSource page={PAGE} />
      </main>
    </Docs>
  )
  expect(row()!.textContent).toBe("Edit this page")
  expect(time()).toBeNull()

  render(
    <Docs>
      <main>
        <PageSource page={PAGE} updated={DAY} />
      </main>
    </Docs>
  )
  expect(row()!.textContent).toBe("Last updated December 28, 2026")
  expect(link()).toBeNull()

  // A page the site says nobody edits, with no day.
  render(
    <Docs value={{ editUrl: () => undefined }}>
      <main>
        <PageSource page={PAGE} />
      </main>
    </Docs>
  )
  expect(main().childNodes).toHaveLength(0)
})

it("takes a site's own words, language and address", async () => {
  await mount(
    <Docs value={{ editUrl: ({ href }) => `https://cms.example${href}` }}>
      <main>
        <PageSource
          page={PAGE}
          updated={DAY}
          editLabel="Sunting halaman ini"
          updatedLabel="Diperbarui"
          locale="id"
        />
      </main>
    </Docs>
  )
  expect(row()!.textContent).toBe(
    "Sunting halaman iniDiperbarui 28 Desember 2026"
  )
  expect(link()!.href).toBe("https://cms.example/docs/tokens")
})

it("is worked by keyboard and by a finger, and fits a narrow screen", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Docs value={{ editUrl: EDIT }}>
      <main style={{ paddingBlock: 40 }}>
        <PageSource page={PAGE} updated={DAY} />
      </main>
    </Docs>
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  await userEvent.keyboard("{Tab}")
  expect(document.activeElement).toBe(link())
  expect(getComputedStyle(link()!).outlineStyle).not.toBe("none")
  // The area pressed reaches past the line of text: 44 px from its first point to its last.
  const { left, top, height } = box(link()!)
  const middle = top + height / 2
  for (const y of [middle - 21.5, middle + 21.5])
    expect(document.elementFromPoint(left + 20, y)).toBe(link())
})

it("is readable on the page by day and by night", async () => {
  await mount(
    <Docs value={{ editUrl: EDIT }}>
      <main>
        <PageSource page={PAGE} updated={DAY} />
      </main>
    </Docs>
  )
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [link()!, time()!])
      // Polled: a link's colour takes 150 ms to follow the scheme.
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

it("stands between a page's article and its neighbours, and leaves no space where nothing follows", async () => {
  await browser.viewport(1280, 800)
  const next = { ...PAGE, href: "/docs/themes", title: "Themes" }
  const { render } = await mount(
    <Docs value={{ editUrl: EDIT }}>
      <main>
        <DocsPage page={PAGE} headings={[]} next={next} updated={DAY}>
          <p id="last">The article.</p>
        </DocsPage>
      </main>
    </Docs>
  )
  const last = () => document.querySelector("#last")!
  const article = () => document.querySelector("article")!
  const edit = browser.getByRole("link", { name: "Edit this page" })
  const pager = browser.getByRole("navigation", { name: "Pagination" })
  expect(edit.query()!.getAttribute("href")).toBe(
    `${EDIT}/content/docs/tokens.md`
  )
  expect(time()!.getAttribute("datetime")).toBe(DAY)
  expect(box(edit.query()!).top - box(last()).bottom).toBeCloseTo(56, 0)
  expect(box(pager.query()!).top - box(edit.query()!).bottom).toBeCloseTo(24, 0)

  // As a site that gives neither has it: the pager alone, where it always was.
  render(
    <Docs>
      <main>
        <DocsPage page={PAGE} headings={[]} next={next}>
          <p id="last">The article.</p>
        </DocsPage>
      </main>
    </Docs>
  )
  expect(edit.query()).toBeNull()
  expect(box(pager.query()!).top - box(last()).bottom).toBeCloseTo(56, 0)

  render(
    <Docs>
      <main>
        <DocsPage page={PAGE} headings={[]}>
          <p id="last">The article.</p>
        </DocsPage>
      </main>
    </Docs>
  )
  expect(pager.query()).toBeNull()
  expect(box(article()).bottom).toBeCloseTo(box(last()).bottom, 0)
})

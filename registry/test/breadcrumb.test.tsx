import { css } from "@kirana-style/core"
import { expect, it } from "vite-plus/test"

import { Breadcrumb } from "@/components/docs/breadcrumb"
import { Docs, contrast, mount } from "./page.tsx"

const TRAIL = [{ label: "Guides", href: "/docs/guides" }, { label: "Theming" }]

const own = css({ marginBlockStart: "24px" })

const trail = () => document.querySelector("nav")
const steps = () => [...document.querySelectorAll("nav li")]
const here = () => document.querySelector('nav [aria-current="location"]')

it("lists the steps to a page, the last one where the reader is", async () => {
  await mount(
    <Docs>
      <Breadcrumb crumbs={TRAIL} />
    </Docs>
  )
  await expect.poll(trail).not.toBeNull()

  expect(trail()!.getAttribute("aria-label")).toBe("Breadcrumb")
  expect(trail()!.firstElementChild!.tagName).toBe("OL")
  expect(steps().map((step) => step.textContent)).toEqual(["Guides", "Theming"])

  // A step on the way is a link; where the reader is is not, and is in the page's ink.
  const link = steps()[0]!.querySelector("a")!
  expect(link.getAttribute("href")).toBe("/docs/guides")
  expect(link.hasAttribute("aria-current")).toBe(false)
  expect(here()!.tagName).toBe("SPAN")
  expect(here()!.textContent).toBe("Theming")
  expect(getComputedStyle(here()!).color).not.toBe(getComputedStyle(link).color)
})

it("draws an arrow between two steps and none before the first", async () => {
  await mount(
    <Docs>
      <Breadcrumb crumbs={TRAIL} />
    </Docs>
  )
  await expect.poll(trail).not.toBeNull()

  expect(steps()[0]!.querySelector("svg")).toBeNull()
  const arrow = steps()[1]!.querySelector("svg")!
  // Drawn, not an empty box, and not read out.
  expect(arrow.childElementCount).toBeGreaterThan(0)
  expect(arrow.getAttribute("aria-hidden")).toBe("true")
  expect(arrow.getBoundingClientRect().width).toBe(12)
  // Before the step it leads to.
  expect(arrow.getBoundingClientRect().right).toBeLessThanOrEqual(
    here()!.getBoundingClientRect().left
  )

  // Where a line runs from the right, it points the other way.
  expect(getComputedStyle(arrow).rotate).toBe("0deg")
  document.documentElement.dir = "rtl"
  expect(getComputedStyle(arrow).rotate).toBe("180deg")
  expect(arrow.getBoundingClientRect().left).toBeGreaterThanOrEqual(
    here()!.getBoundingClientRect().right
  )
})

it("says a page in its tab alone is there, and keeps the tab's link", async () => {
  await mount(
    <Docs>
      <Breadcrumb crumbs={[TRAIL[0]!]} />
    </Docs>
  )
  await expect.poll(trail).not.toBeNull()
  expect(here()!.tagName).toBe("A")
  expect(here()!.getAttribute("href")).toBe("/docs/guides")
  expect(document.querySelector("nav svg")).toBeNull()
})

it("is readable on the page by day and by night", async () => {
  await mount(
    <Docs>
      <Breadcrumb crumbs={TRAIL} />
    </Docs>
  )
  await expect.poll(trail).not.toBeNull()
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [steps()[0]!.querySelector("a")!, here()!])
      // Polled: a link's colour takes 150 ms to follow the scheme.
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

it("takes a site's own name for the landmark and its place, and draws nothing with no steps", async () => {
  const { render } = await mount(
    <Docs>
      <Breadcrumb crumbs={TRAIL} label="You are here" sx={own} />
    </Docs>
  )
  await expect.poll(trail).not.toBeNull()
  expect(trail()!.getAttribute("aria-label")).toBe("You are here")
  expect(getComputedStyle(trail()!).marginBlockStart).toBe("24px")

  render(
    <Docs>
      <Breadcrumb crumbs={[]} />
    </Docs>
  )
  await expect.poll(trail).toBeNull()
})

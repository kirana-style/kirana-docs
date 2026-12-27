import { css } from "@kirana-style/core"
import { expect, it } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { WidthToggle } from "@/components/docs/width-toggle"
import { mount } from "./page.tsx"

const own = css({ marginInlineStart: "12px" })

const toggles = () => [...document.querySelectorAll<HTMLElement>("button")]
const pressed = () => toggles().map((each) => each.getAttribute("aria-pressed"))

it("shows where the column has room to give, and not below", async () => {
  await page.viewport(1024, 700)
  await mount(<WidthToggle />)
  await expect.poll(() => toggles().length).toBe(1)
  expect(getComputedStyle(toggles()[0]!).display).toBe("none")

  await page.viewport(1440, 700)
  await expect
    .poll(() => getComputedStyle(toggles()[0]!).display)
    .toBe("inline-flex")
  const [toggle] = toggles()
  expect(page.getByRole("button", { name: "Full width" }).query()).toBe(toggle)
  expect(toggle!.getAttribute("title")).toBe("Full width")
  expect(toggle!.querySelector("svg")!.childElementCount).toBeGreaterThan(0)
  expect(toggle!.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true")
})

it("stays pressed while the page is wide, keeps the choice, and shows it", async () => {
  await page.viewport(1440, 700)
  await mount(<WidthToggle />)
  await expect.poll(pressed).toEqual(["false"])
  const [toggle] = toggles()
  const off = getComputedStyle(toggle!).backgroundColor

  await userEvent.click(toggle!)
  await expect.poll(pressed).toEqual(["true"])
  expect(localStorage.getItem("docs-ui:wide")).toBe("1")
  // Moved off it, so what is seen is the pressed state and not the pointer's.
  await userEvent.unhover(toggle!)
  await expect
    .poll(() => getComputedStyle(toggle!).backgroundColor)
    .not.toBe(off)

  await userEvent.click(toggle!)
  await expect.poll(pressed).toEqual(["false"])
  expect(localStorage.getItem("docs-ui:wide")).toBe("0")
})

it("is one choice for every control on the page, and is pressed from the keyboard", async () => {
  await page.viewport(1440, 700)
  await mount(
    <>
      <WidthToggle />
      <WidthToggle label="Wide page" sx={own} />
    </>
  )
  await expect.poll(pressed).toEqual(["false", "false"])
  const [, second] = toggles()
  expect(second!.getAttribute("aria-label")).toBe("Wide page")
  expect(getComputedStyle(second!).marginInlineStart).toBe("12px")

  await userEvent.tab()
  expect(document.activeElement).toBe(toggles()[0])
  await userEvent.keyboard(" ")
  await expect.poll(pressed).toEqual(["true", "true"])
  await userEvent.tab()
  await userEvent.keyboard("{Enter}")
  await expect.poll(pressed).toEqual(["false", "false"])
})

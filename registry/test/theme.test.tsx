import { expect, it } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { ThemeMenu } from "@/components/docs/theme-menu"
import { ThemeToggle } from "@/components/docs/theme-toggle"
import { Site, contrast, mount, touchSize } from "./page.tsx"

const html = document.documentElement
const named = (role: string, name: string | RegExp) =>
  page.getByRole(role, { name }).query()
const shown = (element: Element) => getComputedStyle(element).display !== "none"

it("names the mode the page is in, and steps System, Light and Dark", async () => {
  await mount(
    <Site>
      <ThemeToggle />
    </Site>
  )
  await expect.poll(() => named("button", "Theme System")).not.toBeNull()
  const button = named("button", "Theme System")!
  // One name shows, with its icon drawn; the key is said by the button, not read out twice.
  const [system, light, dark] = [
    ...button.querySelectorAll(":scope > span:has(svg)"),
  ]
  expect([system, light, dark].map((mode) => shown(mode!))).toEqual([
    true,
    false,
    false,
  ])
  expect(system!.querySelector("svg")!.childElementCount).toBeGreaterThan(0)
  expect(system!.querySelector("svg")!.getBoundingClientRect().width).toBe(16)
  expect(button.getAttribute("aria-keyshortcuts")).toBe("D")
  expect(button.querySelector("kbd")!.textContent).toBe("D")
  expect(button.querySelector("kbd")!.getAttribute("aria-hidden")).toBe("true")

  await userEvent.click(button)
  await expect.poll(() => named("button", "Theme Light")).toBe(button)
  expect(html.dataset.mode).toBe("light")
  expect(getComputedStyle(html).colorScheme).toBe("light")
  expect([system, light, dark].map((mode) => shown(mode!))).toEqual([
    false,
    true,
    false,
  ])

  await userEvent.click(button)
  await expect.poll(() => named("button", "Theme Dark")).toBe(button)
  expect(getComputedStyle(html).colorScheme).toBe("dark")

  await userEvent.click(button)
  await expect.poll(() => named("button", "Theme System")).toBe(button)
})

it("reads the mode from <html>, where a saved one is before the page's scripts run", async () => {
  await mount(
    <Site>
      <ThemeToggle />
    </Site>
  )
  await expect.poll(() => named("button", "Theme System")).not.toBeNull()
  // The attribute alone, with React's state still saying System.
  html.dataset.mode = "dark"
  await expect.poll(() => named("button", "Theme Dark")).not.toBeNull()
  html.dataset.mode = "light"
  await expect.poll(() => named("button", "Theme Light")).not.toBeNull()
})

it("steps with D, for the one control that has the key", async () => {
  const { render } = await mount(
    <Site>
      <ThemeToggle />
      <ThemeToggle hotkey={false} />
    </Site>
  )
  await expect.poll(() => document.querySelectorAll("button").length).toBe(2)
  const [first, second] = [...document.querySelectorAll("button")]
  // One step for one press: the second control does not listen, and shows no key.
  await userEvent.keyboard("d")
  await expect.poll(() => html.dataset.mode).toBe("light")
  expect(second!.querySelector("kbd")).toBeNull()
  expect(second!.hasAttribute("aria-keyshortcuts")).toBe(false)
  expect(first!.textContent).toBe("ThemeSystemLightDarkD")

  // A control may show the key another part of the page listens for.
  render(
    <Site>
      <ThemeToggle hotkey={false} keycap />
    </Site>
  )
  await expect.poll(() => document.querySelectorAll("button").length).toBe(1)
  expect(document.querySelector("kbd")!.textContent).toBe("D")
  await userEvent.keyboard("d")
  expect(html.dataset.mode).toBe("light")
})

it("takes a site's own words, is a finger tall on a touch screen, and readable in both schemes", async () => {
  await mount(
    <Site>
      <ThemeToggle
        label="Colours"
        modes={{ system: "Auto", light: "Day", dark: "Night" }}
      />
    </Site>
  )
  await expect.poll(() => named("button", "Colours Auto")).not.toBeNull()
  const button = named("button", "Colours Auto")!
  expect(touchSize(button).height).toEqual(["2.75rem"])

  await userEvent.click(button)
  await expect.poll(() => named("button", "Colours Day")).toBe(button)
  await expect.poll(() => contrast(button)).toBeGreaterThanOrEqual(4.5)
  await userEvent.click(button)
  await expect.poll(() => named("button", "Colours Night")).toBe(button)
  await expect.poll(() => contrast(button)).toBeGreaterThanOrEqual(4.5)
})

const trigger = () => named("button", "Theme") as HTMLElement | null
const icons = () => [...trigger()!.querySelectorAll("svg")]
const choices = () =>
  [...document.querySelectorAll('[role="menuitemradio"]')].map((item) => [
    item.textContent,
    item.getAttribute("aria-checked"),
  ])

it("shows the sun or the moon the page is under, and opens the three modes", async () => {
  await mount(
    <Site>
      <ThemeMenu />
    </Site>
  )
  await expect.poll(trigger).not.toBeNull()
  expect(trigger()!.getAttribute("title")).toBe("Theme")
  expect(touchSize(trigger()!)).toEqual({
    width: ["2.75rem"],
    height: ["2.75rem"],
  })
  // The system's scheme here is light: the sun.
  expect(matchMedia("(prefers-color-scheme: dark)").matches).toBe(false)
  expect(icons().map(shown)).toEqual([true, false])
  expect(document.querySelector('[role="menu"]')).toBeNull()

  await userEvent.click(trigger()!)
  await expect.poll(choices).toEqual([
    ["Light", "false"],
    ["Dark", "false"],
    ["System", "true"],
  ])
  // Named by its heading, each choice with its drawing.
  expect(document.querySelector('[role="menu"]')!.textContent).toContain(
    "Theme"
  )
  for (const item of document.querySelectorAll('[role="menuitemradio"]'))
    expect(item.querySelector("svg")!.childElementCount).toBeGreaterThan(0)

  // A choice is seen where it was made: the menu stays, the page and the tick change.
  await userEvent.click(page.getByRole("menuitemradio", { name: "Dark" }))
  await expect.poll(() => html.dataset.mode).toBe("dark")
  expect(choices()).toEqual([
    ["Light", "false"],
    ["Dark", "true"],
    ["System", "false"],
  ])
  expect(icons().map(shown)).toEqual([false, true])

  // A pinned Light shows the sun whatever the system says.
  html.dataset.mode = "light"
  expect(icons().map(shown)).toEqual([true, false])
})

it("is worked from the keyboard, and gives the focus back when it closes", async () => {
  await mount(
    <Site>
      <ThemeMenu />
    </Site>
  )
  await expect.poll(trigger).not.toBeNull()
  await userEvent.tab()
  expect(document.activeElement).toBe(trigger())

  await userEvent.keyboard("{Enter}")
  await expect.poll(() => choices().length).toBe(3)
  await userEvent.keyboard("{Escape}")
  await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull()
  await expect.poll(() => document.activeElement).toBe(trigger())
  expect(html.dataset.mode).toBe("system")

  await userEvent.keyboard("{Enter}")
  await expect.poll(() => choices().length).toBe(3)
  await userEvent.keyboard("{ArrowDown}")
  await expect
    .poll(() => document.activeElement?.textContent)
    .toMatch(/Light|Dark|System/)
  const chosen = document.activeElement!.textContent!.toLowerCase()
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => html.dataset.mode).toBe(chosen)
  await userEvent.keyboard("{Escape}")
  await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull()
  await expect.poll(() => document.activeElement).toBe(trigger())
})

it("steps with D too, unless another control has the key, and takes a site's words", async () => {
  const { render } = await mount(
    <Site>
      <ThemeMenu />
    </Site>
  )
  await expect.poll(trigger).not.toBeNull()
  expect(trigger()!.getAttribute("aria-keyshortcuts")).toBe("D")
  await userEvent.keyboard("d")
  await expect.poll(() => html.dataset.mode).toBe("light")

  render(
    <Site>
      <ThemeMenu
        hotkey={false}
        label="Colours"
        modes={{ system: "Auto", light: "Day", dark: "Night" }}
      />
    </Site>
  )
  await expect.poll(() => named("button", "Colours")).not.toBeNull()
  const button = named("button", "Colours")!
  expect(button.hasAttribute("aria-keyshortcuts")).toBe(false)
  await userEvent.keyboard("d")
  expect(html.dataset.mode).toBe("light")

  await userEvent.click(button)
  await expect.poll(choices).toEqual([
    ["Day", "true"],
    ["Night", "false"],
    ["Auto", "false"],
  ])
  expect(document.querySelector('[role="menu"]')!.textContent).toContain(
    "Colours"
  )
})

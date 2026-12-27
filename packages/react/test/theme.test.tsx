import { renderToString } from "react-dom/server"
import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import {
  THEME_MODES,
  ThemeColorMeta,
  ThemeProvider,
  isThemeMode,
  modeScript,
  readThemeCookie,
  useTheme,
  useThemeHotkey,
} from "../src/theme.tsx"
import { mount } from "./mount.tsx"

const COOKIE = "test-theme"
const html = document.documentElement

/** The page as a site leaves it: no saved mode, nothing on `<html>`. */
function clean() {
  document.cookie = `${COOKIE}=; path=/; max-age=0`
  delete html.dataset.mode
  html.className = ""
}

function Toggle() {
  const { mode, setMode, cycleMode } = useTheme()
  return (
    <>
      <output>{mode}</output>
      <button type="button" onClick={cycleMode}>
        Next
      </button>
      <button type="button" onClick={() => setMode("dark")}>
        Dark
      </button>
    </>
  )
}

const shown = () => document.querySelector("output")?.textContent
const saved = () => readThemeCookie(document.cookie, COOKIE)

it("knows the three modes, and reads a saved one out of a cookie header", () => {
  expect(THEME_MODES).toEqual(["system", "light", "dark"])
  expect(isThemeMode("dark")).toBe(true)
  expect(isThemeMode("sepia")).toBe(false)
  expect(isThemeMode(undefined)).toBe(false)
  expect(readThemeCookie("a=1; test-theme=dark; b=2", COOKIE)).toBe("dark")
  expect(readThemeCookie("test-theme=light", COOKIE)).toBe("light")
  // Another cookie whose name ends the same, a value that is no mode, and no header at all.
  expect(readThemeCookie("my-test-theme=dark", COOKIE)).toBeUndefined()
  expect(readThemeCookie("test-theme=sepia", COOKIE)).toBeUndefined()
  expect(readThemeCookie(undefined, COOKIE)).toBeUndefined()
})

it("starts in the mode it is given, cycles through the three, and keeps the choice in its cookie", async () => {
  clean()
  mount(
    <ThemeProvider cookie={COOKIE}>
      <Toggle />
    </ThemeProvider>
  )
  await expect.poll(shown).toBe("system")
  expect(saved()).toBeUndefined()

  await userEvent.click(page.getByRole("button", { name: "Next" }))
  await expect.poll(shown).toBe("light")
  expect(saved()).toBe("light")
  await userEvent.click(page.getByRole("button", { name: "Next" }))
  await expect.poll(shown).toBe("dark")
  await userEvent.click(page.getByRole("button", { name: "Next" }))
  await expect.poll(shown).toBe("system")
  expect(saved()).toBe("system")
  clean()
})

it("starts from what the server read, and from what the page already shows before that", async () => {
  clean()
  const first = mount(
    <ThemeProvider defaultMode="light" cookie={COOKIE}>
      <Toggle />
    </ThemeProvider>
  )
  await expect.poll(shown).toBe("light")
  first.unmount()
  document.body.replaceChildren()

  // What the head script put on `<html>` wins: the page is drawn in it already.
  html.dataset.mode = "dark"
  const second = mount(
    <ThemeProvider defaultMode="light" cookie={COOKIE}>
      <Toggle />
    </ThemeProvider>
  )
  await expect.poll(shown).toBe("dark")
  second.unmount()
  document.body.replaceChildren()

  // A value that is no mode is not one to start from.
  html.dataset.mode = "sepia"
  mount(
    <ThemeProvider>
      <Toggle />
    </ThemeProvider>
  )
  await expect.poll(shown).toBe("system")
  clean()
})

it("lasts as long as the page without a cookie: nothing is written, and no tab is told", async () => {
  clean()
  const told: unknown[] = []
  const other = new BroadcastChannel(COOKIE)
  other.onmessage = (event) => told.push(event.data)
  mount(
    <ThemeProvider>
      <Toggle />
    </ThemeProvider>
  )
  await userEvent.click(page.getByRole("button", { name: "Dark" }))
  await expect.poll(shown).toBe("dark")
  expect(document.cookie).not.toContain(COOKIE)
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(told).toEqual([])
  other.close()
})

it("follows the site's other tabs, and tells them its own choice", async () => {
  clean()
  const told: unknown[] = []
  const other = new BroadcastChannel(COOKIE)
  other.onmessage = (event) => told.push(event.data)
  const { unmount } = mount(
    <ThemeProvider cookie={COOKIE}>
      <Toggle />
    </ThemeProvider>
  )
  await expect.poll(shown).toBe("system")

  other.postMessage("light")
  await expect.poll(shown).toBe("light")
  // What is no mode changes nothing.
  other.postMessage("sepia")
  other.postMessage({ mode: "dark" })
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(shown()).toBe("light")

  await userEvent.click(page.getByRole("button", { name: "Dark" }))
  await expect.poll(() => told).toEqual(["dark"])

  // Gone, it listens to no tab.
  unmount()
  other.postMessage("light")
  other.close()
  clean()
})

it("reads the cookie again when the page comes back from the back-forward cache", async () => {
  clean()
  mount(
    <ThemeProvider cookie={COOKIE}>
      <Toggle />
    </ThemeProvider>
  )
  await expect.poll(shown).toBe("system")
  const back = (persisted: boolean) =>
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted }))

  // Another tab chose dark while this page was kept.
  document.cookie = `${COOKIE}=dark; path=/`
  back(false)
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(shown()).toBe("system")
  back(true)
  await expect.poll(shown).toBe("dark")

  // No saved mode to come back to: it stays as it is.
  document.cookie = `${COOKIE}=; path=/; max-age=0`
  back(true)
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(shown()).toBe("dark")
  clean()
})

it("keeps the choice in its cookie in a browser without channels between tabs", async () => {
  clean()
  vi.stubGlobal("BroadcastChannel", undefined)
  try {
    mount(
      <ThemeProvider cookie={COOKIE}>
        <Toggle />
      </ThemeProvider>
    )
    await userEvent.click(page.getByRole("button", { name: "Dark" }))
    await expect.poll(shown).toBe("dark")
    expect(saved()).toBe("dark")
  } finally {
    vi.unstubAllGlobals()
    clean()
  }
})

function Keyed({ enabled, hotkey }: { enabled?: boolean; hotkey?: string }) {
  useThemeHotkey(enabled, hotkey)
  return (
    <>
      <output>{useTheme().mode}</output>
      <input aria-label="Name" />
      <textarea aria-label="Note" />
      <select aria-label="Choice">
        <option>One</option>
      </select>
      <p contentEditable suppressContentEditableWarning>
        Written here
      </p>
    </>
  )
}

it("steps the mode with D, from anywhere a reader is not typing", async () => {
  clean()
  mount(
    <ThemeProvider>
      <Keyed />
    </ThemeProvider>
  )
  await expect.poll(shown).toBe("system")

  await userEvent.keyboard("d")
  await expect.poll(shown).toBe("light")
  // The key as it is typed with Caps Lock on.
  await userEvent.keyboard("D")
  await expect.poll(shown).toBe("dark")

  // A shortcut of the browser's or the system's is left to it, and so is a held key.
  for (const modifier of ["Control", "Meta", "Alt", "Shift"])
    await userEvent.keyboard(`{${modifier}>}d{/${modifier}}`)
  window.dispatchEvent(
    new KeyboardEvent("keydown", { key: "d", repeat: true, bubbles: true })
  )
  await userEvent.keyboard("x")
  expect(shown()).toBe("dark")

  // A reader's own letter, wherever they write.
  for (const field of ["input", "textarea", "select", "[contenteditable]"]) {
    document.querySelector<HTMLElement>(field)!.focus()
    await userEvent.keyboard("d")
  }
  expect(shown()).toBe("dark")
  expect(document.querySelector("input")!.value).toBe("d")

  ;(document.activeElement as HTMLElement).blur()
  await userEvent.keyboard("d")
  await expect.poll(shown).toBe("system")
})

it("listens for another key when one is named, and for none when a second control has it", async () => {
  clean()
  const { render, unmount } = mount(
    <ThemeProvider>
      <Keyed hotkey="t" />
    </ThemeProvider>
  )
  await expect.poll(shown).toBe("system")
  await userEvent.keyboard("d")
  expect(shown()).toBe("system")
  await userEvent.keyboard("t")
  await expect.poll(shown).toBe("light")

  render(
    <ThemeProvider>
      <Keyed enabled={false} />
    </ThemeProvider>
  )
  await userEvent.keyboard("d")
  await userEvent.keyboard("t")
  expect(shown()).toBe("light")

  // Nothing listens once it is gone.
  unmount()
  await userEvent.keyboard("d")
})

it("says what is missing outside the provider", () => {
  const printed = vi.spyOn(console, "error").mockImplementation(() => {})
  expect(() => renderToString(<Toggle />)).toThrow(
    "@kirana-docs/react: wrap the site in <ThemeProvider>"
  )
  printed.mockRestore()
})

/** Runs a script's text as a page's `<head>` would. */
function run(script: string) {
  const element = document.createElement("script")
  element.textContent = script
  document.head.append(element)
  element.remove()
}

it("puts the saved mode on <html> before anything is drawn, in the classes the document renders", () => {
  const script = modeScript((mode) => `page ${mode}`, COOKIE)

  clean()
  run(script)
  expect(html.dataset.mode).toBeUndefined()
  expect(html.className).toBe("")

  document.cookie = `${COOKIE}=dark; path=/`
  run(script)
  expect(html.dataset.mode).toBe("dark")
  expect(html.className).toBe("page dark")

  // A value that is no mode, even one every object answers to, is left alone.
  clean()
  document.cookie = `${COOKIE}=toString; path=/`
  run(script)
  expect(html.dataset.mode).toBeUndefined()
  expect(html.className).toBe("")
  clean()
})

it("names the browser chrome's colour once for each scheme", () => {
  expect(
    renderToString(<ThemeColorMeta light="#ffffff" dark="#101010" />)
  ).toBe(
    '<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)"/>' +
      '<meta name="theme-color" content="#101010" media="(prefers-color-scheme: dark)"/>'
  )
})

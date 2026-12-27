/**
 * The colour mode in the site as it is built: TanStack Start's compiler has split
 * `readThemeMode` into the Worker's half and the browser's, which no test beside the package can
 * see. Read from the built site (`preview.ts`) by `fetch` and by Chromium.
 */
import { chromium } from "playwright"
import type { Browser, Page } from "playwright"
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  inject,
  it,
} from "vite-plus/test"

import { THEME_COOKIE } from "../../src/site.ts"

const origin = inject("origin")
let browser: Browser | undefined

beforeAll(async () => {
  browser = await chromium.launch({
    // Headless Chromium can stop drawing frames without these, and a press then never lands.
    args: ["--disable-gpu", "--disable-software-rasterizer"],
  })
})

afterAll(() => browser?.close())

const htmlTag = (html: string) => /<html[^>]*>/.exec(html)?.[0] ?? ""

/** A page nothing lives at: the one answer the Worker renders itself. */
async function missing(cookie?: string) {
  const response = await fetch(`${origin}/nothing-lives-here`, {
    headers: cookie ? { cookie } : {},
  })
  return { status: response.status, html: htmlTag(await response.text()) }
}

describe("on the server", () => {
  it("writes the page in the mode the request's cookie names", async () => {
    for (const mode of ["light", "dark", "system"]) {
      const { status, html } = await missing(`${THEME_COOKIE}=${mode}`)
      expect(status).toBe(404)
      expect(html).toContain(`data-mode="${mode}"`)
    }
    expect(
      (await missing(`other=1; ${THEME_COOKIE}=dark; last=2`)).html
    ).toContain('data-mode="dark"')
  })

  it("writes it in the system mode without a cookie that names one", async () => {
    for (const cookie of [undefined, "other=dark", `${THEME_COOKIE}=toString`])
      expect((await missing(cookie)).html).toContain('data-mode="system"')
  })

  it("gives each mode classes of its own", async () => {
    const classes = await Promise.all(
      ["light", "dark", "system"].map(
        async (mode) => (await missing(`${THEME_COOKIE}=${mode}`)).html
      )
    )
    expect(new Set(classes).size).toBe(3)
  })

  it("writes a page made at build time in the system mode, with the script that changes it", async () => {
    const response = await fetch(`${origin}/`, {
      headers: { cookie: `${THEME_COOKIE}=dark` },
    })
    const html = await response.text()
    expect(htmlTag(html)).toContain('data-mode="system"')
    expect(html).toContain("document.documentElement.dataset.mode = saved")
  })
})

describe("in the browser", () => {
  /** A page in a browser of its own, with what went wrong on it. */
  async function open(
    path: string,
    { saved, system = "light" }: { saved?: string; system?: "light" | "dark" }
  ) {
    const context = await browser!.newContext({ colorScheme: system })
    if (saved)
      await context.addCookies([
        { name: THEME_COOKIE, value: saved, url: origin },
      ])
    const page = await context.newPage()
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(String(error)))
    page.on("console", (message) => {
      // The address nothing lives at is asked for on purpose.
      if (message.type() === "error" && !message.text().includes("404"))
        errors.push(message.text())
    })
    await page.goto(`${origin}${path}`, { waitUntil: "networkidle" })
    return { page, errors, close: () => context.close() }
  }

  const shown = (page: Page) =>
    page.evaluate(() => ({
      mode: document.documentElement.dataset.mode,
      scheme: getComputedStyle(document.documentElement).colorScheme,
      ground: getComputedStyle(document.documentElement).backgroundColor,
    }))

  /**
   * Presses the theme control until the mode leaves `from`: a press before the page's scripts
   * have run does nothing, and one after them changes the mode before the press returns.
   */
  async function press(page: Page, from: string) {
    await expect
      .poll(
        async () => {
          if ((await shown(page)).mode === from)
            await page.getByRole("button", { name: /^Theme/ }).click()
          return (await shown(page)).mode
        },
        { timeout: 20_000, interval: 200 }
      )
      .not.toBe(from)
  }

  it("opens a page made at build time in the saved mode and keeps it", async () => {
    const { page, errors, close } = await open("/", {
      saved: "dark",
      system: "light",
    })
    const light = await open("/", { system: "light" })
    const day = await shown(light.page)
    await light.close()

    // The saved mode, though the system and the file both say otherwise.
    const first = await shown(page)
    expect(first).toMatchObject({ mode: "dark", scheme: "dark" })
    expect(first.ground).not.toBe(day.ground)
    expect(
      await page.getByRole("button", { name: "Theme Dark" }).isVisible()
    ).toBe(true)

    // Dark, then System, then Light: each written to the cookie, each on the page.
    await press(page, "dark")
    expect(await shown(page)).toMatchObject({
      mode: "system",
      scheme: "light dark",
      ground: day.ground,
    })
    expect(await page.evaluate(() => document.cookie)).toContain(
      `${THEME_COOKIE}=system`
    )
    await press(page, "system")
    expect(await shown(page)).toMatchObject({ mode: "light", scheme: "light" })

    await page.reload({ waitUntil: "networkidle" })
    expect(await shown(page)).toMatchObject({ mode: "light", scheme: "light" })
    expect(
      await page.getByRole("button", { name: "Theme Light" }).isVisible()
    ).toBe(true)
    expect(errors).toEqual([])
    await close()
  }, 60_000)

  it("pins a mode against the system's", async () => {
    const dark = await open("/", { system: "dark" })
    const night = await shown(dark.page)
    expect(night).toMatchObject({ mode: "system", scheme: "light dark" })

    const pinned = await open("/", { saved: "light", system: "dark" })
    const day = await shown(pinned.page)
    expect(day).toMatchObject({ mode: "light", scheme: "light" })
    expect(day.ground).not.toBe(night.ground)
    expect([...dark.errors, ...pinned.errors]).toEqual([])
    await dark.close()
    await pinned.close()
  }, 60_000)

  it("takes over a page the Worker wrote in the saved mode", async () => {
    const { page, errors, close } = await open("/nothing-lives-here", {
      saved: "dark",
      system: "light",
    })
    expect(await shown(page)).toMatchObject({ mode: "dark", scheme: "dark" })
    expect(
      await page
        .getByRole("heading", { name: "Nothing lives at this address." })
        .isVisible()
    ).toBe(true)
    expect(errors).toEqual([])
    await close()
  }, 60_000)
})

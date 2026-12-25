/**
 * The colour mode in the site as it is built: TanStack Start's compiler has split
 * `readThemeMode` into the Worker's half and the browser's, which no test beside the package can
 * see. The built site is served by `vp preview`, in the runtime the Worker runs in, and read by
 * `fetch` and by Chromium.
 */
import { spawn } from "node:child_process"
import type { ChildProcess } from "node:child_process"
import { existsSync } from "node:fs"
import { createServer } from "node:net"
import { fileURLToPath } from "node:url"

import { chromium } from "playwright"
import type { Browser, Page } from "playwright"
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test"

import { THEME_COOKIE } from "../../src/site.ts"

const site = fileURLToPath(new URL("../..", import.meta.url))

let origin = ""
let server: ChildProcess | undefined
let browser: Browser | undefined

/** A port nothing listens on: asked of the system, then given back. */
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer()
    probe.once("error", reject)
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address()
      probe.close(() =>
        typeof address === "object" && address
          ? resolve(address.port)
          : reject(new Error("no port"))
      )
    })
  })
}

beforeAll(async () => {
  if (!existsSync(`${site}.cloudflare/output`))
    throw new Error("the site is not built: `vp run build` first")
  const port = await freePort()
  origin = `http://127.0.0.1:${port}`
  // Without the test runner's mark: the site's configuration leaves its plugins out under it, and
  // the preview is the Cloudflare plugin's.
  const { VITEST: _, ...env } = process.env
  let log = ""
  // A group of its own, so the runtime it starts is stopped with it.
  server = spawn(
    "vp",
    ["preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
    { cwd: site, env, detached: true, stdio: ["ignore", "pipe", "pipe"] }
  )
  server.stdout?.on("data", (chunk) => (log += String(chunk)))
  server.stderr?.on("data", (chunk) => (log += String(chunk)))
  const stopped = new Promise<never>((_resolve, reject) => {
    server?.once("exit", (code) =>
      reject(new Error(`the preview stopped (${code}):\n${log}`))
    )
    server?.once("error", reject)
  })
  const answers = async () => {
    for (;;) {
      const response = await fetch(origin).catch(() => undefined)
      if (response?.ok) return
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
  }
  await Promise.race([answers(), stopped])
  browser = await chromium.launch({
    // Headless Chromium can stop drawing frames without these, and a press then never lands.
    args: ["--disable-gpu", "--disable-software-rasterizer"],
  })
}, 120_000)

afterAll(async () => {
  await browser?.close()
  if (server?.pid === undefined) return
  server.removeAllListeners("exit")
  try {
    process.kill(-server.pid)
  } catch {
    server.kill()
  }
})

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

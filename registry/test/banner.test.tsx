import { bannerScript } from "@kirana-docs/react/banner"
import { hydrateRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { Banner } from "@/components/docs/banner"
import { DocsLayout } from "@/components/docs/layout"
import { Docs, contrast, mount, touchSize } from "./page.tsx"

const html = document.documentElement
afterEach(() => {
  delete html.dataset.bannerDismissed
})

function Site({ id = "v1", long = false }: { id?: string; long?: boolean }) {
  return (
    <Docs>
      <DocsLayout
        current="/docs/a"
        logo={<a href="/">Example</a>}
        banner={
          <Banner id={id} href="/blog/v1" action="Read what is new">
            Version 1 is out
            {long
              ? ", with five new parts that a page of the docs can hold"
              : ""}
            .
          </Banner>
        }
      >
        <div style={{ height: 3000 }}>
          <button type="button">In the page</button>
        </div>
      </DocsLayout>
    </Docs>
  )
}

const strip = () => document.querySelector<HTMLElement>("section")
const dismiss = () => strip()!.querySelector("button")!
const link = () => strip()!.querySelector("a")!
const bar = () => document.querySelector("header")!
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()

it("stands above the bar and scrolls away, its text in the middle of the page", async () => {
  await browser.viewport(1280, 800)
  await mount(<Site />)
  expect(strip()!.getAttribute("aria-label")).toBe("Notice")
  expect(strip()!.textContent).toBe("Version 1 is out. Read what is new")
  expect(link().getAttribute("href")).toBe("/blog/v1")
  expect(box(strip()!).top).toBe(0)
  expect(box(strip()!).height).toBe(40)
  expect(box(bar()).top).toBe(40)
  const text = strip()!.querySelector("p")!
  expect(box(text).left + box(text).width / 2).toBe(640)
  // The button is in the strip's middle too.
  expect(box(dismiss()).top + box(dismiss()).height / 2).toBe(20)
  window.scrollTo(0, 500)
  await expect.poll(() => box(bar()).top).toBe(0)
  expect(box(strip()!).bottom).toBeLessThan(0)
})

it("is dismissed from the keyboard for good, and a new notice is shown", async () => {
  await browser.viewport(1280, 800)
  const { render } = await mount(<Site />)
  link().focus()
  await userEvent.tab()
  expect(document.activeElement).toBe(dismiss())
  expect(dismiss().getAttribute("aria-label")).toBe("Dismiss the notice")
  expect(style(dismiss()).outlineStyle).not.toBe("none")
  await userEvent.keyboard("{Enter}")
  expect(strip()).toBeNull()
  expect(box(bar()).top).toBe(0)
  // The reader goes on from where the strip was, to the site's logo.
  await userEvent.tab()
  expect(document.activeElement!.textContent).toBe("Example")
  // The sidebar has the strip's room back.
  const column = document.querySelector("aside")!
  await expect.poll(() => box(column).height).toBe(800 - 64)

  await mount(<Site />)
  expect(strip()).toBeNull()
  render(<Site id="v2" />)
  expect(strip()).not.toBeNull()
})

it("is not drawn for a moment where the reader dismissed it before", async () => {
  // Compiles the strip's styles, which a page has before it is drawn.
  const { render } = await mount(<Site />)
  render(null)
  localStorage.setItem("docs-ui:banner:v1", "1")
  // As a page arrives: the script in its head, then the markup every reader is sent.
  new Function(bannerScript("v1"))()
  const page = document.createElement("div")
  page.innerHTML = renderToString(<Site />)
  document.body.append(page)
  expect(style(strip()!).display).toBe("none")
  expect(box(bar()).top).toBe(0)
  const mismatches: unknown[] = []
  const root = hydrateRoot(page, <Site />, {
    onRecoverableError: (error) => mismatches.push(error),
  })
  await expect.poll(strip).toBeNull()
  expect(mismatches).toEqual([])
  root.unmount()
})

it("is its text alone where it leads nowhere, in a site's words", async () => {
  await mount(
    <Docs>
      <Banner id="v1" words={{ label: "Hinweis", dismiss: "Schließen" }}>
        Version 1 ist da.
      </Banner>
      <Banner id="v2" href="/blog/v2">
        Version 2.
      </Banner>
    </Docs>
  )
  expect(strip()!.getAttribute("aria-label")).toBe("Hinweis")
  expect(dismiss().getAttribute("aria-label")).toBe("Schließen")
  expect(strip()!.querySelector("a")).toBeNull()
  expect(document.querySelectorAll("section")[1]!.textContent).toBe(
    "Version 2. Read more"
  )
})

it.each(["ltr", "rtl"])(
  "fits a phone, readable by day and by night (%s)",
  async (dir) => {
    html.dir = dir
    await browser.viewport(390, 800)
    await mount(<Site long />)
    expect(html.scrollWidth).toBe(390)
    const text = strip()!.querySelector("p")!
    // Two lines or more, clear of the button at the line's end.
    expect(box(text).height).toBeGreaterThan(30)
    if (dir === "rtl")
      expect(box(dismiss()).right).toBeLessThanOrEqual(box(text).left)
    else expect(box(dismiss()).left).toBeGreaterThanOrEqual(box(text).right)
    expect(touchSize(dismiss())).toEqual({
      width: ["2.75rem"],
      height: ["2.75rem"],
    })
    for (const scheme of ["light", "dark"]) {
      html.style.colorScheme = scheme
      for (const part of [text, link(), dismiss()])
        await expect
          .poll(() => contrast(part, strip()!), { message: scheme })
          .toBeGreaterThanOrEqual(4.5)
    }
  }
)

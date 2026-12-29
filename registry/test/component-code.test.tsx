import { css } from "@kirana-style/core"
import { afterEach, beforeAll, expect, it, vi } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import {
  ComponentCode,
  componentCodeDirectives,
} from "@/components/docs/component-code"
import { contrast, mount } from "./page.tsx"
import {
  Site,
  Written,
  all,
  box,
  coloured,
  registry,
  style,
} from "./registry-items.tsx"

beforeAll(coloured)
afterEach(() => localStorage.clear())

const looks = {
  list: css({ backgroundColor: "rgb(240, 240, 255)" }),
  tab: css({ letterSpacing: "1px" }),
}

const written = (...lines: string[]) => (
  <Written lines={lines} directives={componentCodeDirectives} />
)
const tabs = () => all('[role="tab"]')
const panels = () => all('[role="tabpanel"]')
const picker = () =>
  document.querySelector<HTMLElement>('[data-slot="select-trigger"]')
const captions = () => all("figcaption").map((caption) => caption.textContent)
const status = () => document.querySelector('[role="status"]')

it("shows the files a project gets, a tab each, once the registry answered", async () => {
  const { asked, release } = registry({ held: true })
  await mount(
    written(
      "## Code",
      "",
      '<!-- ::component-code name="button" combinations="react/base,react/aria" -->'
    )
  )
  // Said while the registry is asked, and nothing else drawn.
  await expect
    .poll(() => status()?.textContent)
    .toBe("Loading the code for button")
  expect(tabs()).toHaveLength(0)
  expect(asked).toEqual(["button"])

  release()
  await expect
    .poll(() => tabs().map((tab) => tab.textContent))
    .toEqual(["button.tsx", "button.styles.ts"])
  expect(status()).toBeNull()
  expect(
    document.querySelector('[role="tablist"]')!.getAttribute("aria-label")
  ).toBe("Files")
  // The open file is a code block under the file's whole path, as the project has it.
  expect(panels()).toHaveLength(1)
  expect(captions()).toEqual(["components/ui/button.tsx"])
  const code = panels()[0]!.querySelector("pre")!
  // Its import is the project's own, and its characters are drawn, not read as markup.
  expect(code.textContent).toContain('from "@/components/ui/button.styles"')
  expect(code.textContent).toContain("return <button sx={button} />")
  // Coloured by the engine's highlighter, loaded in the browser.
  await expect
    .poll(() => code.querySelector(".th-keyword")?.textContent)
    .toBe("import")
  expect(style(code.querySelector(".th-keyword")!).color).not.toBe(
    style(code).color
  )

  await userEvent.click(tabs()[1]!)
  await expect.poll(captions).toEqual(["components/ui/button.styles.ts"])
  expect(panels()[0]!.textContent).toContain('from "@/lib/tokens"')
  expect(tabs()[1]!.getAttribute("aria-selected")).toBe("true")
  // The panel is named by its tab.
  expect(panels()[0]!.getAttribute("aria-labelledby")).toBe(tabs()[1]!.id)
})

it("follows the reader's framework and base, keeping the open file where it can", async () => {
  await browser.viewport(1280, 800)
  const { asked } = registry()
  await mount(
    written(
      '<!-- ::component-code name="button" combinations="react/base,react/aria,vue/reka" -->',
      "",
      '<!-- ::component-code name="tokens" -->'
    )
  )
  await expect.poll(() => tabs()).toHaveLength(2)
  // An item with one file has no row of tabs, and one for every combination no picker to show
  // twice: the site's three are offered by each embed that has several.
  await expect
    .poll(captions)
    .toEqual(["components/ui/button.tsx", "lib/tokens.ts"])
  expect(all('[data-slot="select-trigger"]')).toHaveLength(2)
  expect(picker()!.getAttribute("aria-label")).toBe("Framework and base")
  expect(picker()!.textContent).toBe("React · Base UI")

  await userEvent.click(tabs()[1]!)
  await expect.poll(() => captions()[0]).toBe("components/ui/button.styles.ts")
  await userEvent.click(picker()!)
  await userEvent.click(
    all('[role="option"]').find(
      (option) => option.textContent === "React Aria"
    )!
  )
  // The styles are the same file on that base: it stays open, and the markup is that base's.
  await expect.poll(() => picker()!.textContent).toBe("React · React Aria")
  expect(captions()[0]).toBe("components/ui/button.styles.ts")
  await userEvent.click(tabs()[0]!)
  await expect
    .poll(() => panels()[0]!.textContent)
    .toContain('from "react-aria-components"')

  // A base the item has only its styles for: one file, so no tabs, and the first is shown.
  await userEvent.click(picker()!)
  await userEvent.click(
    all('[role="option"]').find((option) => option.textContent === "Reka UI")!
  )
  await expect.poll(() => tabs()).toHaveLength(0)
  expect(captions()[0]).toBe("components/ui/button.styles.ts")
  // The choice is the site's: kept, and read again from nothing new.
  expect(localStorage.getItem("docs-ui:combination")).toBe("vue/reka")
  expect(asked).toEqual(["button", "tokens"])
})

it("is worked from the keyboard: one stop for the files, the arrows between them", async () => {
  registry()
  await mount(
    written('<!-- ::component-code name="button" combinations="react/base" -->')
  )
  await expect.poll(() => tabs()).toHaveLength(2)
  // One combination: nothing to pick.
  expect(picker()).toBeNull()
  await userEvent.tab()
  expect(document.activeElement).toBe(tabs()[0])
  await userEvent.keyboard("{ArrowRight}")
  await expect.poll(() => document.activeElement).toBe(tabs()[1])
  await userEvent.keyboard("{Enter}")
  await expect.poll(captions).toEqual(["components/ui/button.styles.ts"])
  // Then the open file's panel, and the block's copy button in it.
  await userEvent.tab()
  expect(document.activeElement).toBe(panels()[0])
  await userEvent.tab()
  expect(document.activeElement!.getAttribute("aria-label")).toBe("Copy code")
})

it("says what it cannot show", async () => {
  registry()
  const { render } = await mount(
    written(
      '<!-- ::component-code name="nothing" -->',
      "",
      "<!-- ::component-code -->",
      "",
      '<!-- ::component-code name="bare" -->'
    )
  )
  await expect
    .poll(() => all("article > p").map((line) => line.textContent))
    .toEqual([
      "The code for nothing could not be loaded.",
      "No code: the embed names no item.",
    ])
  // An item with no file for the combination shown still offers the others.
  expect(all("article > div > p").map((line) => line.textContent)).toEqual([
    "bare has no files for this framework and base.",
  ])
  expect(all('[data-slot="select-trigger"]')).toHaveLength(1)

  // A site that serves no registry documents.
  vi.restoreAllMocks()
  const { asked } = registry()
  render(
    <Site value={{ registryItem: undefined as never }}>
      <ComponentCode name="button" />
    </Site>
  )
  await expect
    .poll(() => all("article > p").map((line) => line.textContent))
    .toEqual(["No code for button: the site serves no registry items."])
  expect(asked).toEqual([])

  // The network refusing is said as an item the registry lacks is.
  vi.restoreAllMocks()
  registry({ down: true })
  render(written('<!-- ::component-code name="button" -->'))
  await expect
    .poll(() => all("article > p").map((line) => line.textContent))
    .toEqual(["The code for button could not be loaded."])
})

it("says its words in a site's own language, in a site's own folders", async () => {
  const { release } = registry({ held: true })
  await mount(
    <Site>
      <ComponentCode
        name="button"
        folders={{ ui: "komponen" }}
        words={{
          picker: "Kerangka dan dasar",
          files: "Berkas",
          loading: (name) => `Memuat kode ${name}`,
        }}
      />
      <ComponentCode words={{ missing: () => "Tidak ada kode." }} />
    </Site>
  )
  await expect.poll(() => status()?.textContent).toBe("Memuat kode button")
  expect(all("article > p").at(-1)!.textContent).toBe("Tidak ada kode.")
  release()
  await expect.poll(() => tabs()).toHaveLength(2)
  expect(picker()!.getAttribute("aria-label")).toBe("Kerangka dan dasar")
  expect(
    document.querySelector('[role="tablist"]')!.getAttribute("aria-label")
  ).toBe("Berkas")
  expect(captions()).toEqual(["komponen/button.tsx"])
})

it("takes a site's own look for its row of files", async () => {
  registry()
  await mount(
    <Site>
      <ComponentCode name="button" listSx={looks.list} tabSx={looks.tab} />
    </Site>
  )
  await expect.poll(() => tabs().length).toBe(2)
  expect(
    style(document.querySelector('[role="tablist"]')!).backgroundColor
  ).toBe("rgb(240, 240, 255)")
  for (const tab of tabs()) expect(style(tab).letterSpacing).toBe("1px")
})

it("keeps a phone's page from scrolling sideways, its files swiped through", async () => {
  await browser.viewport(390, 800)
  registry()
  await mount(written('<!-- ::component-code name="wide" -->'))
  await expect.poll(() => tabs()).toHaveLength(5)
  expect(document.documentElement.scrollWidth).toBe(390)
  const list = document.querySelector<HTMLElement>('[role="tablist"]')!
  expect(list.scrollWidth).toBeGreaterThan(list.clientWidth)
  // It starts at its first tab, whole, not in the middle of the row.
  expect(
    list.querySelector('[role="tab"]')!.getBoundingClientRect().left
  ).toBeGreaterThanOrEqual(list.getBoundingClientRect().left)
  expect(style(list).overflowX).toBe("auto")
  // No name is squeezed onto two lines to fit.
  for (const tab of tabs()) expect(box(tab).height).toBe(box(tabs()[0]!).height)
  // The last is reached by the keyboard, and scrolled into view.
  tabs()[0]!.focus()
  await userEvent.keyboard("{End}")
  await expect.poll(() => document.activeElement).toBe(tabs().at(-1))
  await expect
    .poll(() => box(tabs().at(-1)!).right)
    .toBeLessThanOrEqual(box(list).right + 1)
  // The long line scrolls in the block's own box.
  const scroller = panels()[0]!.querySelector("figcaption + div")!
  expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth)
})

it("is readable by day and by night", async () => {
  const { release } = registry({ held: true })
  await mount(
    written(
      '<!-- ::component-code name="button" combinations="react/base,react/aria" -->',
      "",
      '<!-- ::component-code name="nothing" -->'
    )
  )
  await expect.poll(() => status()).not.toBeNull()
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    await expect
      .poll(() => contrast(status()!), { message: scheme })
      .toBeGreaterThanOrEqual(4.5)
  }
  release()
  await expect.poll(() => tabs()).toHaveLength(2)
  await expect.poll(() => all("article > p")).toHaveLength(1)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [...tabs(), picker()!, all("article > p")[0]!])
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

import { search as rank } from "@kirana-docs/core/search"
import type { SearchRecord } from "@kirana-docs/core/types"
import type { DocsConfig } from "@kirana-docs/react/provider"
import { css } from "@kirana-style/core"
import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { Search } from "@/components/docs/search"
import { Docs, contrast, mount, styled, touchSize } from "./page.tsx"

const RECORDS: readonly SearchRecord[] = [
  {
    id: "/docs/tokens",
    href: "/docs/tokens",
    page: "Tokens",
    section: "styling",
    text: "Name a design decision once.",
  },
  {
    id: "/docs/tokens#themes",
    href: "/docs/tokens#themes",
    page: "Tokens",
    section: "styling",
    heading: "Themes",
    text: "A theme gives tokens other values.",
  },
  {
    id: "/docs/install",
    href: "/docs/install",
    page: "Installation",
    section: "start",
    text: "Install the package, then add tokens to a file.",
  },
]

const NAV = [
  { slug: "start", label: "Get started", items: [] },
  { slug: "styling", label: "Styling", items: [] },
]

const own = css({ maxWidth: "20rem" })
const looks = {
  dialog: css({
    borderRadius: "1rem",
    boxShadow: "0 0 0 6px rgb(0, 128, 255)",
  }),
  heading: css({ textTransform: "uppercase", letterSpacing: "0.06em" }),
}

/** A site whose index is there, with a spy where the router goes. */
function site(overrides?: Partial<DocsConfig>) {
  const navigate = vi.fn()
  const value: Partial<DocsConfig> = {
    navigate,
    nav: NAV,
    search: (query) => rank(RECORDS, query),
    ...overrides,
  }
  return { navigate, value }
}

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const input = () =>
  page.getByRole("combobox").query() as HTMLInputElement | null
const items = () => [
  ...document.querySelectorAll<HTMLElement>('[role="option"]'),
]
const highlighted = () =>
  items()
    .filter((item) => item.hasAttribute("data-highlighted"))
    .map((item) => item.textContent)
const status = () => dialog()?.querySelector('[role="status"]')?.textContent

/** Opens search from its field and waits for the dialog and its styles. */
async function opened() {
  await userEvent.click(page.getByRole("button", { name: /^Search/ }))
  await expect.poll(dialog).not.toBeNull()
  await styled()
}

it("opens from a field that says what it is for, with the query ready to type", async () => {
  const { value } = site()
  await mount(
    <Docs value={value}>
      <Search />
    </Docs>
  )
  const field = page.getByRole("button", { name: /^Search/ }).query()!
  expect(field.textContent).toBe("Search…⌘K")
  expect(field.getAttribute("aria-haspopup")).toBe("dialog")
  expect(field.getAttribute("aria-keyshortcuts")).toBe("Meta+K Control+K")
  expect(touchSize(field).height).toEqual(["2.75rem"])
  expect(field.querySelector("svg")!.childElementCount).toBeGreaterThan(0)
  expect(dialog()).toBeNull()

  await opened()
  // Named by its title, which is not shown, with the field focused and nothing asked yet.
  expect(
    page.getByRole("dialog", { name: "Search the documentation" }).query()
  ).toBe(dialog())
  await expect.poll(() => document.activeElement).toBe(input())
  expect(input()!.getAttribute("aria-label")).toBe("Search documentation")
  expect(input()!.placeholder).toBe("Search documentation…")
  expect(status()).toBe(
    "Search the documentationEvery page and section, by what it says."
  )
  expect(items()).toEqual([])
  // The keys, for the eye: a screen reader has the list's own roles.
  const foot = dialog()!.querySelector("[aria-hidden] kbd")!.closest("div")!
  expect(foot.textContent).toBe("↑↓to navigate↵to openEscto close")
})

it("lists the hits under their sections, the best one ready for Enter", async () => {
  const { navigate, value } = site()
  await mount(
    <Docs value={value}>
      <Search />
    </Docs>
  )
  await opened()
  await userEvent.type(input()!, "tokens")
  await expect.poll(() => items().length).toBe(3)

  const groups = [...dialog()!.querySelectorAll('[role="group"]')].map(
    (group) =>
      group.getAttribute("aria-label") ?? group.firstElementChild!.textContent
  )
  expect(groups).toEqual(["Styling", "Get started"])
  expect(items().map((item) => item.textContent)).toEqual([
    "TokensName a design decision once.",
    "Tokens › ThemesA theme gives tokens other values.…",
    "InstallationInstall the package, then add tokens to a file.…",
  ])
  // A page and a section are drawn apart.
  const [first, second, third] = items()
  expect(first!.querySelector("svg")!.innerHTML).not.toBe(
    second!.querySelector("svg")!.innerHTML
  )
  expect(first!.querySelector("svg")!.innerHTML).toBe(
    third!.querySelector("svg")!.innerHTML
  )

  // The first hit is the one Enter opens, and it shows.
  expect(highlighted()).toEqual(["TokensName a design decision once."])
  expect(getComputedStyle(first!).backgroundColor).not.toBe(
    getComputedStyle(second!).backgroundColor
  )

  await userEvent.keyboard("{ArrowDown}")
  await expect
    .poll(highlighted)
    .toEqual(["Tokens › ThemesA theme gives tokens other values.…"])
  await userEvent.keyboard("{ArrowDown}{ArrowUp}{Enter}")
  expect(navigate).toHaveBeenCalledExactlyOnceWith("/docs/tokens#themes")
  await expect.poll(dialog).toBeNull()

  // Opened again, it starts over.
  await opened()
  expect(input()!.value).toBe("")
  expect(items()).toEqual([])
})

it("opens a hit that is pressed, and says when nothing is found", async () => {
  const { navigate, value } = site()
  await mount(
    <Docs value={value}>
      <Search />
    </Docs>
  )
  await opened()
  await userEvent.type(input()!, "zzz")
  await expect
    .poll(status)
    .toBe("No results for “zzz”Try another word, or fewer of them.")

  await userEvent.clear(input()!)
  await userEvent.type(input()!, "install")
  await expect.poll(() => items().length).toBe(1)
  await userEvent.click(items()[0]!)
  expect(navigate).toHaveBeenCalledExactlyOnceWith("/docs/install")
  await expect.poll(dialog).toBeNull()
})

it("says the index is on its way, then lists what was asked, or says it did not come", async () => {
  let records: readonly SearchRecord[] = []
  const loads: { resolve: () => void; reject: (error: Error) => void }[] = []
  const loadSearch = vi.fn(
    () =>
      new Promise<void>((resolve, reject) => {
        loads.push({ resolve, reject })
      })
  )
  const { value } = site({
    search: (query) => rank(records, query),
    loadSearch,
  })
  await mount(
    <Docs value={value}>
      <Search />
    </Docs>
  )
  // Asked for ahead, when the pointer reaches the field; one that fails there is not an error.
  await userEvent.hover(page.getByRole("button", { name: /^Search/ }))
  await expect.poll(() => loads.length).toBeGreaterThan(0)
  loads[0]!.reject(new Error("offline"))

  await opened()
  await userEvent.type(input()!, "theme")
  await expect.poll(status).toBe("Loading the index…")
  records = RECORDS
  for (const load of loads) load.resolve()
  await expect.poll(() => items().length).toBe(1)

  // Closed and opened again with the network down.
  await userEvent.keyboard("{Escape}")
  await expect.poll(dialog).toBeNull()
  const before = loads.length
  await opened()
  // What was typed went with it.
  expect(input()!.value).toBe("")
  await expect.poll(() => loads.length).toBeGreaterThan(before)
  for (const load of loads.slice(before)) load.reject(new Error("offline"))
  await expect
    .poll(status)
    .toBe(
      "Search could not be loadedClose it and open it again to try once more."
    )
})

it("is opened and closed by ⌘K and Ctrl+K, and gives the focus back", async () => {
  const { value } = site()
  const { render } = await mount(
    <Docs value={value}>
      <Search />
    </Docs>
  )
  const field = page.getByRole("button", { name: /^Search/ }).query()!
  field.focus()
  await userEvent.keyboard("{Control>}k{/Control}")
  await expect.poll(dialog).not.toBeNull()
  await userEvent.keyboard("{Meta>}k{/Meta}")
  await expect.poll(dialog).toBeNull()

  await userEvent.keyboard("{Meta>}k{/Meta}")
  await expect.poll(dialog).not.toBeNull()
  await userEvent.keyboard("{Escape}")
  await expect.poll(dialog).toBeNull()
  await expect.poll(() => document.activeElement).toBe(field)

  // A second search on the page leaves the keys to the first.
  render(
    <Docs value={value}>
      <Search hotkey={false} />
    </Docs>
  )
  await userEvent.keyboard("{Control>}k{/Control}")
  await new Promise((resolve) => setTimeout(resolve, 100))
  expect(dialog()).toBeNull()
})

it("is an icon button in a bar, with a site's own words, place and marks", async () => {
  const { value } = site()
  await mount(
    <Docs value={value}>
      <Search
        variant="icon"
        name="Find a page"
        sx={own}
        words={{
          title: "Find a page",
          placeholder: "What are you looking for?",
          none: (query) => `Nothing about ${query}`,
        }}
        lead={(hit) => <b>{hit.record.page.slice(0, 1)}</b>}
      />
    </Docs>
  )
  const button = page.getByRole("button", { name: "Find a page" }).query()!
  expect(button.getAttribute("title")).toBe("Find a page")
  expect(button.textContent).toBe("")
  expect(getComputedStyle(button).maxWidth).toBe("320px")
  expect(touchSize(button)).toEqual({ width: ["2.75rem"], height: ["2.75rem"] })

  await userEvent.click(button)
  await expect.poll(dialog).not.toBeNull()
  await styled()
  expect(page.getByRole("dialog", { name: "Find a page" }).query()).toBe(
    dialog()
  )
  expect(input()!.placeholder).toBe("What are you looking for?")
  // A word not given stays the item's.
  expect(status()).toBe("Find a pageEvery page and section, by what it says.")

  await userEvent.type(input()!, "theme")
  await expect.poll(() => items().length).toBe(1)
  expect(items()[0]!.querySelector("b")!.textContent).toBe("T")
  expect(items()[0]!.querySelector("svg")).toBeNull()

  await userEvent.clear(input()!)
  await userEvent.type(input()!, "zzz")
  await expect.poll(status).toContain("Nothing about zzz")
})

it("takes a site's own look for the dialog and for a group's name", async () => {
  await page.viewport(1280, 800)
  const { value } = site()
  await mount(
    <Docs value={value}>
      <Search dialogSx={looks.dialog} headingSx={looks.heading} />
    </Docs>
  )
  await opened()
  expect(getComputedStyle(dialog()!).borderRadius).toBe("16px")
  expect(getComputedStyle(dialog()!).boxShadow).toContain("rgb(0, 128, 255)")
  // The rest of the dialog is still the item's: where it stands and how wide it may be.
  expect(getComputedStyle(dialog()!).maxWidth).toBe("704px")

  await userEvent.type(input()!, "token")
  await expect.poll(() => items().length).toBeGreaterThan(0)
  // The group's name is the section's, as the navigation has it.
  const named = [...dialog()!.querySelectorAll<HTMLElement>("*")].find(
    (element) =>
      element.childElementCount === 0 && element.textContent === "Styling"
  )!
  expect(getComputedStyle(named).textTransform).toBe("uppercase")
  expect(getComputedStyle(named).letterSpacing).not.toBe("normal")
})

it("fits a narrow screen, and is readable by day and by night", async () => {
  await page.viewport(390, 760)
  const { value } = site()
  await mount(
    <Docs value={value}>
      <Search />
    </Docs>
  )
  await opened()
  await userEvent.type(input()!, "tokens")
  await expect.poll(() => items().length).toBe(3)

  const box = dialog()!.getBoundingClientRect()
  expect(box.left).toBeGreaterThanOrEqual(16)
  expect(box.right).toBeLessThanOrEqual(390 - 16)
  expect(document.documentElement.scrollWidth).toBe(390)
  // The least needed key is left out where there is no room for it.
  const hints = [...dialog()!.querySelectorAll("[aria-hidden] > span")].filter(
    (hint) => hint.querySelector("kbd")
  )
  expect(hints.map((hint) => getComputedStyle(hint).display)).toEqual([
    "flex",
    "flex",
    "none",
  ])

  const second = items()[1]!
  const texts = [...second.querySelectorAll("span > span")].filter(
    (span) => span.childElementCount === 0 || span.querySelector("span")
  )
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [
      ...texts,
      dialog()!.querySelector('[role="group"] > :first-child')!,
    ])
      await expect
        .poll(() => contrast(element, dialog()!), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

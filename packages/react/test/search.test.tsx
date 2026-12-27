import { useState } from "react"
import type { SearchRecord } from "@kirana-docs/core/types"
import { search as rank } from "@kirana-docs/core/search"
import { Command } from "@kirana-ui/react/command"
import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { DocsProvider } from "../src/provider.tsx"
import type { DocsConfig } from "../src/provider.tsx"
import { useSearch, useSearchHotkey } from "../src/search.ts"
import { RECORDS, config, mount } from "./mount.tsx"

const docs = (node: React.ReactNode, value: DocsConfig = config()) => {
  mount(<DocsProvider value={value}>{node}</DocsProvider>)
  return value
}

/** The state alone, drawn as plain lists: what a frame is given. */
function Plain({
  open = true,
  onRender,
}: {
  open?: boolean
  onRender?: () => void
}) {
  const search = useSearch(open)
  onRender?.()
  return (
    <>
      <input
        aria-label="Query"
        value={search.query}
        onChange={(event) => search.setQuery(event.target.value)}
      />
      <output>{search.current}</output>
      <p data-load data-open={open}>
        {search.loading ? "loading" : search.failed ? "failed" : "ready"}
      </p>
      {search.groups.map((group) => (
        <ul key={group.label} aria-label={group.label}>
          {group.hits.map((hit) => (
            <li key={hit.record.id}>
              <button
                type="button"
                onFocus={() => search.setCurrent(hit.record.id)}
                onClick={() => search.choose(hit)}
              >
                {hit.record.id}
              </button>
            </li>
          ))}
        </ul>
      ))}
      <button type="button" onClick={() => search.setCurrent(null)}>
        Nothing
      </button>
    </>
  )
}

const query = () => page.getByRole("textbox", { name: "Query" })
const loadState = () => document.querySelector("[data-load]")?.textContent
/** Moves to a hit as a reader's arrow keys would, without choosing it. */
const focus = (hit: string) =>
  (page.getByRole("button", { name: hit }).element() as HTMLElement).focus()
const current = () => document.querySelector("output")?.textContent
const lists = () =>
  [...document.querySelectorAll("ul")].map((list) => [
    list.getAttribute("aria-label"),
    ...[...list.querySelectorAll("button")].map((hit) => hit.textContent),
  ])

it("groups the hits by section, in rank order, under the navigation's labels", async () => {
  docs(<Plain />)
  await userEvent.fill(query(), "tokens")
  await expect.poll(lists).toEqual([
    // The page before its own section; a section the navigation does not name keeps its slug.
    ["Styling", "/docs/tokens", "/docs/tokens#themes"],
    ["Get started", "/docs/install"],
    ["reference", "/docs/cli"],
  ])
  await userEvent.fill(query(), "zzz")
  await expect.poll(lists).toEqual([])
  expect(current()).toBe("")
})

it("opens the best hit unless the reader moved to another, and the best again once that one is gone", async () => {
  docs(<Plain />)
  await userEvent.fill(query(), "tokens")
  await expect.poll(current).toBe("/docs/tokens")

  await userEvent.click(page.getByRole("button", { name: "/docs/install" }))
  // Choosing it goes there and clears the query, so the list is empty again.
  await expect.poll(lists).toEqual([])
  expect(current()).toBe("")

  await userEvent.fill(query(), "tokens")
  focus("/docs/cli")
  await expect.poll(current).toBe("/docs/cli")
  // A query that no longer finds it falls back to the best of what it finds.
  await userEvent.fill(query(), "theme")
  await expect.poll(current).toBe("/docs/tokens#themes")

  await userEvent.fill(query(), "tokens")
  focus("/docs/cli")
  await userEvent.click(page.getByRole("button", { name: "Nothing" }))
  await expect.poll(current).toBe("/docs/tokens")
})

it("goes to the hit that is chosen", async () => {
  const { navigate } = docs(<Plain />)
  await userEvent.fill(query(), "theme")
  await userEvent.click(
    page.getByRole("button", { name: "/docs/tokens#themes" })
  )
  expect(navigate).toHaveBeenCalledWith("/docs/tokens#themes")
  await expect.element(query()).toHaveValue("")
})

it("loads the records when it first opens, and shows them once they are there", async () => {
  let records: readonly SearchRecord[] = []
  let arrive = () => {}
  const loadSearch = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        arrive = () => {
          records = RECORDS
          resolve()
        }
      })
  )
  const value = config({
    search: (text) => rank(records, text),
    loadSearch,
  })
  const { render } = mount(
    <DocsProvider value={value}>
      <Plain open={false} />
    </DocsProvider>
  )
  await expect.element(query()).toBeInTheDocument()
  expect(loadSearch).not.toHaveBeenCalled()

  render(
    <DocsProvider value={value}>
      <Plain />
    </DocsProvider>
  )
  await expect.poll(() => loadSearch.mock.calls.length).toBe(1)
  await userEvent.fill(query(), "theme")
  expect(lists()).toEqual([])
  // No hits yet, and it says why.
  expect(loadState()).toBe("loading")

  arrive()
  await expect.poll(lists).toEqual([["Styling", "/docs/tokens#themes"]])
  expect(loadState()).toBe("ready")
})

it("asks for the records again each time it opens, so a failed load is not for good", async () => {
  const loads: { resolve: () => void; reject: (error: Error) => void }[] = []
  const loadSearch = () =>
    new Promise<void>((resolve, reject) => {
      loads.push({ resolve, reject })
    })
  const value = config({ loadSearch })
  const shown = (open: boolean) => (
    <DocsProvider value={value}>
      <Plain open={open} />
    </DocsProvider>
  )
  const { render } = mount(shown(true))
  await expect.poll(loadState).toBe("loading")
  loads[0]!.reject(new Error("offline"))
  await expect.poll(loadState).toBe("failed")

  // Closed, nothing is on its way; opened again, the records are asked for once more.
  render(shown(false))
  await expect
    .poll(() => document.querySelector('[data-open="false"]'))
    .not.toBeNull()
  expect(loadState()).toBe("failed")
  expect(loads).toHaveLength(1)
  render(shown(true))
  await expect.poll(loadState).toBe("loading")
  expect(loads).toHaveLength(2)
  loads[1]!.resolve()
  await expect.poll(loadState).toBe("ready")
})

it("renders again when the records fail to load, and asks for nothing once it is gone", async () => {
  let renders = 0
  const counted = (
    <Plain
      onRender={() => {
        renders++
      }}
    />
  )
  // Each load as the hook asked for it, settled from here.
  const loads: { resolve: () => void; reject: (error: Error) => void }[] = []
  const loadSearch = () =>
    new Promise<void>((resolve, reject) => {
      loads.push({ resolve, reject })
    })
  const { unmount, render } = mount(
    <DocsProvider value={config({ loadSearch })}>{counted}</DocsProvider>
  )
  await expect.poll(() => loads.length).toBe(1)
  const before = renders
  expect(loadState()).toBe("loading")
  loads[0]!.reject(new Error("offline"))
  await expect.poll(() => renders).toBeGreaterThan(before)
  expect(loadState()).toBe("failed")

  // Another way to load: asked for again, and gone before its records arrive.
  const again = () => loadSearch()
  render(
    <DocsProvider value={config({ loadSearch: again })}>{counted}</DocsProvider>
  )
  await expect.poll(() => loads.length).toBe(2)
  unmount()
  const after = renders
  loads[1]!.resolve()
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(renders).toBe(after)
})

/** A search as a frame builds it: the hook's state in a command menu, opened by the hotkey. */
function Dialog({ hotkey }: { hotkey?: boolean }) {
  const [open, setOpen] = useState(false)
  useSearchHotkey(() => setOpen((shown) => !shown), hotkey)
  const search = useSearch(open)
  if (!open) return <p>Closed</p>
  return (
    <Command.Root
      filter={null}
      inputValue={search.query}
      onInputValueChange={search.setQuery}
      highlightedValue={search.current}
      onHighlightedValueChange={search.setCurrent}
    >
      <Command.Input aria-label="Search" autoFocus />
      <Command.List aria-label="Results">
        {search.groups.map((group) => (
          <Command.Group key={group.label}>
            <Command.GroupHeading>{group.label}</Command.GroupHeading>
            {group.hits.map((hit) => (
              <Command.Item
                key={hit.record.id}
                value={hit.record.id}
                onSelect={() => {
                  search.choose(hit)
                  setOpen(false)
                }}
              >
                {hit.record.id}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Root>
  )
}

const input = () => page.getByRole("combobox", { name: "Search" })
const highlighted = () =>
  document.querySelector('[role="option"][aria-selected="true"]')?.textContent

it("is opened by the hotkey and worked with the keyboard alone", async () => {
  const { navigate } = docs(<Dialog />)
  await expect.element(page.getByText("Closed")).toBeInTheDocument()

  await userEvent.keyboard("{Control>}k{/Control}")
  await expect.element(input()).toHaveFocus()
  await userEvent.keyboard("tokens")
  await expect.poll(highlighted).toBe("/docs/tokens")

  // Down twice, into the next section, and Enter opens that hit.
  await userEvent.keyboard("{ArrowDown}{ArrowDown}")
  await expect.poll(highlighted).toBe("/docs/install")
  await userEvent.keyboard("{Enter}")
  expect(navigate).toHaveBeenCalledWith("/docs/install")
  await expect.element(page.getByText("Closed")).toBeInTheDocument()

  // Opened again with ⌘K: Enter alone opens the best hit.
  await userEvent.keyboard("{Meta>}K{/Meta}")
  await expect.element(input()).toHaveFocus()
  await userEvent.keyboard("theme{Enter}")
  expect(navigate).toHaveBeenLastCalledWith("/docs/tokens#themes")

  // The hotkey closes it too.
  await userEvent.keyboard("{Control>}k{/Control}")
  await userEvent.keyboard("{Control>}k{/Control}")
  await expect.element(page.getByText("Closed")).toBeInTheDocument()
})

it("keeps the hotkey from the browser, answers no other key, and can be turned off", async () => {
  // Each K as it was pressed; what became of it is read once every listener has run.
  const pressed: KeyboardEvent[] = []
  const seen = (event: KeyboardEvent) => {
    if (event.key.toLowerCase() === "k") pressed.push(event)
  }
  docs(<Dialog />)
  await expect.element(page.getByText("Closed")).toBeInTheDocument()
  window.addEventListener("keydown", seen)
  try {
    await userEvent.keyboard("k")
    await userEvent.keyboard("{Control>}j{/Control}")
    await expect.element(page.getByText("Closed")).toBeInTheDocument()
    await userEvent.keyboard("{Control>}k{/Control}")
    await expect.element(input()).toBeInTheDocument()
    expect(pressed.map((event) => event.defaultPrevented)).toEqual([
      false,
      true,
    ])
  } finally {
    window.removeEventListener("keydown", seen)
  }
})

it("answers no key when its search is not the page's", async () => {
  docs(<Dialog hotkey={false} />)
  await expect.element(page.getByText("Closed")).toBeInTheDocument()
  await userEvent.keyboard("{Control>}k{/Control}")
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(document.querySelector('[role="combobox"]')).toBeNull()
})

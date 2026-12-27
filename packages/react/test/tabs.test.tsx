import { afterEach, expect, it } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { revealTab, useTabs } from "../src/tabs.ts"
import { mount } from "./mount.tsx"

const MANAGERS = [{ slug: "npm" }, { slug: "pnpm" }, { slug: "bun" }]
const FRAMEWORKS = [{ slug: "react" }, { slug: "vue" }]

function Group({
  name,
  tabs,
  param,
}: {
  name: string
  tabs: readonly { slug: string }[]
  param?: string
}) {
  const { value, choose } = useTabs(tabs, param)
  return (
    <section aria-label={name}>
      <output>{value ?? "none"}</output>
      {tabs.map((tab) => (
        <button key={tab.slug} type="button" onClick={() => choose(tab.slug)}>
          {tab.slug}
        </button>
      ))}
    </section>
  )
}

const open = (name: string) =>
  document.querySelector(`[aria-label="${name}"] output`)!.textContent

/** The address with these parameters set, or taken out when undefined; the test page's own stay. */
function address(params: Record<string, string | undefined>): URL {
  const url = new URL(location.href)
  for (const [name, value] of Object.entries(params))
    if (value === undefined) url.searchParams.delete(name)
    else url.searchParams.set(name, value)
  return url
}
const at = (params: Record<string, string | undefined>) =>
  window.history.replaceState(window.history.state, "", address(params))
const named = (param = "tab") => new URLSearchParams(location.search).get(param)

const start = location.href
afterEach(() => window.history.replaceState(null, "", start))

it("opens the first tab, or the one the address names", async () => {
  const first = mount(<Group name="Managers" tabs={MANAGERS} />)
  await expect.poll(() => open("Managers")).toBe("npm")
  first.unmount()

  at({ tab: "bun" })
  const { render } = mount(<Group name="Managers" tabs={MANAGERS} />)
  await expect.poll(() => open("Managers")).toBe("bun")

  // A name that is no tab of the group opens nothing else, and a group with no tab has none.
  at({ tab: "yarn" })
  render(<Group name="Managers" tabs={MANAGERS} />)
  await expect.poll(() => open("Managers")).toBe("bun")
  mount(<Group name="Empty" tabs={[]} />)
  await expect.poll(() => open("Empty")).toBe("none")
})

it("writes the tab a reader opens into the address, in place", async () => {
  at({ q: "tokens" })
  mount(<Group name="Managers" tabs={MANAGERS} />)
  const steps = window.history.length
  const state = window.history.state as unknown

  await userEvent.click(page.getByRole("button", { name: "pnpm", exact: true }))
  await expect.poll(() => open("Managers")).toBe("pnpm")
  // What else the address said is kept, and so is the router's own state.
  expect(named()).toBe("pnpm")
  expect(named("q")).toBe("tokens")
  expect(window.history.length).toBe(steps)
  expect(window.history.state).toBe(state)

  await userEvent.click(page.getByRole("button", { name: "bun" }))
  await expect.poll(() => open("Managers")).toBe("bun")
  expect(named()).toBe("bun")
})

it("leaves a group where it was when another group's tab is opened", async () => {
  at({ tab: "pnpm" })
  mount(
    <>
      <Group name="Managers" tabs={MANAGERS} />
      <Group name="Frameworks" tabs={FRAMEWORKS} />
    </>
  )
  await expect.poll(() => open("Managers")).toBe("pnpm")
  expect(open("Frameworks")).toBe("react")

  // The address can name one tab: the other group keeps the one it had from it.
  await userEvent.click(page.getByRole("button", { name: "vue" }))
  await expect.poll(() => open("Frameworks")).toBe("vue")
  expect(named()).toBe("vue")
  expect(open("Managers")).toBe("pnpm")

  await userEvent.click(page.getByRole("button", { name: "bun" }))
  await expect.poll(() => open("Managers")).toBe("bun")
  expect(open("Frameworks")).toBe("vue")
})

it("follows the address when the reader goes back or forward", async () => {
  mount(<Group name="Managers" tabs={MANAGERS} />)
  await expect.poll(() => open("Managers")).toBe("npm")
  window.history.pushState(null, "", address({ tab: "pnpm" }))
  window.history.pushState(null, "", address({ tab: "bun" }))
  window.history.back()
  await expect.poll(() => open("Managers")).toBe("pnpm")
  window.history.forward()
  await expect.poll(() => open("Managers")).toBe("bun")
  // Back to an address that names none: the tab it last had stays open.
  window.history.go(-2)
  await expect.poll(() => named()).toBe(null)
  expect(open("Managers")).toBe("bun")
})

it("reads and writes a parameter of another name", async () => {
  at({ tab: "pnpm", manager: "bun" })
  mount(<Group name="Managers" tabs={MANAGERS} param="manager" />)
  await expect.poll(() => open("Managers")).toBe("bun")
  await userEvent.click(page.getByRole("button", { name: "npm", exact: true }))
  await expect.poll(() => open("Managers")).toBe("npm")
  expect(named("manager")).toBe("npm")
  expect(named()).toBe("pnpm")
})

it("drops a kept tab the group no longer has", async () => {
  const { render } = mount(<Group name="Managers" tabs={MANAGERS} />)
  await userEvent.click(page.getByRole("button", { name: "bun" }))
  await expect.poll(() => open("Managers")).toBe("bun")
  at({ tab: undefined })
  render(<Group name="Managers" tabs={MANAGERS.slice(0, 2)} />)
  await expect.poll(() => open("Managers")).toBe("npm")
})

it("brings a focused tab into view in a row that scrolls, and moves nothing else", async () => {
  const { container } = mount(
    <div style={{ display: "flex", width: 200, overflowX: "auto" }}>
      {["one", "two", "three", "four"].map((name) => (
        <button
          key={name}
          type="button"
          style={{ flexShrink: 0, width: 90 }}
          onFocus={revealTab}
        >
          {name}
        </button>
      ))}
    </div>
  )
  await expect.poll(() => container.querySelectorAll("button")).toHaveLength(4)
  const row = container.firstElementChild!
  const buttons = [...row.querySelectorAll("button")]
  // A tab in view is left where it is.
  buttons[1]!.focus({ preventScroll: true })
  expect(row.scrollLeft).toBe(0)
  // One past the row's end is brought to its edge, no further.
  buttons[3]!.focus({ preventScroll: true })
  await expect.poll(() => row.scrollLeft).toBe(160)
  buttons[0]!.focus({ preventScroll: true })
  await expect.poll(() => row.scrollLeft).toBe(0)
})

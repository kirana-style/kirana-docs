import { hydrateRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import {
  collapsedPreference,
  createPreference,
  usePreference,
  widePreference,
} from "../src/preferences.ts"
import type { Preference } from "../src/preferences.ts"
import { mount } from "./mount.tsx"

function Toggle({
  preference,
  name,
}: {
  preference: Preference
  name: string
}) {
  const [on, set] = usePreference(preference)
  return (
    <button type="button" aria-pressed={on} onClick={() => set(!on)}>
      {name}
    </button>
  )
}

const button = (name: string) => page.getByRole("button", { name })

it("is off until chosen, kept in storage, and shared by everything that reads it", async () => {
  mount(
    <>
      <Toggle preference={widePreference} name="Wide" />
      <Toggle preference={widePreference} name="Also wide" />
      <Toggle preference={collapsedPreference} name="Collapsed" />
    </>
  )
  await expect.element(button("Wide")).toHaveAttribute("aria-pressed", "false")

  await userEvent.click(button("Wide"))
  await expect.element(button("Wide")).toHaveAttribute("aria-pressed", "true")
  await expect
    .element(button("Also wide"))
    .toHaveAttribute("aria-pressed", "true")
  // Another preference is another key.
  await expect
    .element(button("Collapsed"))
    .toHaveAttribute("aria-pressed", "false")
  expect(localStorage.getItem("docs-ui:wide")).toBe("1")

  await userEvent.click(button("Also wide"))
  await expect.element(button("Wide")).toHaveAttribute("aria-pressed", "false")
  expect(localStorage.getItem("docs-ui:wide")).toBe("0")
})

it("is read from storage by a page opened later, and follows another tab's change", async () => {
  localStorage.setItem("docs-ui:sidebar-collapsed", "1")
  const { unmount } = mount(
    <Toggle preference={collapsedPreference} name="Collapsed" />
  )
  await expect
    .element(button("Collapsed"))
    .toHaveAttribute("aria-pressed", "true")

  // What another tab's write looks like here: the value changed, and a storage event.
  localStorage.setItem("docs-ui:sidebar-collapsed", "0")
  window.dispatchEvent(new StorageEvent("storage"))
  await expect
    .element(button("Collapsed"))
    .toHaveAttribute("aria-pressed", "false")

  // Nothing listens once it is gone.
  unmount()
  collapsedPreference.write(true)
})

it("is off in the server's markup, and switches once the page has hydrated", async () => {
  localStorage.setItem("docs-ui:wide", "1")
  const markup = renderToString(
    <Toggle preference={widePreference} name="Wide" />
  )
  expect(markup).toContain('aria-pressed="false"')

  const container = document.createElement("div")
  container.innerHTML = markup
  document.body.append(container)
  // A markup that differed from the first client render would be reported here.
  const mismatches: unknown[] = []
  const root = hydrateRoot(
    container,
    <Toggle preference={widePreference} name="Wide" />,
    { onRecoverableError: (error) => mismatches.push(error) }
  )
  await expect.element(button("Wide")).toHaveAttribute("aria-pressed", "true")
  expect(mismatches).toEqual([])
  root.unmount()
})

it("stays off, and takes a choice quietly, where storage is refused", async () => {
  const refused = () => {
    throw new DOMException("refused", "SecurityError")
  }
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(refused)
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(refused)
  const preference = createPreference("test:refused")
  mount(<Toggle preference={preference} name="Refused" />)
  await expect
    .element(button("Refused"))
    .toHaveAttribute("aria-pressed", "false")
  await userEvent.click(button("Refused"))
  await expect
    .element(button("Refused"))
    .toHaveAttribute("aria-pressed", "false")
})

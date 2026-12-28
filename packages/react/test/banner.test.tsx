import { hydrateRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, expect, it, vi } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bannerScript, useBanner } from "../src/banner.ts"
import { mount } from "./mount.tsx"

function Notice({ id }: { id: string }) {
  const { dismissed, dismiss } = useBanner(id)
  return dismissed ? null : <button onClick={dismiss}>Dismiss {id}</button>
}

const shown = () =>
  [...document.querySelectorAll("button")].map((each) => each.textContent)
const html = document.documentElement
const run = (script: string) => new Function(script)()

afterEach(() => {
  delete html.dataset.bannerDismissed
})

it("is dismissed for good, in every tab, and a new notice is shown", async () => {
  const { render, unmount } = mount(<Notice id="one" />)
  await expect.poll(shown).toEqual(["Dismiss one"])
  await userEvent.click(document.querySelector("button")!)
  expect(shown()).toEqual([])
  render(<Notice id="two" />)
  await expect.poll(shown).toEqual(["Dismiss two"])
  // Another tab dismisses it: what is kept there reaches this one.
  localStorage.setItem("docs-ui:banner:two", "1")
  window.dispatchEvent(new StorageEvent("storage"))
  await expect.poll(shown).toEqual([])

  // The next visit.
  unmount()
  mount(
    <>
      <Notice id="one" />
      <Notice id="three" />
    </>
  )
  await expect.poll(shown).toEqual(["Dismiss three"])
})

it("is dismissed for the page where storage is refused", async () => {
  const refused = () => {
    throw new DOMException("refused", "SecurityError")
  }
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(refused)
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(refused)
  mount(<Notice id="one" />)
  await expect.poll(shown).toEqual(["Dismiss one"])
  await userEvent.click(document.querySelector("button")!)
  expect(shown()).toEqual([])
  run(bannerScript("one"))
  expect(html.dataset.bannerDismissed).toBeUndefined()
})

it("is in the server's markup, and gone once the page has hydrated without a mismatch", async () => {
  localStorage.setItem("docs-ui:banner:one", "1")
  const container = document.createElement("div")
  container.innerHTML = renderToString(<Notice id="one" />)
  document.body.append(container)
  expect(shown()).toEqual(["Dismiss one"])
  const mismatches: unknown[] = []
  const root = hydrateRoot(container, <Notice id="one" />, {
    onRecoverableError: (error) => mismatches.push(error),
  })
  await expect.poll(shown).toEqual([])
  expect(mismatches).toEqual([])
  root.unmount()
})

it("marks the page before it is drawn for the notice dismissed, and for no other", () => {
  localStorage.setItem("docs-ui:banner:one", "1")
  run(bannerScript("two"))
  expect(html.dataset.bannerDismissed).toBeUndefined()
  run(bannerScript("one"))
  expect(html.dataset.bannerDismissed).toBe("")
  // An id cannot end the script it is written in, and is read as it was written.
  const id = '</script><b>"'
  expect(bannerScript(id)).not.toContain("<")
  delete html.dataset.bannerDismissed
  localStorage.setItem(`docs-ui:banner:${id}`, "1")
  run(bannerScript(id))
  expect(html.dataset.bannerDismissed).toBe("")
})

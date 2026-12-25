/** What every browser test shares: a page to mount on, cleared between tests. */
import type { ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, vi } from "vite-plus/test"

export { RECORDS, config } from "./fixtures.tsx"

const mounted: (() => void)[] = []

afterEach(() => {
  for (const unmount of mounted.splice(0)) unmount()
  document.body.replaceChildren()
  window.scrollTo(0, 0)
  localStorage.clear()
  vi.restoreAllMocks()
})

/** Renders into a new element of the page; unmounted when the test ends. */
export function mount(node: ReactNode) {
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  root.render(node)
  let live = true
  const unmount = () => {
    if (live) root.unmount()
    live = false
  }
  mounted.push(unmount)
  return {
    container,
    render: (next: ReactNode) => root.render(next),
    unmount,
  }
}

import { Component } from "react"
import type { ReactNode } from "react"
import { expect, it, vi } from "vite-plus/test"
import { page } from "vite-plus/test/browser"

import { DocsProvider, useDocs } from "../src/provider.tsx"
import { config, mount } from "./mount.tsx"

function Home() {
  const { Link, site } = useDocs()
  return <Link href="/docs">{site.name}</Link>
}

/** Shows what a child threw, as an app's error boundary would. */
class Caught extends Component<{ children: ReactNode }, { message?: string }> {
  override state: { message?: string } = {}
  static getDerivedStateFromError(error: Error) {
    return { message: error.message }
  }
  override render() {
    return this.state.message === undefined ? (
      this.props.children
    ) : (
      <p role="alert">{this.state.message}</p>
    )
  }
}

it("hands the app's configuration to what is under it", async () => {
  mount(
    <DocsProvider value={config()}>
      <Home />
    </DocsProvider>
  )
  await expect
    .element(page.getByRole("link", { name: "Example" }))
    .toHaveAttribute("href", "/docs")
})

it("says what is missing outside the provider", async () => {
  // React also prints what a boundary caught; the message is checked on the page.
  const printed = vi.spyOn(console, "error").mockImplementation(() => {})
  mount(
    <Caught>
      <Home />
    </Caught>
  )
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("@kirana-docs/react: wrap the docs in <DocsProvider>")
  expect(printed).toHaveBeenCalled()
})

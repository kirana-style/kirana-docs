import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { markdownPath, usePageMarkdown } from "../src/page-markdown.ts"
import { DocsProvider } from "../src/provider.tsx"
import type { DocsConfig } from "../src/provider.tsx"
import { config, mount } from "./mount.tsx"

function Copy({ href, copiedFor }: { href: string; copiedFor?: number }) {
  const markdown = usePageMarkdown(href, copiedFor)
  return (
    <>
      <a href={markdown.url}>{markdown.path}</a>
      <button
        type="button"
        onClick={() => {
          void markdown.copy().then((done) => {
            document.title = done ? "done" : "not done"
          })
        }}
      >
        {markdown.copied ? "Copied" : markdown.failed ? "Failed" : "Copy page"}
      </button>
    </>
  )
}

const docs = (node: React.ReactNode, overrides?: Partial<DocsConfig>) =>
  mount(<DocsProvider value={config(overrides)}>{node}</DocsProvider>)

/** The site answering a twin, and the clipboard taking what is written. */
function answering(body: string, status = 200) {
  // A new answer each time: a body is read once.
  const fetched = vi
    .spyOn(window, "fetch")
    .mockImplementation(() =>
      Promise.resolve(new Response(body, { status, statusText: "Not Found" }))
    )
  const written = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockResolvedValue(undefined)
  return { fetched, written }
}

it("names a page's twin, the docs' own page by its index", () => {
  expect(markdownPath("/docs/cli")).toBe("/docs/cli.md")
  expect(markdownPath("/docs")).toBe("/docs/index.md")
  expect(markdownPath("/guide", "/guide")).toBe("/guide/index.md")
  expect(markdownPath("/guide/start", "/guide")).toBe("/guide/start.md")
})

it("copies the twin as the site serves it, and says so for a moment", async () => {
  const { fetched, written } = answering("# The command\n")
  docs(<Copy href="/docs/cli" copiedFor={300} />)
  await expect
    .element(page.getByRole("link"))
    .toHaveAttribute("href", "https://docs.example/docs/cli.md")

  await userEvent.click(page.getByRole("button", { name: "Copy page" }))
  await expect.element(page.getByRole("button")).toHaveTextContent("Copied")
  expect(fetched).toHaveBeenCalledWith("/docs/cli.md")
  expect(written).toHaveBeenCalledWith("# The command\n")

  // A second copy while it still says so starts the moment again, and it ends once.
  await userEvent.click(page.getByRole("button"))
  await expect.poll(() => written.mock.calls.length).toBe(2)
  await expect.element(page.getByRole("button")).toHaveTextContent("Copy page")
})

it("reads the twin under the address the docs answer at", async () => {
  const { fetched } = answering("# Guide\n")
  docs(<Copy href="/guide" />, { basePath: "/guide" })
  await userEvent.click(page.getByRole("button", { name: "Copy page" }))
  await expect.element(page.getByRole("button")).toHaveTextContent("Copied")
  expect(fetched).toHaveBeenCalledWith("/guide/index.md")
})

it("never copies an answer that is not the twin, and says for a moment that it did not", async () => {
  const { written } = answering("<h1>Not found</h1>", 404)
  docs(<Copy href="/docs/gone" copiedFor={300} />)
  await userEvent.click(page.getByRole("button", { name: "Copy page" }))
  await expect.element(page.getByRole("button")).toHaveTextContent("Failed")
  expect(document.title).toBe("not done")
  expect(written).not.toHaveBeenCalled()
  await expect.element(page.getByRole("button")).toHaveTextContent("Copy page")
})

it("says the same when the network or the clipboard refuses, with nothing to catch", async () => {
  const { fetched, written } = answering("# The command\n")
  docs(<Copy href="/docs/cli" copiedFor={300} />)

  written.mockRejectedValueOnce(new DOMException("denied", "NotAllowedError"))
  await userEvent.click(page.getByRole("button", { name: "Copy page" }))
  await expect.element(page.getByRole("button")).toHaveTextContent("Failed")
  await expect.element(page.getByRole("button")).toHaveTextContent("Copy page")

  fetched.mockRejectedValueOnce(new TypeError("offline"))
  await userEvent.click(page.getByRole("button", { name: "Copy page" }))
  await expect.element(page.getByRole("button")).toHaveTextContent("Failed")
  expect(written).toHaveBeenCalledTimes(1)

  // And the next one that works says so.
  await userEvent.click(page.getByRole("button"))
  await expect.element(page.getByRole("button")).toHaveTextContent("Copied")
  expect(document.title).toBe("done")
})

import { css } from "@kirana-style/core"
import { expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { PageActions } from "@/components/docs/page-actions"
import { Docs, contrast, mount, touchSize } from "./page.tsx"

const own = css({ marginInlineStart: "12px" })

/**
 * The site answering a page's twin, and the clipboard taking what is written. Every other
 * address is still fetched for real: the page's stylesheet fetches itself again when the dev
 * server compiles another module, and an answer made up for it would replace every style.
 */
function answering(body: string, status = 200) {
  const real = window.fetch.bind(window)
  const fetched = vi
    .spyOn(window, "fetch")
    .mockImplementation((input, init) =>
      typeof input === "string" && input.endsWith(".md")
        ? Promise.resolve(
            new Response(body, { status, statusText: "Not Found" })
          )
        : real(input, init)
    )
  const written = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockResolvedValue(undefined)
  return { fetched, written }
}

const copyButton = () =>
  page.getByRole("button", { name: /^Copy/ }).query() as HTMLElement | null
const more = () =>
  page.getByRole("button", { name: /^More/ }).query() as HTMLElement | null
const said = () => document.querySelector("[aria-live]")!.textContent
const drawing = () => copyButton()!.querySelector("svg")!.innerHTML
const rows = () =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].map((row) =>
    [...row.querySelectorAll(":scope > span")].map((part) => part.textContent)
  )

it("copies the page's Markdown with one press, and says so without changing its words", async () => {
  const { fetched, written } = answering("# The command\n")
  await mount(
    <Docs>
      <PageActions href="/docs/cli" />
    </Docs>
  )
  await expect.poll(copyButton).not.toBeNull()
  const width = copyButton()!.getBoundingClientRect().width
  const copy = drawing()
  expect(copy).not.toBe("")
  expect(said()).toBe("")

  await userEvent.click(copyButton()!)
  await expect.poll(said).toBe("Copied")
  expect(fetched).toHaveBeenCalledWith("/docs/cli.md")
  expect(written).toHaveBeenCalledWith("# The command\n")
  // Another drawing for the eye, the same words and the same width.
  expect(drawing()).not.toBe(copy)
  expect(copyButton()!.getBoundingClientRect().width).toBe(width)
  expect(copyButton()!.textContent).toBe("Copy pageCopied")

  // And back, after a moment.
  await expect.poll(said, { timeout: 4000 }).toBe("")
  expect(drawing()).toBe(copy)
})

it("says that a page could not be copied, and copies nothing", async () => {
  const { written } = answering("<h1>Not found</h1>", 404)
  await mount(
    <Docs>
      <PageActions href="/docs/gone" />
    </Docs>
  )
  await expect.poll(copyButton).not.toBeNull()
  const copy = drawing()
  await userEvent.click(copyButton()!)
  await expect.poll(said).toBe("The page could not be copied")
  expect(written).not.toHaveBeenCalled()
  expect(drawing()).not.toBe(copy)
})

it("opens the other ways to use the page: copied, read raw, or taken to an assistant", async () => {
  const { written } = answering("# The command\n")
  await mount(
    <Docs>
      <PageActions href="/docs/cli" />
    </Docs>
  )
  await expect.poll(more).not.toBeNull()
  expect(more()!.getAttribute("title")).toBe("More ways to use this page")
  expect(document.querySelector('[role="menu"]')).toBeNull()

  await userEvent.click(more()!)
  await expect.poll(() => rows().length).toBe(4)
  expect(rows()).toEqual([
    ["", "Copy pageAs Markdown, for a language model"],
    ["", "View as MarkdownThe page as plain text"],
    ["C", "Open in ChatGPTAsk questions about this page"],
    ["C", "Open in ClaudeAsk questions about this page"],
  ])
  // What the page is, then where to take it.
  const menu = document.querySelector('[role="menu"]')!
  expect(menu.querySelectorAll('[role="separator"]')).toHaveLength(1)
  const [, view, chatgpt, claude] = [
    ...menu.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]'),
  ]
  for (const link of [view!, chatgpt!, claude!]) {
    expect(link.tagName).toBe("A")
    expect(link.target).toBe("_blank")
    expect(link.rel).toBe("noreferrer")
  }
  expect(view!.getAttribute("href")).toBe("/docs/cli.md")
  // The twin's whole address and the site's name, in the prompt.
  const prompt = encodeURIComponent(
    "Read https://example.com/docs/cli.md, a page of the Example documentation, so I can ask you questions about it."
  )
  expect(chatgpt!.href).toBe(`https://chatgpt.com/?q=${prompt}`)
  expect(claude!.href).toBe(`https://claude.ai/new?q=${prompt}`)
  // A drawing for what the page does, a letter for where it goes.
  expect(view!.querySelector("svg")!.childElementCount).toBeGreaterThan(0)
  expect(chatgpt!.querySelector("svg")).toBeNull()

  await userEvent.click(page.getByRole("menuitem", { name: /^Copy page/ }))
  await expect.poll(said).toBe("Copied")
  expect(written).toHaveBeenCalledWith("# The command\n")
})

it("is worked from the keyboard, and gives the focus back when the menu closes", async () => {
  answering("# The command\n")
  await mount(
    <Docs>
      <PageActions href="/docs/cli" />
    </Docs>
  )
  await expect.poll(more).not.toBeNull()
  await userEvent.tab()
  expect(document.activeElement).toBe(copyButton())
  // The ring is drawn inside the outline that would cut it.
  expect(getComputedStyle(copyButton()!).outlineOffset).toBe("-2px")
  await userEvent.keyboard("{Enter}")
  await expect.poll(said).toBe("Copied")

  await userEvent.tab()
  expect(document.activeElement).toBe(more())
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => rows().length).toBe(4)
  await userEvent.keyboard("{Escape}")
  await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull()
  await expect.poll(() => document.activeElement).toBe(more())
})

it("takes a site's assistants with their logos, or none", async () => {
  const { render } = await mount(
    <Docs>
      <PageActions
        href="/docs/cli"
        assistants={[
          {
            name: "Scout",
            href: "https://scout.example/ask?text=",
            icon: (
              <img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
            ),
          },
        ]}
      />
    </Docs>
  )
  await expect.poll(more).not.toBeNull()
  await userEvent.click(more()!)
  await expect.poll(() => rows().length).toBe(3)
  const scout = [
    ...document.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]'),
  ].at(-1)!
  expect(scout.textContent).toBe("Open in ScoutAsk questions about this page")
  expect(scout.href.startsWith("https://scout.example/ask?text=Read%20")).toBe(
    true
  )
  expect(scout.querySelector("img")).not.toBeNull()
  await userEvent.keyboard("{Escape}")
  await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull()

  render(
    <Docs>
      <PageActions href="/docs/cli" assistants={[]} />
    </Docs>
  )
  await userEvent.click(more()!)
  await expect.poll(() => rows().length).toBe(2)
  expect(document.querySelector('[role="separator"]')).toBeNull()
})

it("takes a site's own words and place, is a finger tall on a touch screen, and readable in both schemes", async () => {
  answering("# The command\n")
  await mount(
    <Docs>
      <PageActions
        href="/docs"
        sx={own}
        words={{
          copy: "Copy as Markdown",
          copied: "On the clipboard",
          more: "More",
          open: (assistant) => `Ask ${assistant}`,
          prompt: (address) => `Summarise ${address}`,
        }}
      />
    </Docs>
  )
  await expect.poll(copyButton).not.toBeNull()
  const group = copyButton()!.parentElement!
  expect(getComputedStyle(group).marginInlineStart).toBe("12px")
  expect(copyButton()!.textContent).toBe("Copy as Markdown")
  expect(touchSize(group).height).toEqual(["2.75rem"])
  expect(touchSize(more()!).width).toEqual(["2.75rem"])

  await userEvent.click(copyButton()!)
  await expect.poll(said).toBe("On the clipboard")

  await userEvent.click(more()!)
  await expect.poll(() => rows().length).toBe(4)
  // The words not given stay the item's, and the docs' own page is its index.
  expect(rows().map(([, text]) => text)).toEqual([
    "Copy as MarkdownAs Markdown, for a language model",
    "View as MarkdownThe page as plain text",
    "Ask ChatGPTAsk questions about this page",
    "Ask ClaudeAsk questions about this page",
  ])
  const links = [
    ...document.querySelectorAll<HTMLAnchorElement>('a[role="menuitem"]'),
  ]
  expect(links[0]!.getAttribute("href")).toBe("/docs/index.md")
  expect(links[1]!.href).toBe(
    `https://chatgpt.com/?q=${encodeURIComponent("Summarise https://example.com/docs/index.md")}`
  )

  const hint = document.querySelector('[role="menuitem"] span span + span')!
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [copyButton()!, hint])
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

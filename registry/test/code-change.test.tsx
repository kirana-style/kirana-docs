import { highlightCss } from "@kirana-docs/core/highlight-css"
import { extensions } from "@kirana-docs/core/markdown"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { beforeAll, expect, it, vi } from "vite-plus/test"
import { cdp, page as browser, userEvent } from "vite-plus/test/browser"

import { codeComponents } from "@/components/docs/code-block"
import { proseComponents } from "@/components/docs/prose"
import { Docs, mount } from "./page.tsx"

// The engine's stylesheet, which a site's content step writes to a file it loads.
beforeAll(() => {
  const sheet = document.createElement("style")
  sheet.textContent = highlightCss()
  document.head.append(sheet)
})

const CODE = [
  "export default defineConfig({",
  "  preset: old(),",
  "  preset: scales(),",
  "  strict: true,",
  "})",
]

/** A page's Markdown, one block under each info string, as a docs page draws it. */
function Written({ blocks }: { blocks: [info: string, lines: string[]][] }) {
  const markdown = blocks
    .map(([info, lines]) => ["```" + info, ...lines, "```"].join("\n"))
    .join("\n\n")
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(markdown, { extensions })}
          components={{ ...proseComponents, ...codeComponents }}
        />
      </article>
    </Docs>
  )
}

const all = (selector: string, within: ParentNode = document) => [
  ...within.querySelectorAll<HTMLElement>(selector),
]
const style = (element: Element, part?: string) =>
  getComputedStyle(element, part)
const box = (element: Element) => element.getBoundingClientRect()

it("draws a change's lines on their grounds, each with its sign beside the code", async () => {
  await mount(
    <Written
      blocks={[
        ['ts file="kirana.config.ts" add={3} remove={2} {4}', CODE],
        ["ts add={2} remove={1}", ["old()", "scales()", "rest()"]],
        ["ts {4}", CODE],
      ]}
    />
  )
  const [numbered, short, plain] = all("pre")
  const lines = all(".th-line", numbered)
  expect(lines).toHaveLength(CODE.length)
  const [first, removed, added, highlighted] = lines
  const grounds = [first, removed, added, highlighted].map(
    (line) => style(line!).backgroundColor
  )
  expect(new Set(grounds).size).toBe(4)
  expect(style(removed!, "::after").content).toMatch(/^"-"/)
  expect(style(added!, "::after").content).toMatch(/^"\+"/)
  expect(style(highlighted!, "::after").content).toBe("none")
  // The highlighted line is drawn as in any other block.
  expect(style(highlighted!).backgroundColor).toBe(
    style(all(".th-line", plain)[3]!).backgroundColor
  )
  expect(style(highlighted!).boxShadow).not.toBe("none")

  // Past three lines each has its number, after the sign's column, and the code stays in line.
  expect(numbered!.hasAttribute("data-line-numbers")).toBe(true)
  expect(style(added!, "::before").content).toContain("counter(th-line)")
  const starts = (pre: Element) =>
    all(".th-line", pre).map((line) => {
      const range = document.createRange()
      const text = document.createTreeWalker(line, NodeFilter.SHOW_TEXT)
      const node = text.nextNode()!
      const at = node.textContent!.search(/\S/)
      if (at < 0) return undefined
      range.setStart(node, at)
      range.setEnd(node, at + 1)
      return Math.round(range.getBoundingClientRect().left)
    })
  const [outer, , , , end] = starts(numbered!)
  expect(end).toBe(outer)
  expect(short!.hasAttribute("data-line-numbers")).toBe(false)
  expect(new Set(starts(short!)).size).toBe(1)
  // A ground runs the frame's whole width.
  expect(Math.round(box(added!).width)).toBe(
    Math.round(box(numbered!).width) - 32
  )
  // A block with no change keeps its place.
  expect(style(all(".th-line", plain)[0]!).paddingInlineStart).toBe("0px")
})

it("gives an empty line a ground as tall as its neighbours, and a long one its whole length", async () => {
  await browser.viewport(390, 800)
  const long = `const long = "${"x".repeat(90)}"`
  await mount(
    <Written blocks={[["ts add={1-3}", ["const a = 1", "", long]]]} />
  )
  const [pre] = all("pre")
  const lines = all(".th-line", pre)
  const heights = lines.map((line) => box(line).height)
  expect(heights[0]).toBeGreaterThan(15)
  expect(heights[1]).toBeCloseTo(heights[0]!, 1)
  expect(box(lines[1]!).top).toBeCloseTo(box(lines[0]!).bottom, 0)
  // The code scrolls in its frame, not the page, and the ground goes with it to the end.
  const panel = pre!.parentElement!
  expect(panel.scrollWidth).toBeGreaterThan(panel.clientWidth)
  expect(document.documentElement.scrollWidth).toBe(window.innerWidth)
  const range = document.createRange()
  range.selectNodeContents(lines[2]!)
  expect(box(lines[2]!).right).toBeGreaterThanOrEqual(
    Math.floor(range.getBoundingClientRect().right)
  )
  await browser.viewport(1280, 800)
})

it("stands the sign at the line's start from right to left too", async () => {
  await mount(<Written blocks={[["ts add={1}", ["one()"]]]} />)
  const [line] = all(".th-line")
  expect(style(line!).borderLeftWidth).toBe("2px")
  document.documentElement.dir = "rtl"
  expect(style(line!).borderLeftWidth).toBe("0px")
  expect(style(line!).borderRightWidth).toBe("2px")
  expect(style(line!, "::after").right).not.toBe("auto")
  expect(Number.parseFloat(style(line!, "::after").right)).toBeLessThan(20)
})

it("copies the code as it is after the change, and nothing of the signs", async () => {
  const written = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockResolvedValue(undefined)
  await mount(
    <Written
      blocks={[
        ["ts add={3} remove={2}", CODE],
        ["ts add={3}", CODE],
        ["ts remove={1-2}", ["one()", "two()"]],
      ]}
    />
  )
  const [both, adds, removes] = all("figure")
  await userEvent.click(both!.querySelector("button")!)
  await expect
    .poll(() => written.mock.calls.at(-1)?.[0])
    .toBe(CODE.filter((_, index) => index !== 1).join("\n"))
  await userEvent.click(adds!.querySelector("button")!)
  await expect.poll(() => written.mock.calls.at(-1)?.[0]).toBe(CODE.join("\n"))
  // A block that only removes has nothing to take, so no button.
  expect(removes!.querySelector("button")).toBeNull()
  // The page holds the code alone: the signs and the words are the stylesheet's.
  const pre = both!.querySelector("pre")!
  expect(pre.textContent).toBe(CODE.join("\n"))
  const selection = window.getSelection()!
  selection.selectAllChildren(pre)
  expect(selection.toString().trim()).toBe(CODE.join("\n"))
  selection.removeAllRanges()
})

type Spoken = {
  ignored: boolean
  role?: { value: string }
  name?: { value: string }
}
type Frame = { frame: { id: string }; childFrames?: Frame[] }

/** What a screen reader is given to read on the test's page, in order. */
async function read(): Promise<string> {
  const session = cdp() as unknown as {
    send: <Result>(method: string, params?: object) => Promise<Result>
  }
  const { frameTree } = await session.send<{ frameTree: Frame }>(
    "Page.getFrameTree"
  )
  const { nodes } = await session.send<{ nodes: Spoken[] }>(
    "Accessibility.getFullAXTree",
    { frameId: frameTree.childFrames![0]!.frame.id }
  )
  return nodes
    .filter((node) => !node.ignored && node.role?.value === "StaticText")
    .map((node) => node.name!.value)
    .join("|")
}

it("tells a screen reader which lines are added and removed, before each one", async () => {
  await mount(
    <Written
      blocks={[
        ["ts add={3} remove={2}", CODE],
        ["ts add={2} remove={1}", ["old()", "scales()"]],
      ]}
    />
  )
  const said = await read()
  expect(said).toContain("removed line: |  |preset|: |old")
  expect(said).toContain("added line: |  |preset|: |scales")
  // Where the lines have no numbers too.
  expect(said).toContain("removed line: |old|()|added line: |scales|()")
  // Once for each line, and the sign itself is not read.
  expect(said.match(/line: /g)).toHaveLength(4)
  expect(said.split("|")).not.toContain("+")
})

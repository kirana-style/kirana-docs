import { highlightCss } from "@kirana-docs/core/highlight-css"
import { extensions } from "@kirana-docs/core/markdown"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { beforeAll, expect, it, vi } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import {
  CodeBlock,
  CodeSource,
  codeComponents,
} from "@/components/docs/code-block"
import { proseComponents } from "@/components/docs/prose"
import { Docs, contrast, mount, touchSize } from "./page.tsx"

// The engine's stylesheet, which a site's content step writes to a file it loads.
beforeAll(() => {
  const sheet = document.createElement("style")
  sheet.textContent = highlightCss()
  document.head.append(sheet)
})

const FENCE = "```"

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({ lines }: { lines: string[] }) {
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(lines.join("\n"), { extensions })}
          components={{ ...proseComponents, ...codeComponents }}
        />
      </article>
    </Docs>
  )
}

const one = <E extends Element = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!
const all = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
]
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()
const said = () => one("[aria-live]").textContent

/** The clipboard taking what is written. */
const clipboard = () =>
  vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined)

const THEME = [
  'import { defineTokens } from "@kirana-style/core"',
  "",
  "// One name for each decision.",
  'export const theme = defineTokens("theme", {',
  '  primary: "blue",',
  "})",
]

const html = (lines: string[]) =>
  lines.map((line) => `<span class="th-line">${line}</span>`).join("\n")

it("draws a file under its name, numbered and coloured, and copies its source", async () => {
  const written = clipboard()
  await mount(
    <Written
      lines={[`${FENCE}ts file="src/lib/theme.ts" {5}`, ...THEME, FENCE]}
    />
  )
  const figure = one("figure")
  expect(one("figcaption").textContent).toBe("src/lib/theme.ts")
  expect(
    figure.querySelector("figcaption svg")!.childElementCount
  ).toBeGreaterThan(0)
  // A frame on the page's ground, with none of a browser's own margins round a figure.
  expect(style(figure).marginLeft).toBe("0px")
  expect(style(figure).borderTopWidth).toBe("1px")
  expect(style(figure).borderTopStyle).toBe("solid")
  expect(style(figure).backgroundColor).toBe(
    style(document.documentElement).backgroundColor
  )

  const pre = one("pre")
  expect(pre.textContent).toBe(THEME.join("\n"))
  expect(style(pre).fontFamily).toContain("monospace")
  // The fence highlights a line, so the engine marked every line out: past three lines each
  // has its number, drawn by the engine's stylesheet, and the highlighted one its ground.
  expect(pre.hasAttribute("data-line-numbers")).toBe(true)
  const lines = [...pre.querySelectorAll(".th-line")]
  expect(lines).toHaveLength(THEME.length)
  expect(getComputedStyle(lines[0]!, "::before").content).toBe(
    "counter(th-line)"
  )
  expect(style(lines[4]!).backgroundColor).not.toBe(
    style(lines[3]!).backgroundColor
  )
  // The ground runs the frame's whole width, not the line's own.
  expect(Math.round(box(lines[4]!).width)).toBe(Math.round(box(pre).width) - 32)
  // And its words are coloured by what they are.
  const colours = new Set(
    [...pre.querySelectorAll(".th-token")].map((token) => style(token).color)
  )
  expect(colours.size).toBeGreaterThan(2)

  const copy = one("figcaption button")
  expect(copy.getAttribute("aria-label")).toBe("Copy code")
  const before = copy.innerHTML
  expect(said()).toBe("")
  await userEvent.click(copy)
  await expect.poll(said).toBe("Copied")
  expect(written).toHaveBeenCalledWith(THEME.join("\n"))
  // A tick for a moment, then the button as it was; its name never changes under a reader.
  expect(copy.innerHTML).not.toBe(before)
  expect(copy.getAttribute("aria-label")).toBe("Copy code")
  await expect.poll(said, { timeout: 3000 }).toBe("")
  expect(copy.innerHTML).toBe(before)
})

it("names a snippet by its language or its title, with no numbers on a few lines", async () => {
  await mount(
    <Written
      lines={[
        `${FENCE}ts`,
        "const a = 1",
        FENCE,
        "",
        `${FENCE}css title="The reset"`,
        "a { color: red }",
        FENCE,
      ]}
    />
  )
  expect(all("figcaption").map((caption) => caption.textContent)).toEqual([
    "TS",
    "The reset",
  ])
  for (const pre of all("pre"))
    expect(pre.hasAttribute("data-line-numbers")).toBe(false)
  // Code and a file are told apart by their drawing.
  await mount(
    <Docs>
      <CodeBlock html="a" source="a" lang="ts" file="a.ts" />
      <CodeBlock html="a" source="a" lang="ts" />
      <CodeBlock html="ls" source="ls" lang="bash" />
    </Docs>
  )
  const drawings = all("figcaption").map(
    (caption) => caption.querySelector("svg")!.innerHTML
  )
  expect(new Set(drawings).size).toBe(3)
})

it("says a clipboard that refuses, with a cross", async () => {
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
    new DOMException("Not allowed", "NotAllowedError")
  )
  await mount(<Written lines={[`${FENCE}ts`, "const a = 1", FENCE]} />)
  const copy = one("figcaption button")
  const quiet = style(copy).color
  await userEvent.click(copy)
  await expect.poll(said).toBe("Not copied")
  await expect.poll(() => style(copy).color).not.toBe(quiet)
  await expect.poll(said, { timeout: 3000 }).toBe("")
})

it("draws commands as a terminal's window, whose copy takes the commands alone", async () => {
  const written = clipboard()
  await mount(
    <Written
      lines={[
        `${FENCE}bash`,
        "bun add @kirana-style/core",
        "bunx kirana-style init",
        FENCE,
        "",
        `${FENCE}console`,
        "$ bunx kirana-style check",
        "checked 12 files, 0 problems",
        "$ vp build",
        FENCE,
        "",
        `${FENCE}console title="What it prints"`,
        "checked 12 files, 0 problems",
        FENCE,
      ]}
    />
  )
  const windows = all('figure[data-variant="terminal"]')
  expect(windows).toHaveLength(3)
  expect(all("figcaption").map((caption) => caption.textContent)).toEqual([
    "Terminal",
    "Terminal",
    "What it prints",
  ])
  // Three dots say "a window", to the eye alone.
  const lights = windows[0]!.querySelector("figcaption > span")!
  expect(lights.getAttribute("aria-hidden")).toBe("true")
  expect(lights.childElementCount).toBe(3)
  expect(box(lights.firstElementChild!).width).toBe(10)
  // A terminal has no line numbers.
  for (const pre of all("pre"))
    expect(pre.hasAttribute("data-line-numbers")).toBe(false)

  // Every line of a shell block is a command; a session's are its `$` lines, without what they
  // printed; and a session that only printed has nothing to take, so no button.
  const buttons = windows.map((window) => window.querySelector("button"))
  expect(buttons.map(Boolean)).toEqual([true, true, false])
  await userEvent.click(buttons[0]!)
  await expect
    .poll(() => written.mock.calls.at(-1)?.[0])
    .toBe("bun add @kirana-style/core\nbunx kirana-style init")
  await userEvent.click(buttons[1]!)
  await expect
    .poll(() => written.mock.calls.at(-1)?.[0])
    .toBe("bunx kirana-style check\nvp build")
})

const LONG = Array.from(
  { length: 30 },
  (_, index) => `const line${index} = ${index}`
)

it("folds a long file until the reader opens it, by the pointer or the keyboard", async () => {
  await mount(
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <CodeBlock
          html={html(LONG)}
          source={LONG.join("\n")}
          lang="ts"
          file="src/long.ts"
          collapsible
        />
        <CodeBlock
          html={html(THEME)}
          source={THEME.join("\n")}
          lang="ts"
          file="src/short.ts"
          collapsible
        />
      </article>
    </Docs>
  )
  const [long, short] = all("figure")
  // A file that fits has nothing to open.
  expect(short!.querySelectorAll("button")).toHaveLength(1)

  const panel = long!.querySelector<HTMLElement>("figcaption + div")!
  const toggle = long!.querySelector<HTMLElement>("figcaption button")!
  expect(toggle.textContent).toBe("Expand")
  expect(toggle.getAttribute("aria-expanded")).toBe("false")
  expect(box(panel).height).toBe(256)
  expect(box(panel.querySelector("pre")!).height).toBeGreaterThan(600)

  // The fade over its foot opens it under the pointer, and is no second stop for the keyboard.
  const fade = panel.querySelector<HTMLElement>("button")!
  expect(fade.tabIndex).toBe(-1)
  expect(fade.getAttribute("aria-hidden")).toBe("true")
  expect(box(fade).bottom).toBe(box(panel).bottom)
  await userEvent.click(fade)
  await expect.poll(() => toggle.getAttribute("aria-expanded")).toBe("true")
  expect(toggle.textContent).toBe("Collapse")
  expect(panel.querySelector("button")).toBeNull()
  expect(box(panel).height).toBeGreaterThan(600)

  // The header's toggle does both, from the keyboard too.
  toggle.focus()
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => box(panel).height).toBe(256)
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => box(panel).height).toBeGreaterThan(600)
  // Then the copy button, with nothing between them.
  await userEvent.tab()
  expect(document.activeElement!.getAttribute("aria-label")).toBe("Copy code")
})

it("stands a rule's two sides side by side, the right way first", async () => {
  await browser.viewport(1280, 800)
  const written = clipboard()
  const { render } = await mount(
    <Written
      lines={[
        `${FENCE}tsx do`,
        "<Button sx={a} />",
        FENCE,
        "",
        `${FENCE}tsx dont`,
        '<Button className="a" />',
        FENCE,
        "",
        `${FENCE}tsx dont`,
        "<div />",
        FENCE,
      ]}
    />
  )
  const sides = all("figure")
  expect(sides.map((side) => side.getAttribute("data-variant"))).toEqual([
    "do",
    "dont",
    "dont",
  ])
  expect(all("figcaption").map((caption) => caption.textContent)).toEqual([
    "Do",
    "Don't",
    "Don't",
  ])
  // A tick and a cross, the wrong way in the colour of what goes wrong.
  const [tick, cross] = sides.map(
    (side) => side.querySelector("svg")!.innerHTML
  )
  expect(tick).not.toBe(cross)
  expect(style(all("figcaption")[1]!).color).not.toBe(
    style(all("figcaption")[0]!).color
  )
  // The pair shares a row; the side on its own has the page's width.
  expect(box(sides[0]!).top).toBe(box(sides[1]!).top)
  expect(box(sides[1]!).left).toBeGreaterThan(box(sides[0]!).right)
  expect(box(sides[0]!).bottom).toBe(box(sides[1]!).bottom)
  expect(box(sides[2]!).width).toBe(696)
  expect(box(sides[2]!).top).toBeGreaterThan(box(sides[1]!).bottom)
  await userEvent.click(sides[1]!.querySelector("button")!)
  await expect
    .poll(() => written.mock.calls.at(-1)?.[0])
    .toBe('<Button className="a" />')

  // On a phone one is above the other.
  await browser.viewport(390, 800)
  await expect
    .poll(() => box(sides[1]!).top)
    .toBeGreaterThan(box(sides[0]!).bottom)
  expect(box(sides[1]!).left).toBe(box(sides[0]!).left)

  // And at any width when a line is too long for half the page.
  await browser.viewport(1280, 800)
  render(
    <Written
      lines={[
        `${FENCE}tsx do`,
        "<Button sx={[styles.base, styles.wide, sx]} />",
        FENCE,
        "",
        `${FENCE}tsx dont`,
        "<div />",
        FENCE,
      ]}
    />
  )
  await expect
    .poll(() => {
      const [first, second] = all("figure")
      return box(second!).top > box(first!).bottom && box(first!).width === 696
    })
    .toBe(true)
})

it("draws a pair only when it has both sides, and a kind it does not know as code", async () => {
  await mount(
    <Docs>
      <CodeBlock html="a" source="a" lang="ts" variant="pair" />
      <CodeBlock html="b" source="b" lang="ts" variant="editor" />
    </Docs>
  )
  expect(
    all("figure").map((figure) => figure.getAttribute("data-variant"))
  ).toEqual([null, null])
  expect(all("figcaption").map((caption) => caption.textContent)).toEqual([
    "TS",
    "TS",
  ])
})

it("gives a card of its own the coloured source alone", async () => {
  await mount(
    <Docs>
      <CodeSource html={html(THEME)} source={THEME.join("\n")} lang="ts" />
      <CodeSource
        html={html(THEME)}
        source={THEME.join("\n")}
        lang="ts"
        numbered={false}
      />
      <CodeSource html={html(["a"])} source="a" lang="ts" />
    </Docs>
  )
  expect(document.querySelector("figure")).toBeNull()
  expect(
    all("pre").map((pre) => pre.hasAttribute("data-line-numbers"))
  ).toEqual([true, false, false])
  expect(one("pre").getAttribute("data-lang")).toBe("ts")
})

it("says its words in a site's own language", async () => {
  clipboard()
  await mount(
    <Docs>
      <CodeBlock
        html={html(LONG)}
        source={LONG.join("\n")}
        lang="ts"
        collapsible
        words={{ copy: "Salin kode", copied: "Tersalin", expand: "Buka" }}
      />
      <CodeBlock
        html="ls"
        source="ls"
        lang="bash"
        variant="terminal"
        words={{ terminal: "Terminal kami" }}
      />
      <CodeBlock
        html="a"
        source="a"
        lang="ts"
        variant="do"
        words={{ do: "Lakukan" }}
      />
    </Docs>
  )
  const [file, terminal, side] = all("figure")
  expect(file!.querySelector("figcaption button")!.textContent).toBe("Buka")
  expect(file!.querySelector("figcaption + div button")!.textContent).toBe(
    "Buka"
  )
  const copy = file!.querySelector<HTMLElement>('[aria-label="Salin kode"]')!
  expect(copy.title).toBe("Salin kode")
  await userEvent.click(copy)
  await expect
    .poll(() => file!.querySelector("[aria-live]")!.textContent)
    .toBe("Tersalin")
  expect(terminal!.querySelector("figcaption")!.textContent).toBe(
    "Terminal kami"
  )
  expect(side!.querySelector("figcaption")!.textContent).toBe("Lakukan")
})

it("keeps a phone's page from scrolling sideways, with a finger's size for its buttons", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Written
      lines={[
        `${FENCE}ts file="packages/kirana/npm/registry/src/against-installed-with-a-very-long-name.ts"`,
        'export const aVeryLongNameForAThing = defineTokens("theme", { primary: "blue", secondary: "green" })',
        "const b = 2",
        "const c = 3",
        "const d = 4",
        FENCE,
        "",
        `${FENCE}bash`,
        "bunx kirana-style ui add @kirana-docs/layout @kirana-docs/page @kirana-docs/prose @kirana-docs/callout",
        FENCE,
      ]}
    />
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  // The code scrolls in its own box, and a long name is cut, the copy button still in reach.
  for (const figure of all("figure")) {
    const panel = figure.querySelector("figcaption + div")!
    expect(panel.scrollWidth).toBeGreaterThan(panel.clientWidth)
    expect(style(panel).overflowX).toBe("auto")
    expect(box(figure.querySelector("button")!).right).toBeLessThanOrEqual(370)
  }
  const label = one("figcaption > span")
  expect(label.scrollWidth).toBeGreaterThan(label.clientWidth)
  expect(style(label).textOverflow).toBe("ellipsis")
  expect(touchSize(one("figcaption button"))).toEqual({
    width: ["2.75rem"],
    height: ["2.75rem"],
  })
})

it("is readable by day and by night", async () => {
  await mount(
    <Written
      lines={[
        `${FENCE}ts file="src/lib/theme.ts"`,
        ...THEME,
        FENCE,
        "",
        `${FENCE}console`,
        "$ bunx kirana-style check",
        "checked 12 files, 0 problems",
        FENCE,
        "",
        `${FENCE}tsx do`,
        "<Button sx={a} />",
        FENCE,
        "",
        `${FENCE}tsx dont`,
        '<Button className="a" />',
        FENCE,
      ]}
    />
  )
  expect(all("figure")).toHaveLength(4)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const figure of all("figure")) {
      // What is read: the block's name, and every word of its code.
      const words = [
        figure.querySelector("figcaption > svg + span")!,
        figure.querySelector("pre")!,
        ...figure.querySelectorAll("pre .th-token"),
      ]
      for (const element of words)
        await expect
          .poll(() => contrast(element, figure), {
            message: `${scheme}: ${element.className} ${element.textContent!.slice(0, 30)}`,
          })
          .toBeGreaterThanOrEqual(4.5)
      // And its buttons, which a long file's has words on. Their colour has a transition.
      for (const control of [
        figure.querySelector("figcaption")!,
        ...figure.querySelectorAll("button"),
      ])
        await expect
          .poll(() => contrast(control, figure), {
            message: `${scheme}: ${figure.dataset.variant} ${control.tagName}`,
          })
          .toBeGreaterThanOrEqual(4.5)
    }
  }
})

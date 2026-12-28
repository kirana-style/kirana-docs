import { extensions } from "@kirana-docs/core/markdown"
import type { PageMeta } from "@kirana-docs/core/types"
import { DocsDocument } from "@kirana-docs/react/document"
import { css } from "@kirana-style/core"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { Callout } from "@/components/docs/callout"
import type { CalloutProps } from "@/components/docs/callout"
import {
  Paragraph,
  ProseLook,
  proseComponents,
  proseDirectives,
} from "@/components/docs/prose"
import { Docs, contrast, mount } from "./page.tsx"

const PAGE: PageMeta = {
  href: "/docs/tokens",
  title: "Tokens",
  description: "Name a design decision once.",
  section: "styling",
  order: 1,
}

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({ lines, page }: { lines: string[]; page?: PageMeta }) {
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(lines.join("\n"), { extensions })}
          components={proseComponents}
          directives={proseDirectives}
          {...(page ? { page } : {})}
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

it("sets the page's title with its description under it, on a docs page alone", async () => {
  const { render } = await mount(
    <Written lines={["# Tokens", "", "A token is a name."]} page={PAGE} />
  )
  expect(one("h1").textContent).toBe("Tokens")
  const lede = one("h1").nextElementSibling!
  expect(lede.textContent).toBe("Name a design decision once.")
  expect(style(lede).color).not.toBe(style(one("h1")).color)
  // The title is not a link to itself.
  expect(one("h1").querySelector("a")).toBeNull()

  render(<Written lines={["# A post", "", "Its first line."]} />)
  await expect.poll(() => one("h1").textContent).toBe("A post")
  expect(one("h1").nextElementSibling!.textContent).toBe("Its first line.")
})

it("makes a heading a link to itself, shown as one under the pointer or the focus", async () => {
  await mount(
    <Written
      lines={[
        "## Naming a token",
        "",
        "Text.",
        "",
        "### Scales",
        "",
        "#### One scale",
      ]}
    />
  )
  const headings = all("h2, h3, h4")
  expect(headings.map((heading) => heading.textContent)).toEqual([
    "Naming a token#",
    "Scales#",
    "One scale#",
  ])
  for (const heading of headings) {
    const link = heading.querySelector("a")!
    expect(heading.id).not.toBe("")
    expect(link.getAttribute("href")).toBe(`#${heading.id}`)
    // Under the bar, with room above it, when a link scrolls to it.
    expect(style(heading).scrollMarginTop).toBe("80px")
  }
  const [text, mark] = [...headings[0]!.querySelectorAll("a > span")]
  expect(mark!.getAttribute("aria-hidden")).toBe("true")
  expect(style(mark!).opacity).toBe("0")
  expect(style(text!).textDecorationLine).toBe("none")

  await userEvent.hover(headings[0]!.querySelector("a")!)
  await expect.poll(() => style(mark!).opacity).toBe("1")
  expect(style(text!).textDecorationLine).toBe("underline")

  // The keyboard sees the same on the heading it is at.
  await userEvent.tab()
  await userEvent.tab()
  expect(document.activeElement).toBe(headings[1]!.querySelector("a"))
  expect(style(headings[1]!.querySelector("a > span + span")!).opacity).toBe(
    "1"
  )
})

it("draws a numbered heading as a step, and a block of steps with the browser's count", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={[
        "## 2. Add the plugin",
        "",
        "<!-- ::start:steps -->",
        "",
        "### Install it",
        "",
        "Run the command.",
        "",
        "### Name it",
        "",
        "<!-- ::end:steps -->",
        "",
        "### Not a step",
      ]}
    />
  )
  const numbered = one("h2")
  const [number, link] = [...numbered.children]
  expect(number!.textContent).toBe("2")
  expect(box(number!).width).toBe(32)
  expect(link!.textContent).toBe("Add the plugin#")

  const steps = all("h3")
  expect(steps.map((step) => step.textContent)).toEqual([
    "Install it#",
    "Name it#",
    "Not a step#",
  ])
  // Each heading in the block counts one more, its number in a disc on the line at the side.
  const discs = steps.map((step) =>
    step.querySelector(":scope > span[aria-hidden]")
  )
  expect(discs.map(Boolean)).toEqual([true, true, false])
  expect(getComputedStyle(discs[0]!, "::before").content).toBe("counter(step)")
  expect(style(steps[0]!).counterIncrement).toBe("step 1")
  expect(style(steps[0]!.parentElement!).counterReset).toBe("step 0")
  expect(style(discs[0]!).display).toBe("flex")
  expect(box(discs[0]!).right).toBeLessThan(box(steps[0]!).left)
  expect(style(steps[0]!.parentElement!).borderInlineStartWidth).toBe("1px")

  // On a phone the line and the discs go, and the steps keep the page's edge.
  await browser.viewport(390, 800)
  await expect.poll(() => style(discs[0]!).display).toBe("none")
  expect(style(steps[0]!.parentElement!).borderInlineStartWidth).toBe("0px")
  expect(box(steps[0]!).left).toBe(20)
})

it("draws text, links, lists, code, quotes, pictures and rules", async () => {
  await mount(
    <Written
      lines={[
        "A token is a [name](/docs/tokens) for a value, written `theme.primary`.",
        "",
        "- One",
        "- Two",
        "",
        "1. First",
        "2. Second",
        "",
        "> Said before.",
        "",
        "![A diagram](data:image/gif;base64,R0lGODlhAQABAAAAACw=)",
        "",
        "---",
      ]}
    />
  )
  const link = one("p a")
  expect(link.getAttribute("href")).toBe("/docs/tokens")
  expect(style(link).textDecorationLine).toBe("underline")
  const code = one("p code")
  expect(code.textContent).toBe("theme.primary")
  expect(style(code).fontFamily).toContain("monospace")
  expect(style(code).backgroundColor).not.toBe("rgba(0, 0, 0, 0)")
  expect(style(one("ul")).listStyleType).toBe("disc")
  expect(style(one("ol")).listStyleType).toBe("decimal")
  expect(all("ul > li, ol > li").map((item) => item.textContent)).toEqual([
    "One",
    "Two",
    "First",
    "Second",
  ])
  expect(style(one("blockquote")).borderInlineStartWidth).toBe("2px")
  // A quote is quieter than the text around it, its own paragraph too.
  expect(style(one("blockquote p")).color).toBe(style(one("blockquote")).color)
  expect(style(one("blockquote p")).color).not.toBe(
    style(one("article > p")).color
  )
  expect(one<HTMLImageElement>("img").alt).toBe("A diagram")
  expect(style(one("img")).maxWidth).toBe("100%")
  // The site's own separator, which is a rule to a screen reader too.
  expect(one('[data-slot="separator"]')).not.toBeNull()
})

it("draws a table with the site's own, its prose wrapping and its names on one line", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Written
      lines={[
        "| Option | What it does |",
        "| --- | --- |",
        "| `next-webpack-plugin` | Compiles the styles of every file the bundler reads, and writes one stylesheet for the whole site. |",
        "| `out` | Where. |",
      ]}
    />
  )
  const table = one('[data-slot="table"]')
  expect(table.tagName).toBe("TABLE")
  expect(all("th").map((cell) => cell.textContent)).toEqual([
    "Option",
    "What it does",
  ])
  const [name, text] = all("tbody tr:first-child td")
  expect(style(text!).whiteSpace).toBe("normal")
  expect(box(text!).height).toBeGreaterThan(60)
  expect(style(name!.querySelector("code")!).whiteSpace).toBe("nowrap")
  // A table wider than a phone scrolls in its own box, and the page does not.
  expect(document.documentElement.scrollWidth).toBe(390)
  expect(box(table).right).toBeGreaterThan(0)
  const scroller = table.closest<HTMLElement>("article > div")!
  expect(style(scroller).overflowX).toBe("auto")
})

it("draws a callout as a note, with its kind's drawing and the title it was given", async () => {
  await mount(
    <Written
      lines={[
        "> [!NOTE]",
        "> A token is a name.",
        ">",
        "> And a second line.",
        "",
        "> [!TIP] Use the `ui` command",
        "> It installs a component.",
        "",
        "> [!IMPORTANT] Read this first",
        "> It is needed below.",
        "",
        "> [!WARNING] Mind this",
        "> It replaces the file.",
        "",
        "> [!CAUTION] This cannot be undone",
        "> It deletes the folder.",
      ]}
    />
  )
  const notes = all('[role="note"]')
  expect(notes).toHaveLength(5)
  // Nothing is announced on arrival: none is an alert.
  expect(document.querySelector('[role="alert"]')).toBeNull()
  const title = (note: Element) =>
    note.querySelector('[data-slot="alert-title"]')?.textContent
  // A line that names no title shows none: not its kind's name.
  expect(notes.map(title)).toEqual([
    undefined,
    "Use the ui command",
    "Read this first",
    "Mind this",
    "This cannot be undone",
  ])
  expect(
    notes[1]!.querySelector('[data-slot="alert-title"] code')!.textContent
  ).toBe("ui")
  for (const note of notes)
    expect(note.querySelector("svg")!.childElementCount).toBeGreaterThan(0)
  const drawings = notes.map((note) => note.querySelector("svg")!.innerHTML)
  expect(new Set(drawings.slice(0, 4)).size).toBe(4)
  expect(drawings[4]).toBe(drawings[3])
  // What may cost something is in the alert's own colours for that.
  expect(notes.map((note) => note.getAttribute("data-variant"))).toEqual([
    "default",
    "default",
    "default",
    "default",
    "destructive",
  ])
  // Its paragraphs are the alert's own size, each closer to the next, the last flush.
  const [first, last] = [...notes[0]!.querySelectorAll("p")]
  expect(style(first!).marginBottom).toBe("8px")
  expect(style(last!).marginBottom).toBe("0px")
  expect(style(first!).fontSize).toBe(style(first!.parentElement!).fontSize)
})

it("draws each part alone as a site's own part may use it", async () => {
  const {
    h2: H2,
    a: A,
    code: Code,
  } = proseComponents as unknown as Record<
    string,
    (props: { children?: React.ReactNode }) => React.ReactNode
  >
  const Titled = proseComponents["md-callout"] as (props: {
    kind: string
    children?: React.ReactNode
  }) => React.ReactNode
  await mount(
    <Docs>
      <H2>No anchor</H2>
      <h3>
        <H2>
          <em>2.</em> Not a number in text
        </H2>
      </h3>
      <A>Nowhere yet</A>
      <Code>plain</Code>
      <Titled kind="unknown">A kind nobody named.</Titled>
    </Docs>
  )
  // A heading with no id is no link: there is nowhere for it to go.
  expect(one("h2").textContent).toBe("No anchor")
  expect(one("h2").querySelector("a")).toBeNull()
  // Only a number written as the heading's own first text makes a step.
  expect(one("h3 h2").children).toHaveLength(1)
  expect(one("h3 + a").getAttribute("href")).toBe("")
  // Code the engine did not colour is set the same.
  expect(style(one("a + code")).fontFamily).toContain("monospace")
  // A kind that is none of the five is a note, with no title.
  const note = one('[role="note"]')
  expect(note.querySelector('[data-slot="alert-title"]')).toBeNull()
  expect(note.querySelector("svg")!.childElementCount).toBeGreaterThan(0)
})

it("colours inline code as the engine wrote it, and lets a site's own part write prose", async () => {
  const InlineCode = proseComponents["md-inline-code"] as (props: {
    html: string
  }) => React.ReactNode
  await mount(
    <Docs>
      <Paragraph>
        Run{" "}
        <InlineCode html={'<span data-coloured="">kirana-style</span> check'} />
        .
      </Paragraph>
    </Docs>
  )
  expect(one("p code").textContent).toBe("kirana-style check")
  expect(one("p code [data-coloured]")).not.toBeNull()
  // Where the engine's stylesheet finds it, to give those words their colours.
  expect(one("p code").getAttribute("data-slot")).toBe("code-inline")
  expect(style(one("p")).marginBottom).toBe("16px")
})

it("keeps a phone's page from scrolling sideways, and is readable by day and by night", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Written
      page={PAGE}
      lines={[
        "# useActiveHeadingAndItsMarkTogether",
        "",
        "A path such as `packages/kirana/npm/registry/src/against-installed-with-a-very-long-name.ts` breaks where it must, as does a [link](/docs/a).",
        "",
        "- An item with averyveryverylongwordthathasnoplacetobreakatallinsideitwhatsoeverforsure in it",
        "",
        "> Averyveryverylongwordthathasnoplacetobreakatallinsideitwhatsoeverforsure, quoted.",
        "",
        "## createMarkdownComponentsWithEveryDirective",
        "",
        "> [!NOTE] Mind this",
        "> A note on the page.",
      ]}
    />
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [
      one("h1"),
      one("h1 + p"),
      one("article > p"),
      one("article > p a"),
      one("article > p code"),
      one("li"),
      one("blockquote p"),
    ])
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent!.slice(0, 30)}`,
        })
        .toBeGreaterThanOrEqual(4.5)
    const note = one('[role="note"]')
    for (const element of [
      note.querySelector('[data-slot="alert-title"]')!,
      note.querySelector("p")!,
    ])
      await expect
        .poll(() => contrast(element, note), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

const looks = {
  number: css({ color: "rgb(0, 0, 200)" }),
  link: css({ color: "rgb(0, 100, 0)" }),
  callout: css({ backgroundColor: "rgb(250, 240, 250)" }),
  title: css({ fontSize: "20px" }),
  body: css({ color: "rgb(1, 2, 3)" }),
}

/** A site's own callout: the item's, in a rim, with a drawing and colours of its own. */
function Rimmed(props: CalloutProps) {
  return (
    <div data-rim={props.kind}>
      <Callout
        {...props}
        icon={<svg data-own="" width="16" height="16" />}
        sx={looks.callout}
        titleSx={looks.title}
        bodySx={looks.body}
      />
    </div>
  )
}

it("takes a site's colours, its logos and its callout, with nothing written again", async () => {
  await mount(
    <ProseLook
      value={{
        numberSx: looks.number,
        linkSx: looks.link,
        pageIcon: (href) =>
          href === "/docs/vite" ? <i data-logo={href} /> : null,
        Callout: Rimmed,
      }}
    >
      <Written
        lines={[
          "## 1. Install",
          "",
          "Read [Vite](/docs/vite).",
          "",
          "| Bundler |",
          "| --- |",
          "| [Vite](/docs/vite#setup) |",
          "| [Other](/docs/other) |",
          "",
          "> [!TIP] Use `vp`",
          "> It is quick.",
        ]}
      />
    </ProseLook>
  )
  expect(style(one("h2 > span")).color).toBe("rgb(0, 0, 200)")
  // A logo stands before a page's name in a table, and nowhere in a sentence.
  const [sentence, logo, plain] = all('a[href^="/docs/"]')
  expect(style(sentence!).color).toBe("rgb(0, 100, 0)")
  expect(sentence!.querySelector("[data-logo]")).toBeNull()
  expect(logo!.firstElementChild!.getAttribute("data-logo")).toBe("/docs/vite")
  expect(style(logo!).display).toBe("inline-flex")
  expect(style(logo!).color).toBe("rgb(0, 100, 0)")
  expect(plain!.querySelector("[data-logo]")).toBeNull()
  expect(style(plain!).display).toBe("inline")

  // The site's callout is given the title as the page writes it, its code set as code.
  const rim = one('[data-rim="tip"]')
  const note = rim.querySelector('[role="note"]')!
  expect(note.querySelectorAll("svg")).toHaveLength(1)
  expect(note.querySelector("svg")!.hasAttribute("data-own")).toBe(true)
  expect(style(note).backgroundColor).toBe("rgb(250, 240, 250)")
  const title = note.querySelector("code")!.parentElement!
  expect(title.textContent).toBe("Use vp")
  expect(style(title).fontSize).toBe("20px")
  const text = [...note.querySelectorAll("p")].at(-1)!
  expect(text.textContent).toBe("It is quick.")
  expect(style(text).color).toBe("rgb(1, 2, 3)")
})

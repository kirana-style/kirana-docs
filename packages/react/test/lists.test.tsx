import type { ReactNode } from "react"
import { extensions } from "@kirana-docs/core/markdown"
import { parseMarkdown } from "@tanstack/markdown/parser"
import type { MarkdownComponents } from "@tanstack/markdown/react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vite-plus/test"

import { DocsDocument } from "../src/document.tsx"
import type { Directives } from "../src/document.tsx"
import { useCards, useFiles } from "../src/lists.ts"
import type { CardEntry, FileEntry } from "../src/lists.ts"

const html = (node: ReactNode) => renderToStaticMarkup(<>{node}</>)

/** What a block's hook reads out of its Markdown, parsed as the engine parses it. */
function read<Entry>(
  use: (children: ReactNode) => Entry[],
  lines: string[],
  components: MarkdownComponents = {
    a: ({ children, href }) => <a href={href}>{children}</a>,
    ul: (props) => <ul {...props} />,
    li: (props) => <li {...props} />,
  }
): Entry[] {
  let entries: Entry[] = []
  const directives: Directives = {
    block: ({ children }: { children?: ReactNode }) => {
      entries = use(children)
      return null
    },
  }
  renderToStaticMarkup(
    <DocsDocument
      document={parseMarkdown(
        ["<!-- ::start:block -->", ...lines, "<!-- ::end:block -->"].join("\n"),
        { extensions }
      )}
      components={components}
      directives={directives}
    />
  )
  return entries
}

const card = ({ href, title, description }: CardEntry) => [
  href,
  html(title),
  html(description),
]
const cards = (...lines: string[]) => read(useCards, lines).map(card)

type Read = [kind: string, name: string, note: string, Read[]]
const file = (entry: FileEntry): Read => [
  `${entry.kind}${entry.marked ? "*" : ""}${entry.leads ? "!" : ""}`,
  html(entry.name),
  html(entry.note),
  entry.entries.map(file),
]
const files = (...lines: string[]) => read(useFiles, lines).map(file)

it("reads a card's address, title and description from an entry of a list", () => {
  expect(
    cards(
      "Text beside the list is no card.",
      "",
      "- [Install](/docs/install): add it to *a* project",
      "- [Only a title](/docs/title)",
      "- Not a link: what it is",
      "- **Bold**: a name in bold",
      "- Just a name",
      "- [No colon](/docs/x) but a note"
    )
  ).toEqual([
    ["/docs/install", "Install", "add it to <em>a</em> project"],
    ["/docs/title", "Only a title", ""],
    [undefined, "Not a link", "what it is"],
    [undefined, "Bold", "a name in bold"],
    [undefined, "Just a name", ""],
    ["/docs/x", "No colon", "but a note"],
  ])
})

it("cuts a name at a colon and a space, and at no other colon", () => {
  expect(
    cards(
      "- See https://example.com for more",
      "- Runs at 10:30: every day",
      "- Ends in a colon:",
      "- Search: `⌘K` opens it"
    ).map(([, title, note]) => [title, note!.replace(/<[^>]+>/g, "")])
  ).toEqual([
    [expect.stringContaining("example.com"), ""],
    ["Runs at 10:30", "every day"],
    ["Ends in a colon", ""],
    ["Search", " opens it"],
  ])
})

it("reads entries with empty lines between them, a second paragraph as more of the note", () => {
  expect(
    cards(
      "- [One](/docs/one): the first",
      "",
      "- [Two](/docs/two)",
      "",
      "  the second, said under it",
      ""
    )
  ).toEqual([
    ["/docs/one", "One", "the first"],
    ["/docs/two", "Two", "the second, said under it"],
  ])
})

it("leaves no link inside a card that is one, and keeps it in a card that is not", () => {
  expect(
    cards(
      "- [One](/docs/one): see [two](/docs/two) and **[three](/docs/three)**",
      "- Two: see [three](/docs/three)"
    )
  ).toEqual([
    ["/docs/one", "One", "see two and <strong>three</strong>"],
    [undefined, "Two", 'see <a href="/docs/three">three</a>'],
  ])
})

it("reads a document that names no components of its own", () => {
  expect(
    read(useCards, ["1. [One](/docs/one)", "2. [Two](/docs/two)"], {}).map(card)
  ).toEqual([
    ["/docs/one", "One", ""],
    ["/docs/two", "Two", ""],
  ])
})

it("reads a nested list as folders and files, with what is said of each", () => {
  expect(
    files(
      "- src/: the sources",
      "  - **`main.ts`**: where it starts",
      "  - `__init__.py`: not bold",
      "  - …",
      "- lib",
      "  - a.ts",
      "- public/",
      "- ...",
      "- **README.md** the text"
    )
  ).toEqual([
    [
      "folder!",
      "src/",
      "the sources",
      [
        ["file*!", "main.ts", "where it starts", []],
        ["file", "__init__.py", "not bold", []],
        ["more", "…", "", []],
      ],
    ],
    ["folder", "lib", "", [["file", "a.ts", "", []]]],
    ["folder", "public/", "", []],
    ["more", "...", "", []],
    ["file*!", "README.md", "the text", []],
  ])
})

it("takes a name that is a link as it is drawn", () => {
  expect(files("- [main.ts](/docs/main): where it starts")).toEqual([
    ["file", '<a href="/docs/main">main.ts</a>', "where it starts", []],
  ])
})

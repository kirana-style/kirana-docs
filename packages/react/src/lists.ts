/**
 * What a frame's block reads out of the ordinary list inside it: cards, or a tree of files. The
 * list stays a list wherever the Markdown is read without the frame.
 *
 * An entry is a name and what is said of it. The name is the link, the bold text or the inline
 * code the entry starts with, or its text up to a colon and a space; the rest is said of it, a
 * colon after the name left out.
 */
import { cloneElement, isValidElement } from "react"
import type { ReactNode } from "react"

import { isDrawn, partsOf } from "./content.ts"
import type { DrawnAs } from "./content.ts"
import { useDrawnAs } from "./document.tsx"

type Entry = {
  /** The name's parts: one element, or text. */
  name: ReactNode[]
  note: ReactNode[]
  entries: Entry[]
}

/** A colon that ends a name: before a space, or before what is not text. */
const COLON = /^(.*?):(?:\s+|$)(.*)$/s

function named(parts: ReactNode[]): Pick<Entry, "name" | "note"> {
  const [first, ...rest] = parts
  if (typeof first !== "string") {
    const [next, ...more] = rest
    return {
      name: [first],
      note: partsOf(
        typeof next === "string" ? [next.replace(/^:?\s+/, ""), ...more] : rest
      ),
    }
  }
  const cut = COLON.exec(first)
  return cut
    ? { name: [cut[1]!.trim()], note: partsOf([cut[2], ...rest]) }
    : { name: parts, note: [] }
}

/** The entries of the lists among a block's children, each with the entries of a list inside it. */
function entriesOf(drawnAs: DrawnAs, children: ReactNode): Entry[] {
  return partsOf(children)
    .filter((node) => isDrawn(drawnAs, node, "ul", "ol"))
    .flatMap((list) => partsOf(list.props.children))
    .filter((node) => isDrawn(drawnAs, node, "li"))
    .map((item) => {
      const content = partsOf(item.props.children)
      // Entries with empty lines between them hold paragraphs: their text is what is read.
      const text = content
        .filter((node) => !isDrawn(drawnAs, node, "ul", "ol"))
        .flatMap((node, at) =>
          isDrawn(drawnAs, node, "p")
            ? [...(at > 0 ? [" "] : []), ...partsOf(node.props.children)]
            : [node]
        )
      return {
        ...named(partsOf(text)),
        entries: entriesOf(drawnAs, item.props.children as ReactNode),
      }
    })
}

/** Nodes with each link in them as its text: a link cannot hold another. */
function unlinked(drawnAs: DrawnAs, nodes: ReactNode[]): ReactNode[] {
  return nodes.flatMap((node) => {
    if (isDrawn(drawnAs, node, "a"))
      return unlinked(drawnAs, partsOf(node.props.children))
    if (isDrawn(drawnAs, node, "strong", "em", "del"))
      return [
        cloneElement(
          node,
          {},
          ...unlinked(drawnAs, partsOf(node.props.children))
        ),
      ]
    return [node]
  })
}

/** A card of a list a writer chose: what it leads to, its title, and what it is about. */
export type CardEntry = {
  /** Undefined for an entry that is not a link. */
  href: string | undefined
  title: ReactNode[]
  /** Empty where the entry is its title alone. */
  description: ReactNode[]
}

/**
 * The entries of the list in a block as cards: `- [Title](/docs/page): what it is about`. A card
 * that is a link is one link: another in its description is drawn as its text.
 */
export function useCards(children: ReactNode): CardEntry[] {
  const drawnAs = useDrawnAs()
  return entriesOf(drawnAs, children).map(({ name, note }) => {
    const [first] = name
    if (isDrawn(drawnAs, first, "a"))
      return {
        href: String(first.props.href),
        title: partsOf(first.props.children),
        description: unlinked(drawnAs, note),
      }
    return {
      href: undefined,
      title: isDrawn(drawnAs, first, "strong")
        ? partsOf(first.props.children)
        : name,
      description: note,
    }
  })
}

/** An entry of a tree of files. */
export type FileEntry = {
  /** `more` for `…`: files the tree leaves out. */
  kind: "folder" | "file" | "more"
  name: ReactNode[]
  /** Whether the name is bold: the entry the text is about. */
  marked: boolean
  /** Whether it is marked, or holds an entry that is. */
  leads: boolean
  note: ReactNode[]
  entries: FileEntry[]
}

/** Inline code as its source: a name in a tree is set as code already. */
const source = (node: ReactNode): ReactNode =>
  isValidElement<{ source?: unknown }>(node) &&
  typeof node.props.source === "string"
    ? node.props.source
    : node

function fileOf(drawnAs: DrawnAs, entry: Entry): FileEntry {
  const [first] = entry.name
  const marked = isDrawn(drawnAs, first, "strong")
  const name = (marked ? partsOf(first.props.children) : entry.name).map(source)
  const entries = entry.entries.map((each) => fileOf(drawnAs, each))
  const last = name.at(-1)
  const text = typeof last === "string" ? last.trim() : ""
  return {
    kind:
      entries.length > 0 || text.endsWith("/")
        ? "folder"
        : text === "…" || text === "..."
          ? "more"
          : "file",
    name,
    marked,
    leads: marked || entries.some((each) => each.leads),
    note: entry.note,
    entries,
  }
}

/**
 * The nested list in a block as a tree of files. A name that ends in `/`, or that has entries
 * under it, is a folder; a bold one is what the text is about; `…` stands for more files. A name
 * Markdown would read as something else (`__init__.py`) is written as inline code.
 */
export function useFiles(children: ReactNode): FileEntry[] {
  const drawnAs = useDrawnAs()
  return entriesOf(drawnAs, children).map((entry) => fileOf(drawnAs, entry))
}

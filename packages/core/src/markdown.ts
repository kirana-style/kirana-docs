/**
 * How every page is parsed: the docs preset, plus one extension of our own that
 * highlights code at build time, never in the browser. Code blocks become `md-code`
 * nodes carrying the finished markup and the source, so no grammar reaches the
 * client and the server and the client render the same tree.
 */
import type {
  BlockNode,
  InlineNode,
  MarkdownExtension,
} from "@tanstack/markdown"
import { docsMarkdownExtensions } from "@tanstack/markdown/extensions/docs"
import { parseMarkdown } from "@tanstack/markdown/parser"

import {
  createInline,
  highlightSource,
  highlightTerminal,
  splitHints,
} from "./highlight.ts"
import type { HighlightOptions } from "./highlight.ts"
import { lineMarks } from "./line-marks.ts"

/** Languages shown as a terminal: every line a command (`bash`), or a session (`console`). */
const COMMANDS = new Set(["sh", "shell", "bash", "zsh"])
const SESSION = new Set(["console", "terminal"])

/** Blocks whose lines carry no mark of a change, and why, as the writer is told. */
function unmarkable(lang: string, meta: string): string | undefined {
  if (SESSION.has(lang) || COMMANDS.has(lang))
    return "a terminal's lines are not added or removed"
  if (lang === "diff") return "a diff marks its own lines, with + and -"
  const kind = /(?:^|\s)(editor|do|dont)(?:\s|$)/.exec(meta)?.[1]
  return kind && `a block marked ${kind} has no added or removed lines`
}

/**
 * The lines a fence's meta highlights once its marks are taken out, as the parser reads them. Its
 * own reading takes the first braces it meets, which are a mark's in `add={3} {5}`.
 */
function highlightedIn(meta: string): number[] {
  const bare = meta.replace(/"[^"]*"|'[^']*'/g, "")
  const [block] = parseMarkdown(`\`\`\`x ${bare}\n\`\`\``).children
  return (block?.type === "code" && block.highlightLines) || []
}

/** A block with added or removed lines, or undefined for any other. */
function changeProperties(
  node: Extract<BlockNode, { type: "code" }>,
  lang: string
): Record<string, string> | undefined {
  const meta = node.meta ?? ""
  const marks = lineMarks(lang, meta, node.value)
  if (!marks) return undefined
  const why = unmarkable(lang, meta)
  if (why) throw new Error(`\`\`\`${lang} ${meta}: ${why}`)
  return {
    html: highlightSource(node.value, lang, {
      highlightLines: highlightedIn(marks.rest),
      added: marks.added,
      removed: marks.removed,
    }),
    // What the copy button leaves out: the source stays whole.
    ...(marks.removed.length > 0 ? { removed: marks.removed.join(",") } : {}),
  }
}

/** A code block's markup and the variant it renders as. */
function codeProperties(
  node: Extract<BlockNode, { type: "code" }>,
  lang: string
): Record<string, string> {
  const change = changeProperties(node, lang)
  if (change) return change
  if (SESSION.has(lang) || COMMANDS.has(lang))
    return {
      html: highlightTerminal(node.value, COMMANDS.has(lang)),
      variant: "terminal",
    }
  if (node.meta && /(^|\s)editor(\s|$)/.test(node.meta)) {
    const { code, hints } = splitHints(node.value)
    return {
      html: highlightSource(code, lang),
      variant: "editor",
      hints: JSON.stringify(hints),
      source: code,
    }
  }
  // A rule's two sides: ```tsx do` and ```tsx dont`, joined into a pair when they follow each other.
  const side = /(^|\s)(do|dont)(\s|$)/.exec(node.meta ?? "")?.[2]
  if (side) return { html: highlightSource(node.value, lang), variant: side }
  return {
    html: highlightSource(node.value, lang, {
      ...(node.meta ? { meta: node.meta } : {}),
      ...(node.highlightLines ? { highlightLines: node.highlightLines } : {}),
    }),
  }
}

const sideOf = (node: BlockNode | undefined) =>
  node?.type === "component" && node.name === "code"
    ? node.properties?.variant
    : undefined

/**
 * A `do` block followed by a `dont` block becomes one `pair` node, the two drawn side by side:
 * the `do` side's markup and source, and the `dont` side's as `pairHtml` and `pairSource`.
 */
function paired(nodes: BlockNode[]): BlockNode[] {
  const out: BlockNode[] = []
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index]!
    const next = nodes[index + 1]
    if (
      sideOf(node) === "do" &&
      sideOf(next) === "dont" &&
      node.type === "component" &&
      next?.type === "component"
    ) {
      out.push({
        ...node,
        properties: {
          ...node.properties,
          variant: "pair",
          pairHtml: next.properties!.html!,
          pairSource: next.properties!.source!,
        },
      })
      index++
    } else out.push(node)
  }
  return out
}

/**
 * The extensions for one site: the docs preset, and the highlighting above with the site's own
 * commands and flags (`createInline`). One array, used for parsing and for rendering, as the preset
 * requires.
 */
export function createExtensions(
  options: HighlightOptions = {}
): MarkdownExtension[] {
  const { highlightInline } = createInline(options)

  /**
   * Inline code becomes a `md-inline-code` node with its markup highlighted in the
   * language its text looks like, so `sx={[a, sx]}` in a sentence reads as code.
   */
  function inline(node: InlineNode): InlineNode {
    switch (node.type) {
      case "inlineCode":
        return {
          type: "inlineComponent",
          name: "inline-code",
          tagName: "md-inline-code",
          attributes: {},
          children: [],
          properties: { html: highlightInline(node.value), source: node.value },
        }
      case "strong":
      case "emphasis":
      case "strike":
      case "link":
        return { ...node, children: node.children.map(inline) }
      default:
        return node
    }
  }

  function block(node: BlockNode): BlockNode {
    switch (node.type) {
      case "code": {
        const lang = node.lang ?? "plaintext"
        return {
          type: "component",
          name: "code",
          tagName: "md-code",
          attributes: {},
          children: [],
          properties: {
            source: node.value,
            lang,
            ...codeProperties(node, lang),
            ...(node.file ? { file: node.file } : {}),
            ...(node.title ? { title: node.title } : {}),
          },
        }
      }
      // Headings keep plain code: their text is their anchor and their entry in the table of contents.
      case "paragraph":
        return { ...node, children: node.children.map(inline) }
      case "table":
        return {
          ...node,
          header: node.header.map((cell) => ({
            ...cell,
            children: cell.children.map(inline),
          })),
          rows: node.rows.map((row) =>
            row.map((cell) => ({
              ...cell,
              children: cell.children.map(inline),
            }))
          ),
        }
      // A callout becomes a component node too, so the React map can render it as
      // an Alert instead of the renderer's own `div.markdown-alert`.
      case "callout":
        return {
          type: "component",
          name: "callout",
          tagName: "md-callout",
          attributes: {},
          children: node.children.map(block),
          properties: { kind: node.kind.toLowerCase(), title: node.title },
        }
      case "blockquote":
      case "component":
        return { ...node, children: node.children.map(block) }
      case "list":
        return {
          ...node,
          items: node.items.map((item) => ({
            ...item,
            children: item.children.map(block),
          })),
        }
      case "footnotes":
        return {
          ...node,
          items: node.items.map((item) => ({
            ...item,
            children: item.children.map(block),
          })),
        }
      default:
        return node
    }
  }

  /** Replaces every code block, at any depth, with a `md-code` node the React map renders. */
  const highlightCode: MarkdownExtension = {
    name: "kirana-highlight",
    transformDocument(document) {
      return { ...document, children: paired(document.children.map(block)) }
    },
  }

  return [...docsMarkdownExtensions(), highlightCode]
}

/** The extensions with no site's commands or flags named. */
export const extensions: MarkdownExtension[] = createExtensions()

/**
 * A page's code, as the engine wrote it: markup coloured when the site is built, and the source
 * a reader copies. A file or a snippet is a frame with its name over it, folded to sixteen lines'
 * height when it is `collapsible` and longer. Commands and sessions are a terminal's window,
 * whose copy takes the commands and leaves what they printed. A rule's two sides carry a tick or
 * a cross, and a pair stands them side by side. A change's copy takes the code as it is after it.
 *
 * The colours and the line numbers are the engine's stylesheet (`@kirana-docs/core/highlight-css`),
 * which finds the code by `data-slot="code-block-source"` and numbers the lines the engine marked
 * out (a fence that highlights some) under `data-line-numbers`, set here past three lines.
 */
import { useState } from "react"
import type { ReactNode } from "react"
import {
  commandsOf,
  lineCount,
  longestLine,
  useCopy,
  withoutRemoved,
} from "@kirana-docs/react/code"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"
import type { MarkdownComponents } from "@tanstack/markdown/react"

import { visuallyHidden } from "@/components/ui/visually-hidden.styles"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { codeBlock } from "./code-block.styles"

/** The block's words, for a site in another language. */
const WORDS = {
  copy: "Copy code",
  copied: "Copied",
  failed: "Not copied",
  expand: "Expand",
  collapse: "Collapse",
  terminal: "Terminal",
  do: "Do",
  dont: "Don't",
}
type Words = Partial<typeof WORDS>

/** The lines a folded file shows before a reader opens it. */
const FOLD_LINES = 16
/** The longest line half the page shows without scrolling, in characters. */
const HALF = 36
/** The languages whose every line is a command. */
const SHELL = new Set(["sh", "shell", "bash", "zsh"])

const icon = { "aria-hidden": true, ...styleProps(codeBlock.icon) } as const

function TerminalMark() {
  return (
    <IconPlaceholder
      lucide="TerminalIcon"
      tabler="IconTerminal"
      hugeicons="ComputerTerminal01Icon"
      phosphor="TerminalIcon"
      remixicon="RiTerminalLine"
      {...icon}
    />
  )
}

/** What a block is: a file by its name, commands, or code. */
function KindMark({ file, lang }: { file: boolean; lang: string }) {
  if (file)
    return (
      <IconPlaceholder
        lucide="FileIcon"
        tabler="IconFile"
        hugeicons="File01Icon"
        phosphor="FileIcon"
        remixicon="RiFileLine"
        {...icon}
      />
    )
  if (SHELL.has(lang)) return <TerminalMark />
  return (
    <IconPlaceholder
      lucide="CodeIcon"
      tabler="IconCode"
      hugeicons="CodeIcon"
      phosphor="CodeIcon"
      remixicon="RiCodeLine"
      {...icon}
    />
  )
}

function Tick() {
  return (
    <IconPlaceholder
      lucide="CheckIcon"
      tabler="IconCheck"
      hugeicons="Tick02Icon"
      phosphor="CheckIcon"
      remixicon="RiCheckLine"
      {...icon}
    />
  )
}

function Cross() {
  return (
    <IconPlaceholder
      lucide="XIcon"
      tabler="IconX"
      hugeicons="Cancel01Icon"
      phosphor="XIcon"
      remixicon="RiCloseLine"
      {...icon}
    />
  )
}

/** Copies `source`: a tick for a moment when it did, a cross when the clipboard refused. */
export function CopyButton({
  source,
  words,
  sx,
}: {
  source: string
  words?: Words | undefined
  sx?: Sx
}) {
  const { copied, failed, copy } = useCopy()
  const said = { ...WORDS, ...words }
  return (
    <>
      <button
        type="button"
        aria-label={said.copy}
        title={said.copy}
        sx={[codeBlock.copy, failed ? codeBlock.failed : null, sx]}
        onClick={() => void copy(source)}
      >
        {copied ? (
          <Tick />
        ) : failed ? (
          <Cross />
        ) : (
          <IconPlaceholder
            lucide="CopyIcon"
            tabler="IconCopy"
            hugeicons="Copy01Icon"
            phosphor="CopyIcon"
            remixicon="RiFileCopyLine"
            {...icon}
          />
        )}
      </button>
      {/* The drawing says it to the eye; this says it to a screen reader. */}
      <span sx={visuallyHidden} aria-live="polite">
        {copied ? said.copied : failed ? said.failed : ""}
      </span>
    </>
  )
}

/**
 * A block's coloured source alone, for a card that draws its own header or holds several files.
 */
export function CodeSource({
  html,
  lang,
  source,
  numbered = lineCount(source) > 3,
  sx,
}: {
  /** The engine's markup for the code. */
  html: string
  lang: string
  source: string
  /** Whether the lines the engine marked out are numbered: past three lines, unless said. */
  numbered?: boolean
  sx?: Sx
}) {
  return (
    <pre
      sx={[codeBlock.pre, sx]}
      data-slot="code-block-source"
      data-lang={lang}
      data-line-numbers={numbered ? "" : undefined}
    >
      <code dangerouslySetInnerHTML={{ __html: html }} />
    </pre>
  )
}

export type CodeBlockProps = {
  /** The engine's markup for the code. */
  html: string
  /** The code itself: the text a reader copies, without the lines in `removed`. */
  source: string
  lang: string
  /** The file the code is of, shown as the block's name. */
  file?: string
  title?: string
  /**
   * `terminal` for commands and sessions; `do` and `dont` for a rule's two sides, and `pair`
   * for both, the `dont` side in `pairHtml` and `pairSource`. Any other is drawn as code.
   */
  variant?: string
  pairHtml?: string
  pairSource?: string
  /** The lines a change removes, from 1, as the engine writes them (`2,5`). */
  removed?: string
  /** Folded to sixteen lines' height until the reader opens it, when it is longer. */
  collapsible?: boolean
  /** The block's words, each in place of the default's. */
  words?: Words
  sx?: Sx
}

export function CodeBlock({
  html,
  source,
  lang,
  file,
  title,
  variant,
  pairHtml,
  pairSource,
  removed,
  collapsible = false,
  words,
  sx,
}: CodeBlockProps) {
  const [open, setOpen] = useState(false)
  const said = { ...WORDS, ...words }

  if (variant === "pair" && pairHtml !== undefined && pairSource !== undefined)
    return (
      <div
        sx={[
          codeBlock.pair,
          longestLine(source, pairSource) > HALF ? codeBlock.stacked : null,
          sx,
        ]}
      >
        <Side
          kind="do"
          html={html}
          source={source}
          lang={lang}
          words={words}
          paired
        />
        <Side
          kind="dont"
          html={pairHtml}
          source={pairSource}
          lang={lang}
          words={words}
          paired
        />
      </div>
    )
  if (variant === "do" || variant === "dont")
    return (
      <Side
        kind={variant}
        html={html}
        source={source}
        lang={lang}
        words={words}
        sx={sx}
      />
    )
  if (variant === "terminal") {
    const commands = commandsOf(source, lang)
    return (
      <figure sx={[codeBlock.root, sx]} data-variant="terminal">
        <figcaption sx={[codeBlock.header, codeBlock.bar]}>
          <span sx={codeBlock.lights} aria-hidden="true">
            <span sx={codeBlock.light} />
            <span sx={codeBlock.light} />
            <span sx={codeBlock.light} />
          </span>
          <TerminalMark />
          <span sx={codeBlock.label}>{file ?? title ?? said.terminal}</span>
          {/* What a session only printed has nothing to take. */}
          {commands ? (
            <CopyButton source={commands} words={words} sx={codeBlock.end} />
          ) : null}
        </figcaption>
        <div sx={codeBlock.panel}>
          <CodeSource
            html={html}
            lang={lang}
            source={source}
            numbered={false}
            sx={codeBlock.session}
          />
        </div>
      </figure>
    )
  }

  const after = withoutRemoved(source, removed)
  const folds = collapsible && lineCount(source) > FOLD_LINES
  const folded = folds && !open
  const toggle = () => setOpen((value) => !value)
  return (
    <figure sx={[codeBlock.root, sx]}>
      <figcaption sx={codeBlock.header}>
        <KindMark file={file !== undefined} lang={lang} />
        <span sx={codeBlock.label}>{file ?? title ?? lang.toUpperCase()}</span>
        {folds ? (
          <>
            <button
              type="button"
              sx={[codeBlock.toggle, codeBlock.end]}
              aria-expanded={open}
              onClick={toggle}
            >
              {open ? said.collapse : said.expand}
            </button>
            <span sx={codeBlock.rule} aria-hidden="true" />
          </>
        ) : null}
        {/* A block that only removes has nothing to take. */}
        {removed !== undefined && after === "" ? null : (
          <CopyButton
            source={after}
            words={words}
            sx={folds ? undefined : codeBlock.end}
          />
        )}
      </figcaption>
      <div sx={[codeBlock.panel, folded ? codeBlock.folded : null]}>
        <CodeSource html={html} lang={lang} source={source} />
        {folded ? (
          // For the pointer: the keyboard and a screen reader have the header's toggle.
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            sx={codeBlock.fade}
            onClick={toggle}
          >
            {said.expand}
          </button>
        ) : null}
      </div>
    </figure>
  )
}

/** One side of a rule: a tick and "Do", or a cross and "Don't", over its code. */
function Side({
  kind,
  html,
  source,
  lang,
  words,
  paired = false,
  sx,
}: {
  kind: "do" | "dont"
  html: string
  source: string
  lang: string
  words: Words | undefined
  paired?: boolean
  sx?: Sx | undefined
}): ReactNode {
  const said = { ...WORDS, ...words }
  return (
    <figure
      sx={[codeBlock.root, paired ? codeBlock.paired : null, sx]}
      data-variant={kind}
    >
      <figcaption sx={[codeBlock.header, codeBlock[kind]]}>
        {kind === "do" ? <Tick /> : <Cross />}
        <span sx={codeBlock.sideLabel}>{said[kind]}</span>
        <CopyButton source={source} words={words} sx={codeBlock.end} />
      </figcaption>
      <div sx={codeBlock.panel}>
        <CodeSource html={html} lang={lang} source={source} numbered={false} />
      </div>
    </figure>
  )
}

/** What a page's code is drawn as, for `DocsDocument`'s `components` beside the prose's. */
export const codeComponents: MarkdownComponents = { "md-code": CodeBlock }

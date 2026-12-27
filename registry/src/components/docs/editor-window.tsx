/**
 * An `editor` block (```` ```tsx editor ````): the code in an editor's window, its lines numbered,
 * with what the editor writes after a line where the Markdown notes it (`//: flex · gap 8` at a
 * line's end, which the engine takes out of the code as a hint). The copy button and a reader's
 * selection take the code alone. The window is the code block's own frame, so the two are one
 * family and follow the same edits.
 *
 * The engine does not mark an editor block's lines out, so they are cut here, each one whole.
 */
import { hintsByLine, markupLines } from "@kirana-docs/react/code"
import type { CodeHint } from "@kirana-docs/react/code"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"
import type { MarkdownComponents } from "@tanstack/markdown/react"

import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { CodeBlock, CopyButton } from "./code-block"
import type { CodeBlockProps } from "./code-block"
import { codeBlock } from "./code-block.styles"
import { editorWindow } from "./editor-window.styles"

export function EditorWindow({
  html,
  source,
  lang,
  file,
  title,
  hints,
  words,
  sx,
}: {
  /** The engine's markup for the code. */
  html: string
  /** The text a reader copies: the code, without its hints. */
  source: string
  lang: string
  /** The file the window has open, shown in its bar. */
  file?: string | undefined
  title?: string | undefined
  /** What the editor writes after a line: the engine's list, or that list as JSON. */
  hints?: string | readonly CodeHint[] | undefined
  /** The copy button's words, each in place of the default's. */
  words?: CodeBlockProps["words"]
  sx?: Sx | undefined
}) {
  const lines = markupLines(html)
  const after = hintsByLine(hints, lines.length)
  return (
    <figure sx={[codeBlock.root, sx]} data-variant="editor">
      <figcaption sx={[codeBlock.header, codeBlock.bar]}>
        <span sx={codeBlock.lights} aria-hidden="true">
          <span sx={codeBlock.light} />
          <span sx={codeBlock.light} />
          <span sx={codeBlock.light} />
        </span>
        <IconPlaceholder
          lucide="CodeIcon"
          tabler="IconCode"
          hugeicons="CodeIcon"
          phosphor="CodeIcon"
          remixicon="RiCodeLine"
          aria-hidden
          {...styleProps(codeBlock.icon)}
        />
        <span sx={codeBlock.label}>{file ?? title ?? lang.toUpperCase()}</span>
        <CopyButton source={source} words={words} sx={codeBlock.end} />
      </figcaption>
      <div sx={codeBlock.panel}>
        {/* Where the engine's stylesheet colours the code. */}
        <pre
          sx={editorWindow.pre}
          data-slot="code-block-source"
          data-lang={lang}
        >
          <code>
            {lines.map((line, index) => (
              <span key={index} sx={editorWindow.line}>
                <span sx={editorWindow.number} aria-hidden="true" />
                {/* An empty line keeps its height. */}
                <span dangerouslySetInnerHTML={{ __html: line || " " }} />
                {after[index] === undefined ? null : (
                  <span sx={editorWindow.hint}>{after[index]}</span>
                )}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </figure>
  )
}

/** A page's code block: an `editor` block as the window, every other as the code block draws it. */
function EditorCode({ hints, ...props }: CodeBlockProps & { hints?: string }) {
  if (props.variant !== "editor") return <CodeBlock {...props} />
  return (
    <EditorWindow
      html={props.html}
      source={props.source}
      lang={props.lang}
      file={props.file}
      title={props.title}
      hints={hints}
      words={props.words}
      sx={props.sx}
    />
  )
}

/**
 * What a page's code is drawn as where it has editor blocks: for `DocsDocument`'s `components`,
 * in place of the code block's own map.
 */
export const editorComponents: MarkdownComponents = { "md-code": EditorCode }

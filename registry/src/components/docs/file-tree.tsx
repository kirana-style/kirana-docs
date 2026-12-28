/**
 * `<!-- ::start:files -->` … `<!-- ::end:files -->` round a nested list: a tree of files. A name
 * that ends in `/`, or that has entries under it, is a folder, which folds; a bold name is the
 * entry the text is about; what follows the name is said of it (`- app.css: the styles`); `…` is
 * more files. A name Markdown reads as something else is written as inline code
 * (`` `__init__.py` ``).
 *
 * Folders start open. `<!-- ::start:files closed -->` starts them folded, but for the ones that
 * hold the entry the text is about.
 *
 * It is a list whose folders are the browser's own disclosures, so it folds from the keyboard and
 * without the page's scripts. It is not a `tree` to a screen reader, which would then expect that
 * role's keys.
 */
import type { ReactNode } from "react"
import type { Directives } from "@kirana-docs/react/document"
import { useFiles } from "@kirana-docs/react/lists"
import type { FileEntry } from "@kirana-docs/react/lists"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { visuallyHidden } from "@/components/ui/visually-hidden.styles"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { fileTree } from "./file-tree.styles"

/** The tree's words, for a site in another language. */
const WORDS = { more: "More files" }
type Words = typeof WORDS

const icon = { "aria-hidden": true, ...styleProps(fileTree.icon) } as const

/** An entry's mark, its name and what is said of it. */
function Label({ entry, words }: { entry: FileEntry; words: Words }) {
  if (entry.kind === "more")
    return (
      <span sx={fileTree.more}>
        <span aria-hidden="true">…</span>
        <span sx={visuallyHidden}>{words.more}</span>
      </span>
    )
  return (
    <>
      {entry.kind === "folder" ? (
        <IconPlaceholder
          lucide="FolderIcon"
          tabler="IconFolder"
          hugeicons="FolderIcon"
          phosphor="FolderIcon"
          remixicon="RiFolderLine"
          {...icon}
        />
      ) : (
        <IconPlaceholder
          lucide="FileIcon"
          tabler="IconFile"
          hugeicons="File01Icon"
          phosphor="FileIcon"
          remixicon="RiFileLine"
          {...icon}
        />
      )}
      <span sx={fileTree.text}>
        {entry.marked ? (
          <strong sx={fileTree.name}>{entry.name}</strong>
        ) : (
          <span sx={fileTree.name}>{entry.name}</span>
        )}
        {entry.note.length > 0 ? (
          <span sx={[fileTree.note, entry.marked ? fileTree.noteMarked : null]}>
            {entry.note}
          </span>
        ) : null}
      </span>
    </>
  )
}

function Entries({
  entries,
  closed,
  words,
  sx,
}: {
  entries: readonly FileEntry[]
  closed: boolean
  words: Words
  sx?: Sx
}) {
  return (
    <ul role="list" sx={[fileTree.list, sx]}>
      {entries.map((entry, at) => {
        const row = [fileTree.row, entry.marked ? fileTree.marked : null]
        if (entry.entries.length === 0)
          return (
            <li key={at} sx={[row, fileTree.leaf]}>
              <Label entry={entry} words={words} />
            </li>
          )
        const inside = entry.entries.some((each) => each.leads)
        return (
          <li key={at}>
            <details open={!closed || inside} suppressHydrationWarning>
              <summary sx={[row, fileTree.folder]}>
                <IconPlaceholder
                  lucide="ChevronRightIcon"
                  tabler="IconChevronRight"
                  hugeicons="ArrowRight01Icon"
                  phosphor="CaretRightIcon"
                  remixicon="RiArrowRightSLine"
                  aria-hidden="true"
                  {...styleProps(fileTree.chevron)}
                />
                <Label entry={entry} words={words} />
              </summary>
              <Entries
                entries={entry.entries}
                closed={closed}
                words={words}
                sx={fileTree.branch}
              />
            </details>
          </li>
        )
      })}
    </ul>
  )
}

export function FileTree({
  closed,
  words,
  children,
  sx,
}: {
  /** Written, at any value: the folders start folded. */
  closed?: string
  /** The tree's words, each in place of the default's. */
  words?: Partial<Words>
  children?: ReactNode
  sx?: Sx
}) {
  const entries = useFiles(children)
  if (entries.length === 0) return null
  return (
    <div sx={[fileTree.root, sx]}>
      <Entries
        entries={entries}
        closed={closed !== undefined}
        words={{ ...WORDS, ...words }}
      />
    </div>
  )
}

/** The tree's directive, for `DocsDocument` beside the prose's. */
export const fileTreeDirectives: Directives = { files: FileTree }

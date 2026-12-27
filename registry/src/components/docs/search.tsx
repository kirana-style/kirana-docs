/**
 * What opens search: a field with its keys, or an icon button for a bar, and ⌘K from anywhere.
 * The dialog is a module of its own (`search-dialog.tsx`), loaded on the first open and fetched
 * ahead, with the index, when the pointer or the focus reaches what opens it.
 */
import { Suspense, lazy, useState } from "react"
import type { ReactNode } from "react"
import type { SearchHit } from "@kirana-docs/core/search"
import { useDocs } from "@kirana-docs/react/provider"
import { useSearchHotkey } from "@kirana-docs/react/search"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import type { SearchWords } from "./search-dialog"
import { search as styles } from "./search.styles"

const loadDialog = () => import("./search-dialog")
const SearchDialog = lazy(loadDialog)

export function Search({
  variant = "field",
  hotkey = true,
  label = "Search…",
  name = "Search documentation",
  words,
  lead,
  dialogSx,
  headingSx,
  sx,
}: {
  /** A field that says what it is for, or an icon button. */
  variant?: "field" | "icon"
  /** Whether this one answers ⌘K and Ctrl+K: for one search on a page. */
  hotkey?: boolean
  /** The field's words. */
  label?: string
  /** The icon button's name, read out and shown on hover. */
  name?: string
  /** The dialog's words, each in place of the default's. */
  words?: SearchWords
  /** What leads a hit's row in place of the drawing: a site's logo or mark for that page. */
  lead?: (hit: SearchHit) => ReactNode
  /** The dialog's own look, and a group's name in it: a site's rim and lettering. */
  dialogSx?: Sx
  headingSx?: Sx
  sx?: Sx
}) {
  const { loadSearch } = useDocs()
  const [open, setOpen] = useState(false)
  // Drawn from the first open on, so closing it keeps the dialog's own way out.
  const [opened, setOpened] = useState(false)
  const show = (next: boolean) => {
    if (next) setOpened(true)
    setOpen(next)
  }
  useSearchHotkey(() => show(!open), hotkey)

  const ahead = () => {
    void loadDialog()
    // Asked for again when search opens: a load that fails here is said there.
    loadSearch?.().catch(() => {})
  }
  const opens = {
    type: "button" as const,
    "aria-haspopup": "dialog" as const,
    onPointerEnter: ahead,
    onFocus: ahead,
    onClick: () => show(true),
  }

  return (
    <>
      {variant === "icon" ? (
        <button
          {...opens}
          aria-label={name}
          title={name}
          sx={[styles.iconButton, sx]}
        >
          <IconPlaceholder
            lucide="SearchIcon"
            tabler="IconSearch"
            hugeicons="SearchIcon"
            phosphor="MagnifyingGlassIcon"
            remixicon="RiSearchLine"
            aria-hidden="true"
            {...styleProps(styles.icon)}
          />
        </button>
      ) : (
        <button
          {...opens}
          aria-keyshortcuts="Meta+K Control+K"
          sx={[styles.field, sx]}
        >
          <IconPlaceholder
            lucide="SearchIcon"
            tabler="IconSearch"
            hugeicons="SearchIcon"
            phosphor="MagnifyingGlassIcon"
            remixicon="RiSearchLine"
            aria-hidden="true"
            {...styleProps(styles.fieldIcon)}
          />
          <span sx={styles.fieldText}>{label}</span>
          <KbdGroup aria-hidden="true">
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
        </button>
      )}
      {opened ? (
        <Suspense fallback={null}>
          <SearchDialog
            open={open}
            onOpenChange={show}
            words={words}
            lead={lead}
            dialogSx={dialogSx}
            headingSx={headingSx}
          />
        </Suspense>
      ) : null}
    </>
  )
}

/**
 * The search dialog: a command menu over the site's index, the hits grouped by section. A module
 * of its own, so a page loads it when a reader first opens search (`search.tsx` holds what opens
 * it). The query, the hits, the one Enter opens and how the index's load went are the behaviour
 * package's. The list is Kirana Primitives' command on every base a site has, so the arrow keys
 * and Enter are the same everywhere: its input part moves the highlight and opens a hit.
 */
import type { ReactNode } from "react"
import type { SearchHit } from "@kirana-docs/core/search"
import { useSearch } from "@kirana-docs/react/search"
import { Command } from "@kirana-ui/react/command"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { visuallyHidden } from "@/components/ui/visually-hidden.styles"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { search as styles } from "./search.styles"

const WORDS = {
  title: "Search the documentation",
  description: "Find a page or a section by what it says.",
  placeholder: "Search documentation…",
  input: "Search documentation",
  results: "Results",
  prompt: "Every page and section, by what it says.",
  none: (query: string) => `No results for “${query}”`,
  noneHint: "Try another word, or fewer of them.",
  loading: "Loading the index…",
  failed: "Search could not be loaded",
  failedHint: "Close it and open it again to try once more.",
  navigate: "to navigate",
  open: "to open",
  close: "to close",
}

/** The dialog's words, each in place of the default's. */
export type SearchWords = Partial<typeof WORDS>

function Glass({ size }: { size: "head" | "state" }) {
  return (
    <IconPlaceholder
      lucide="SearchIcon"
      tabler="IconSearch"
      hugeicons="SearchIcon"
      phosphor="MagnifyingGlassIcon"
      remixicon="RiSearchLine"
      aria-hidden="true"
      {...styleProps(size === "head" ? styles.headIcon : styles.stateDrawing)}
    />
  )
}

function State({
  icon,
  title,
  text,
}: {
  icon: ReactNode
  title: string
  text?: string
}) {
  return (
    <div sx={styles.state} role="status">
      <span sx={styles.stateIcon}>{icon}</span>
      <span sx={styles.stateTitle}>{title}</span>
      {text ? <span sx={styles.stateText}>{text}</span> : null}
    </div>
  )
}

export default function SearchDialog({
  open,
  onOpenChange,
  words,
  lead,
  dialogSx,
  headingSx,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  words?: SearchWords | undefined
  /** What leads a hit's row in place of the drawing: a site's logo or mark for that page. */
  lead?: ((hit: SearchHit) => ReactNode) | undefined
  /** The dialog's own look, and a group's name: a site's rim and lettering. */
  dialogSx?: Sx | undefined
  headingSx?: Sx | undefined
}) {
  const said = { ...WORDS, ...words }
  const {
    query,
    setQuery,
    groups,
    current,
    setCurrent,
    choose,
    loading,
    failed,
  } = useSearch(open)

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // It only ever asks to close, and the next opening starts over.
        onOpenChange(next)
        setQuery("")
      }}
    >
      <DialogContent showCloseButton={false} sx={[styles.dialog, dialogSx]}>
        {/* Its name and what it is for, read out and not shown, there while it is open. */}
        <DialogHeader sx={visuallyHidden}>
          <DialogTitle>{said.title}</DialogTitle>
          <DialogDescription>{said.description}</DialogDescription>
        </DialogHeader>
        <Command.Root
          filter={null}
          inputValue={query}
          onInputValueChange={(value) => setQuery(value)}
          highlightedValue={current}
          onHighlightedValueChange={(value) => setCurrent(value)}
          {...styleProps(styles.command)}
        >
          <label sx={styles.head}>
            <Glass size="head" />
            {/* No autoFocus: the dialog focuses its first field itself, and gives the focus
                back when it closes only to what had it before the dialog took it. */}
            <Command.Input
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder={said.placeholder}
              aria-label={said.input}
              {...styleProps(styles.input)}
            />
            <Kbd aria-hidden="true">Esc</Kbd>
          </label>
          <Command.List aria-label={said.results} {...styleProps(styles.list)}>
            {failed ? (
              <State
                icon={
                  <IconPlaceholder
                    lucide="TriangleAlertIcon"
                    tabler="IconAlertTriangle"
                    hugeicons="Alert02Icon"
                    phosphor="WarningIcon"
                    remixicon="RiErrorWarningLine"
                    aria-hidden="true"
                    {...styleProps(styles.stateDrawing)}
                  />
                }
                title={said.failed}
                text={said.failedHint}
              />
            ) : !query ? (
              <State
                icon={<Glass size="state" />}
                title={said.title}
                text={said.prompt}
              />
            ) : groups.length > 0 ? (
              groups.map((group) => (
                <Command.Group key={group.label}>
                  <Command.GroupHeading
                    {...styleProps(styles.heading, headingSx)}
                  >
                    {group.label}
                  </Command.GroupHeading>
                  {group.hits.map((hit) => (
                    <Command.Item
                      key={hit.record.id}
                      value={hit.record.id}
                      label={hit.record.heading ?? hit.record.page}
                      onSelect={() => {
                        onOpenChange(false)
                        choose(hit)
                      }}
                      {...styleProps(styles.item)}
                    >
                      <span sx={styles.lead} aria-hidden="true">
                        {lead?.(hit) ??
                          (hit.record.heading ? (
                            <IconPlaceholder
                              lucide="ListIcon"
                              tabler="IconListDetails"
                              hugeicons="TextAlignLeftIcon"
                              phosphor="ListIcon"
                              remixicon="RiListUnordered"
                              {...styleProps(styles.icon)}
                            />
                          ) : (
                            <IconPlaceholder
                              lucide="FileTextIcon"
                              tabler="IconFileText"
                              hugeicons="File02Icon"
                              phosphor="FileTextIcon"
                              remixicon="RiFileTextLine"
                              {...styleProps(styles.icon)}
                            />
                          ))}
                      </span>
                      <span sx={styles.text}>
                        <span sx={styles.title}>
                          {hit.record.page}
                          {hit.record.heading &&
                          hit.record.heading !== hit.record.page ? (
                            <span sx={styles.crumb}>
                              {" › "}
                              {hit.record.heading}
                            </span>
                          ) : null}
                        </span>
                        <span sx={styles.snippet}>{hit.snippet}</span>
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              ))
            ) : loading ? (
              <State icon={<Glass size="state" />} title={said.loading} />
            ) : (
              <State
                icon={<Glass size="state" />}
                title={said.none(query)}
                text={said.noneHint}
              />
            )}
          </Command.List>
          <div sx={styles.foot} aria-hidden="true">
            <span sx={styles.footItem}>
              <KbdGroup>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd>
              </KbdGroup>
              {said.navigate}
            </span>
            <span sx={styles.footItem}>
              <Kbd>↵</Kbd>
              {said.open}
            </span>
            <span sx={[styles.footItem, styles.fromSmall]}>
              <Kbd>Esc</Kbd>
              {said.close}
            </span>
          </div>
        </Command.Root>
      </DialogContent>
    </Dialog>
  )
}

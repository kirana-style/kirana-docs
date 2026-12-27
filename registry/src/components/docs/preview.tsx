/**
 * `<!-- ::preview item="button-demo" height="360" combinations="react/base,react/aria" -->`: an
 * item drawn live, in a frame on the page. The frame holds a page of the site's own that shows
 * the item alone (`previewSrc` of the component docs' provider), so the item is in its own
 * framework and design, whatever the docs are written in. With `combinations`, a picker over
 * the frame chooses the framework and base: the reader's choice for the whole site, which every
 * preview follows. `block="true"` shows a whole page as on a desktop; `wide="true"` gives the
 * frame the window's width, for an item whose breakpoints must read it; `caption` is a line
 * under the frame.
 *
 * Under the frame is the demo's code, as a project writes it, where the site serves it
 * (`demoCode`): its first lines under a button that shows all of it, scrolling in a room of its
 * own, with a link that opens the framed page alone. `code="false"` leaves it out, and a whole
 * page (`block`) has none.
 */
import { useState } from "react"
import {
  combinationName,
  groupCombinations,
  usePreview,
} from "@kirana-docs/react/components"
import type { Combination } from "@kirana-docs/react/components"
import { firstLines, useDemoCode } from "@kirana-docs/react/demo-code"
import type { Directives } from "@kirana-docs/react/document"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { CodeSource, CopyButton } from "./code-block"
import { preview } from "./preview.styles"

/** The preview's words, for a site in another language. */
const WORDS = {
  picker: "Framework and base",
  loading: "Loading the preview",
  /** The frame's name, for a screen reader. */
  frame: (item: string) => `Preview of ${item}`,
  missing: (item: string | undefined) =>
    item ? `No preview for ${item}.` : "No preview: the embed names no item.",
  code: "View code",
  hide: "Hide code",
  alone: "Open the preview alone, in a new tab",
  copy: "Copy code",
  copied: "Copied",
  notCopied: "Not copied",
}
type Words = Partial<typeof WORDS>

/** The frame's height where the embed gives none, in pixels. */
const HEIGHT = 360
/** The lines of a demo's code shown before a reader asks for all of it. */
const FOLDED_LINES = 3

const icon = { "aria-hidden": true, ...styleProps(preview.icon) } as const

/**
 * The picker of framework and base: each framework a group of its bases. Nothing with fewer than
 * two to choose among.
 */
export function CombinationPicker({
  available,
  current,
  onChoose,
  label = WORDS.picker,
  sx,
}: {
  available: readonly Combination[]
  current: Combination | undefined
  onChoose: (id: string) => void
  /** The picker's name, for a screen reader. */
  label?: string
  sx?: Sx
}) {
  if (available.length < 2 || !current) return null
  return (
    <Select
      items={available.map((combination) => ({
        value: combination.id,
        label: combinationName(combination),
      }))}
      value={current.id}
      onValueChange={(next) => onChoose(String(next))}
    >
      <SelectTrigger size="sm" aria-label={label} sx={sx}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start">
        {groupCombinations(available).map((group) => (
          <SelectGroup key={group.id}>
            <SelectLabel>{group.label}</SelectLabel>
            {group.combinations.map((combination) => (
              <SelectItem key={combination.id} value={combination.id}>
                {combination.base ?? combination.label}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  )
}

/**
 * The demo's code under its frame: three lines of it under a button, then all of it. The room
 * for the three lines is there before the code is, so nothing under it moves when it comes.
 * Nothing where the site serves no code, where it did not answer, or where the demo has none in
 * this combination.
 */
function DemoCode({
  item,
  combination,
  alone,
  said,
}: {
  item: string
  /** The combination the frame shows; the site's default where the embed names none. */
  combination: string | undefined
  /** The framed page's address, opened alone. */
  alone: string | undefined
  said: typeof WORDS
}) {
  const { status, files, highlight } = useDemoCode(item, combination)
  const [open, setOpen] = useState(false)
  // Once a reader has opened or closed it, the focus goes to the button that undoes that: the
  // one they pressed is gone.
  const [moved, setMoved] = useState(false)
  const [file] = files
  if (status !== "loading" && !file) return null
  const source = file?.source ?? ""
  const lang = file?.lang ?? "tsx"
  const toggle = () => {
    setOpen(!open)
    setMoved(true)
  }
  return (
    <div sx={preview.code} aria-busy={status === "loading"}>
      <div sx={open ? preview.all : preview.folded}>
        <CodeSource
          html={highlight(
            open ? source : firstLines(source, FOLDED_LINES),
            lang
          )}
          lang={lang}
          source={source}
          numbered={false}
        />
      </div>
      {open ? null : (
        <div sx={preview.fade}>
          <Button
            variant="outline"
            size="sm"
            disabled={status === "loading"}
            aria-expanded={false}
            autoFocus={moved}
            onClick={toggle}
          >
            {said.code}
          </Button>
        </div>
      )}
      <div sx={preview.actions}>
        {alone ? (
          <a
            href={alone}
            target="_blank"
            rel="noreferrer"
            aria-label={said.alone}
            title={said.alone}
            sx={preview.action}
          >
            <IconPlaceholder
              lucide="ExternalLinkIcon"
              tabler="IconExternalLink"
              hugeicons="LinkSquare02Icon"
              phosphor="ArrowSquareOutIcon"
              remixicon="RiExternalLinkLine"
              {...icon}
            />
          </a>
        ) : null}
        {open ? (
          <>
            <button
              type="button"
              aria-expanded
              aria-label={said.hide}
              title={said.hide}
              autoFocus
              sx={preview.action}
              onClick={toggle}
            >
              <IconPlaceholder
                lucide="ChevronUpIcon"
                tabler="IconChevronUp"
                hugeicons="ArrowUp01Icon"
                phosphor="CaretUpIcon"
                remixicon="RiArrowUpSLine"
                {...icon}
              />
            </button>
            <CopyButton
              source={source}
              words={{
                copy: said.copy,
                copied: said.copied,
                failed: said.notCopied,
              }}
            />
          </>
        ) : null}
      </div>
    </div>
  )
}

export function Preview({
  item,
  height,
  combinations,
  block,
  wide,
  code,
  caption,
  words,
  sx,
}: {
  /** The item's name, as the site's preview page takes it. */
  item?: string
  /** The frame's height in pixels. */
  height?: string
  /** The combinations the item has, by id and comma-separated: the picker's choices. */
  combinations?: string
  /** `true`: a whole page, shown as on a desktop. */
  block?: string
  /** `true`: the frame as wide as the window. */
  wide?: string
  /** `false`: no code under the frame. */
  code?: string
  caption?: string
  /** The preview's words, each in place of the default's. */
  words?: Words
  sx?: Sx
}) {
  const { served, src, loading, loaded, available, current, choose } =
    usePreview(item, combinations)
  const said = { ...WORDS, ...words }
  if (!item || !served)
    return <p sx={[preview.missing, sx]}>{said.missing(item)}</p>

  const isBlock = block === "true"
  const isWide = wide === "true" && !isBlock
  const tall = `${Number(height) || HEIGHT}px`
  return (
    <figure sx={[preview.root, sx]}>
      <CombinationPicker
        available={available}
        current={current}
        onChoose={choose}
        label={said.picker}
        sx={preview.picker}
      />
      <div sx={preview.box}>
        <div
          sx={[
            preview.stage,
            isBlock ? preview.blockStage : null,
            isWide ? preview.wideStage : null,
          ]}
          // A block's height is its box's, by its proportion.
          style={isBlock ? undefined : { height: tall }}
          aria-busy={loading}
        >
          {loading ? (
            <span role="status" sx={preview.loading}>
              {said.loading}
            </span>
          ) : null}
          {/* No frame on a page made ahead: its first address is then its final one. */}
          {src === undefined ? null : (
            <iframe
              // A new frame for a new address: moving one frame on would be a step in the
              // reader's history, and Back would undo the choice before it left the page.
              key={src}
              title={said.frame(item)}
              src={src}
              loading="lazy"
              onLoad={loaded}
              style={isBlock || isWide ? undefined : { height: tall }}
              sx={[
                preview.frame,
                isBlock ? preview.blockFrame : null,
                isWide ? preview.wideFrame : null,
              ]}
            />
          )}
        </div>
        {code === "false" || isBlock ? null : (
          <DemoCode
            item={item}
            combination={current?.id}
            alone={src}
            said={said}
          />
        )}
      </div>
      {caption ? <figcaption sx={preview.caption}>{caption}</figcaption> : null}
    </figure>
  )
}

/** The preview's directive, for `DocsDocument` beside the prose's. */
export const previewDirectives: Directives = { preview: Preview }

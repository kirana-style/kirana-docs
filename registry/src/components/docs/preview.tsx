/**
 * `<!-- ::preview item="button-demo" height="360" combinations="react/base,react/aria" -->`: an
 * item drawn live, in a frame on the page. The frame holds a page of the site's own that shows
 * the item alone (`previewSrc` of the component docs' provider), so the item is in its own
 * framework and design, whatever the docs are written in. With `combinations`, a picker over
 * the frame chooses the framework and base: the reader's choice for the whole site, which every
 * preview follows. `block="true"` shows a whole page as on a desktop; `wide="true"` gives the
 * frame the window's width, for an item whose breakpoints must read it; `caption` is a line
 * under the frame.
 */
import {
  combinationName,
  groupCombinations,
  usePreview,
} from "@kirana-docs/react/components"
import type { Combination } from "@kirana-docs/react/components"
import type { Directives } from "@kirana-docs/react/document"
import type { Sx } from "@kirana-style/core"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { preview } from "./preview.styles"

/** The preview's words, for a site in another language. */
const WORDS = {
  picker: "Framework and base",
  loading: "Loading the preview",
  /** The frame's name, for a screen reader. */
  frame: (item: string) => `Preview of ${item}`,
  missing: (item: string | undefined) =>
    item ? `No preview for ${item}.` : "No preview: the embed names no item.",
}
type Words = Partial<typeof WORDS>

/** The frame's height where the embed gives none, in pixels. */
const HEIGHT = 360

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

export function Preview({
  item,
  height,
  combinations,
  block,
  wide,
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
      </div>
      {caption ? <figcaption sx={preview.caption}>{caption}</figcaption> : null}
    </figure>
  )
}

/** The preview's directive, for `DocsDocument` beside the prose's. */
export const previewDirectives: Directives = { preview: Preview }

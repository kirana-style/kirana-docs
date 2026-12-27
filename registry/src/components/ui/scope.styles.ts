import { relation } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import { radius } from "@/lib/kirana/tokens"

const { vega, lyra, maia, mira, luma, rhea, sera } = axes.style

/** A tooltip's content, read by a Kbd inside it (`in-data-[slot=tooltip-content]:`). */
export const tooltipScope = relation("tooltip-content", { optional: true })

/** An InputGroup, read by what sits inside it (`in-data-[slot=input-group]:`). */
export const inputGroupScope = relation("input-group", { optional: true })

/** An InputGroup's addon, read by a Kbd inside it. */
export const inputGroupAddonScope = relation("input-group-addon", {
  optional: true,
})

/** A dropdown menu's content, read by an Item inside it (`in-data-[slot=dropdown-menu-content]:`). */
export const dropdownMenuScope = relation("dropdown-menu-content", {
  optional: true,
})

/** A Message, read by its parts and by a Bubble inside it (`group/message`). */
export const messageScope = relation("message", { optional: true })

/** Inside a tooltip's content. */
export const IN_TOOLTIP = tooltipScope.within()

/** Inside an InputGroup. */
export const IN_INPUT_GROUP = inputGroupScope.within()

/** Inside an InputGroup's addon, and as its own child (`[&>kbd]:`). */
export const IN_ADDON = inputGroupAddonScope.within()
export const CHILD_OF_ADDON = inputGroupAddonScope.parent()

export const IN_BUTTON_GROUP = ':is([data-slot="button-group"] *)'

/** A ButtonGroup's own child (`*:`, `[&>…]:`). */
export const BUTTON_GROUP_CHILD = ':is([data-slot="button-group"] > *)'

/** A child of a ButtonGroup that holds an outline part (`has-[>[data-variant=outline]]:*:`). */
export const IN_OUTLINE_BUTTON_GROUP =
  ':is([data-slot="button-group"]:has(> [data-variant="outline"]) > *)'

const ROW = '[data-slot="button-group"]:not([data-orientation="vertical"])'
const COLUMN = '[data-slot="button-group"][data-orientation="vertical"]'

const ARK_SELECT = '[data-scope="select"][data-part="root"]'
const CHILD = `:is([data-slot], ${ARK_SELECT})`

const IN_ROW = `:is(${ROW} > ${CHILD})`
const ROW_LATER = `:is(${ROW} > ${CHILD} ~ ${CHILD})`
const COLUMN_PART = `:is(${COLUMN} > ${CHILD})`
const COLUMN_LATER = `:is(${COLUMN} > ${CHILD} ~ ${CHILD})`
const LAST = `:not(:has(~ ${CHILD}))`

const ARK_TRIGGER = (group: string, root = "") =>
  `:is(${group} > ${ARK_SELECT}${root} > [data-slot="select-trigger"])`
const ARK_IN_ROW = ARK_TRIGGER(ROW)
const ARK_ROW_LATER = `:is(${ROW} > ${CHILD} ~ ${ARK_SELECT} > [data-slot="select-trigger"])`
const ARK_COLUMN_PART = ARK_TRIGGER(COLUMN)
const ARK_COLUMN_LATER = `:is(${COLUMN} > ${CHILD} ~ ${ARK_SELECT} > [data-slot="select-trigger"])`
const ARK_ROW_LAST = ARK_TRIGGER(ROW, LAST)
const ARK_COLUMN_LAST = ARK_TRIGGER(COLUMN, LAST)

const ROW_SELECT_TRIGGER = `:is(${ROW} > [data-slot="select"] > [data-slot="select-trigger"])`

const PART = "[data-slot]"

const END = {
  base: radius.lg,
  [vega]: radius.md,
  [lyra]: "0",
  [maia]: radius["4xl"],
  [mira]: radius.md,
  [luma]: radius["4xl"],
  [rhea]: radius["2xl"],
  [sera]: "0",
}

/**
 * A part of a ButtonGroup, joined to its neighbours: square where they meet, the outer corners the
 * group's, one border between two parts, and a focused part above the others. Each condition sits
 * under `IN_BUTTON_GROUP` and `PART` too, so it outranks a part's own corners inside a group.
 * A part that is not positioned already sets `FOCUSED_IN_BUTTON_GROUP` too, for its `z-index`.
 */
export const joinedInButtonGroup = {
  zIndex: { [IN_BUTTON_GROUP]: { ":focus-visible": 10 } },
  borderStartStartRadius: {
    [IN_BUTTON_GROUP]: {
      [PART]: {
        [ROW_LATER]: "0",
        [COLUMN_LATER]: "0",
        [ARK_ROW_LATER]: "0",
        [ARK_COLUMN_LATER]: "0",
      },
    },
  },
  borderStartEndRadius: {
    [IN_BUTTON_GROUP]: {
      [PART]: {
        [IN_ROW]: { base: "0", [LAST]: END },
        [COLUMN_LATER]: "0",
        [ROW_SELECT_TRIGGER]: "0",
        [ARK_IN_ROW]: { base: "0", [ARK_ROW_LAST]: END },
        [ARK_COLUMN_LATER]: "0",
      },
    },
  },
  borderEndStartRadius: {
    [IN_BUTTON_GROUP]: {
      [PART]: {
        [ROW_LATER]: "0",
        [COLUMN_PART]: { base: "0", [LAST]: END },
        [ARK_ROW_LATER]: "0",
        [ARK_COLUMN_PART]: { base: "0", [ARK_COLUMN_LAST]: END },
      },
    },
  },
  borderEndEndRadius: {
    [IN_BUTTON_GROUP]: {
      [PART]: {
        [IN_ROW]: { base: "0", [LAST]: END },
        [COLUMN_PART]: { base: "0", [LAST]: END },
        [ROW_SELECT_TRIGGER]: "0",
        [ARK_IN_ROW]: { base: "0", [ARK_ROW_LAST]: END },
        [ARK_COLUMN_PART]: { base: "0", [ARK_COLUMN_LAST]: END },
      },
    },
  },
  borderInlineStartWidth: {
    [IN_BUTTON_GROUP]: { [ROW_LATER]: "0", [ARK_ROW_LATER]: "0" },
  },
  borderTopWidth: {
    [IN_BUTTON_GROUP]: { [COLUMN_LATER]: "0", [ARK_COLUMN_LATER]: "0" },
  },
} as const

/** `*:focus-visible:relative`, for a part not positioned already. */
export const FOCUSED_IN_BUTTON_GROUP = {
  position: { [IN_BUTTON_GROUP]: { ":focus-visible": "relative" } },
} as const

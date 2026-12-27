import { css, relation, select as target } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import { ctx } from "@/lib/kirana/context"
import {
  duration,
  fontSize,
  fontWeight,
  leading,
  letterSpacing,
  lineHeight,
  space,
  zIndex,
} from "@/lib/kirana/scales"
import { placeholder, presence, scrollArrow, when } from "@/lib/kirana/states"
import { alpha, radius, surface, theme } from "@/lib/kirana/tokens"
import { ANCHOR_WIDTH } from "./overlay.styles"
import {
  GROUP_MD,
  controlIcons,
  controlShadow,
  controlTransition,
  laterRings,
} from "./control"
import { fillInField } from "./field-scope.styles"
import { INSET } from "./menu.styles"

import {
  IN_OUTLINE_BUTTON_GROUP,
  FOCUSED_IN_BUTTON_GROUP,
  joinedInButtonGroup,
} from "./scope.styles"

const ARK_IN_VERTICAL =
  ':is([data-slot="field"][data-orientation="vertical"] > [data-scope="select"] > *)'
const ARK_IN_RESPONSIVE =
  ':is([data-slot="field"][data-orientation="responsive"] > [data-scope="select"] > *)'

const { nova, vega, lyra, maia, mira, luma, rhea, sera } = axes.style

export const selectList = relation("select-list")

/** The popup, read by the rows of one laid over its trigger (`alignItemWithTrigger`). */
export const selectContent = relation("select-content")

const SMALL = '[data-size="sm"]'

const OWN_ROWS = ':has(> [data-slot="select-item"])'

const GROUP_PADDING = {
  [nova]: space[1],
  [vega]: space[1],
  [maia]: space[1],
  [mira]: space[1],
  [luma]: space["1.5"],
  [rhea]: space[1],
  [sera]: space["1.5"],
}

const ALIGNED_START = {
  [selectContent.within('[data-align-trigger="true"]')]: {
    base: `calc(1px + ${space["2.5"]} - ${space[1]})`,
    [vega]: `calc(1px + ${space["2.5"]} - ${space[1]})`,
    [lyra]: `calc(1px + ${space["2.5"]})`,
    [maia]: `calc(1px + ${space[3]} - ${space[1]})`,
    [mira]: `calc(1px + ${space[2]} - ${space[1]})`,
    [luma]: `calc(1px + ${space[3]} - ${space["1.5"]})`,
    [rhea]: `calc(1px + ${space[3]} - ${space[1]})`,
    [sera]: space[3],
    "[data-inset]": INSET,
  },
}

export const select = {
  rootArk: css({ display: "contents" }),
  triggerArk: css({
    width: {
      [ARK_IN_VERTICAL]: "100%",
      [ARK_IN_RESPONSIVE]: { base: "100%", [GROUP_MD]: "auto" },
    },
  }),

  trigger: css({
    display: "flex",
    width: fillInField,
    alignItems: "center",
    justifyContent: "space-between",
    gap: space["1.5"],
    whiteSpace: "nowrap",
    outlineStyle: "none",
    userSelect: { [nova]: "none", [lyra]: "none" },
    cursor: { ":disabled": "not-allowed" },
    opacity: { ":disabled": 0.5 },
    ...controlIcons,
    [ctx.iconSize]: { base: "1rem", [mira]: "0.875rem", [sera]: "0.875rem" },
    ...controlTransition,
    transitionProperty: {
      base: "color, background-color, border-color",
      [vega]: "color, box-shadow",
      [luma]: "color, box-shadow, background-color",
      [rhea]: "color, box-shadow",
      [sera]: "color, border-color",
    },
    transitionDuration: { base: duration[150], [rhea]: duration[200] },

    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: {
      base: theme.input,
      ":focus-visible": theme.ring,
      '[aria-invalid="true"]': surface.borderInvalid,
      [luma]: {
        base: "transparent",
        [IN_OUTLINE_BUTTON_GROUP]: {
          base: theme.border,
          ":focus-visible": theme.ring,
        },
        ":focus-visible": theme.ring,
        '[aria-invalid="true"]': surface.borderInvalid,
      },
      [rhea]: {
        base: "transparent",
        [IN_OUTLINE_BUTTON_GROUP]: {
          base: theme.border,
          ":focus-visible": theme.ring,
        },
        ":focus-visible": theme.ring,
        '[aria-invalid="true"]': surface.borderInvalid,
      },
      [sera]: {
        base: "transparent",
        [IN_OUTLINE_BUTTON_GROUP]: {
          base: theme.border,
          ":focus-visible": theme.ring,
        },
        ":focus-visible": "transparent",
        '[aria-invalid="true"]': "transparent",
      },
    },
    borderBottomColor: {
      [sera]: {
        base: theme.input,
        ":focus-visible": theme.ring,
        '[aria-invalid="true"]': surface.borderInvalid,
      },
    },
    boxShadow: controlShadow(
      alpha.ring50,
      surface.ringInvalid,
      laterRings(alpha.ring30, { sera: "none" }),
      laterRings(surface.ringInvalid, { sera: "none" })
    ),
    backgroundColor: {
      base: surface.control,
      ":hover": surface.controlHover,
      [maia]: {
        base: alpha.input30,
        ":hover": `light-dark(${alpha.input30}, ${alpha.input50})`,
      },
      [mira]: {
        base: surface.controlSoft,
        ":hover": `light-dark(${alpha.input20}, ${alpha.input50})`,
      },
      [luma]: { base: alpha.input50, ":hover": alpha.input50 },
      [rhea]: { base: alpha.input50, ":hover": alpha.input50 },
      [sera]: { base: "transparent", ":hover": "transparent" },
    },
    color: { ...when(placeholder.trigger, theme.mutedForeground) },
    paddingBlock: { base: space[2], [mira]: space["1.5"] },
    paddingInlineStart: {
      base: space["2.5"],
      [maia]: space[3],
      [mira]: space[2],
      [luma]: space[3],
      [rhea]: space[3],
      [sera]: { base: "0", [IN_OUTLINE_BUTTON_GROUP]: space["2.5"] },
    },
    paddingInlineEnd: {
      base: space[2],
      [maia]: space[3],
      [mira]: space[2],
      [luma]: space[3],
      [rhea]: space[3],
      [sera]: { base: "0", [IN_OUTLINE_BUTTON_GROUP]: space["2.5"] },
    },
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: lineHeight.xs,
      [mira]: leading.relaxed,
    },

    height: {
      base: space[8],
      [vega]: space[9],
      [maia]: space[9],
      [mira]: space[7],
      [luma]: space[9],
      [sera]: space[10],
      [SMALL]: {
        base: space[7],
        [vega]: space[8],
        [maia]: space[8],
        [mira]: space[6],
        [luma]: space[8],
        [sera]: space[9],
      },
    },
    borderRadius: {
      base: radius.lg,
      [vega]: radius.md,
      [lyra]: "0",
      [maia]: radius["4xl"],
      [mira]: radius.md,
      [luma]: radius["3xl"],
      [rhea]: radius["2xl"],
      [sera]: "0",
      [SMALL]: {
        base: `min(${radius.md}, 10px)`,
        [vega]: radius.md,
        [lyra]: "0",
        [maia]: radius["4xl"],
        [mira]: radius.md,
        [luma]: radius["3xl"],
        [rhea]: radius["2xl"],
        [sera]: "0",
      },
    },
    ...joinedInButtonGroup,
    ...FOCUSED_IN_BUTTON_GROUP,
  }),

  root: css({ width: fillInField }),
  separator: css({ pointerEvents: "none" }),
  triggerFill: css({ width: "100%" }),

  triggerIcon: css({
    pointerEvents: "none",
    flexShrink: 0,
    color: theme.mutedForeground,
  }),

  value: css({
    display: "flex",
    flex: 1,
    alignItems: "center",
    gap: space["1.5"],
    textAlign: "start",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    color: { ...when(placeholder.value, theme.mutedForeground) },
  }),

  content: css(selectContent.anchor, {
    position: "relative",
    isolation: "isolate",
    width: ANCHOR_WIDTH,
    minWidth: { base: space[36], [mira]: space[32] },
    transitionProperty: { '[data-align-trigger="true"]': "none" },
    animationName: {
      '[data-align-trigger="true"]': {
        ...when(presence.open, "none"),
        ...when(presence.closed, "none"),
      },
    },
  }),

  popover: css({ overflowY: "hidden" }),

  list: css(selectList.anchor, {
    maxHeight: "inherit",
    overflowX: "hidden",
    overflowY: "auto",
    padding: { base: 0, [OWN_ROWS]: GROUP_PADDING },
    outlineStyle: "none",
  }),

  group: css({
    scrollMarginBlock: space[1],
    padding: GROUP_PADDING,
  }),

  label: css({ paddingInlineStart: ALIGNED_START }),

  item: css({
    width: "100%",
    paddingInlineStart: ALIGNED_START,
    paddingInlineEnd: { [mira]: space[2] },
    paddingBlock: { [mira]: space[1] },
    lineHeight: { [mira]: leading.relaxed, [sera]: lineHeight.sm },
    fontSize: { [sera]: fontSize.sm },
    fontWeight: { [sera]: fontWeight.normal },
    textTransform: { [sera]: "none" },
    letterSpacing: { [sera]: letterSpacing.normal },
    [target.child("span:last-child")]: {
      display: "flex",
      alignItems: "center",
      gap: space[2],
    },
  }),

  itemText: css({
    display: "flex",
    flex: 1,
    flexShrink: 0,
    gap: space[2],
    whiteSpace: "nowrap",
  }),

  indicator: css({
    width: {
      [nova]: space[4],
      [vega]: space[4],
      [lyra]: space[4],
      [maia]: space[4],
      [luma]: space[4],
      [rhea]: space[4],
      [sera]: space[4],
    },
    height: {
      [nova]: space[4],
      [vega]: space[4],
      [lyra]: space[4],
      [maia]: space[4],
      [luma]: space[4],
      [rhea]: space[4],
      [sera]: space[4],
    },
  }),

  scrollButton: css({
    position: "absolute",
    zIndex: zIndex.raised,
    display: { base: "flex", ...when(scrollArrow.hidden, "none") },
    width: "100%",
    cursor: "default",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.popover,
    paddingBlock: space[1],
    ...controlIcons,
    [ctx.iconSize]: { base: "1rem", [mira]: "0.875rem", [sera]: "0.875rem" },
  }),
  scrollUp: css({ top: 0 }),
  scrollDown: css({ bottom: 0 }),
  scrollButtonPlace: css({ display: "contents" }),

  inputWrapper: css({
    paddingInline: space[1],
    paddingTop: space[1],
    paddingBottom: "0",
  }),
  input: css({ "::-webkit-search-cancel-button": { display: "none" } }),
  inputIcon: css({ flexShrink: 0, opacity: 0.5 }),

  empty: css({
    display: { base: "none", [selectList.within("[data-empty]")]: "flex" },
    width: "100%",
    justifyContent: "center",
    paddingBlock: space[2],
    textAlign: "center",
    color: theme.mutedForeground,
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: lineHeight.xs,
      [mira]: leading.relaxed,
    },
  }),
}

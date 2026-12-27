import * as Aria from "@kirana-style/states/react-aria"
import { css, relation, select } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import {
  duration,
  easing,
  fontSize,
  fontWeight,
  letterSpacing,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, theme } from "@/lib/kirana/tokens"

const { lyra, maia, mira, luma, sera } = axes.style

/** A table's body, read by its rows (the last loses its edge). */
export const tableBody = relation("table-body")
/** A table's footer, read by its rows (the last loses its edge). */
export const tableFooter = relation("table-footer")

const HOLDS_CHECKBOX = ':has([role="checkbox"], [data-slot="checkbox"])'

const edge = {
  borderBottomWidth: "1px",
  borderBottomColor: theme.border,
}

const cellPadding = {
  paddingInlineStart: {
    base: space[2],
    [maia]: space[3],
    [luma]: space[3],
    [sera]: space[3],
  },
  paddingInlineEnd: {
    base: space[2],
    [maia]: space[3],
    [luma]: space[3],
    [sera]: space[3],
    [HOLDS_CHECKBOX]: "0",
  },
}

export const table = {
  container: css({
    position: "relative",
    width: "100%",
    overflowX: "auto",
  }),

  root: css({
    width: "100%",
    captionSide: "bottom",
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: lineHeight.xs,
      [mira]: lineHeight.xs,
    },
  }),

  header: css({ [select.descendant("tr")]: edge }),

  body: css(tableBody.anchor, {
    height: { [Aria.TableBody.empty]: space[24] },
    textAlign: { [Aria.TableBody.empty]: "center" },
  }),

  footer: css(tableFooter.anchor, {
    backgroundColor: alpha.muted50,
    borderTopWidth: "1px",
    borderTopColor: theme.border,
    fontWeight: fontWeight.medium,
  }),

  row: css({
    ...edge,
    borderBottomWidth: {
      base: "1px",
      [tableBody.within()]: { ":last-child": "0" },
      [tableFooter.parent()]: { ":last-child": "0" },
    },
    backgroundColor: {
      ":hover": alpha.muted50,
      ':has([aria-expanded="true"])': alpha.muted50,
      '[data-state="selected"]': theme.muted,
      [Aria.Row.selected]: theme.muted,
    },
    transitionProperty: "color, background-color, border-color",
    transitionDuration: duration[150],
    transitionTimingFunction: easing.inOut,
  }),

  head: css({
    ...cellPadding,
    height: {
      base: space[10],
      [maia]: space[12],
      [luma]: space[12],
      [sera]: space[12],
    },
    textAlign: "start",
    verticalAlign: "middle",
    fontWeight: fontWeight.medium,
    whiteSpace: "nowrap",
    color: { base: theme.foreground, [sera]: theme.mutedForeground },
    fontSize: { [sera]: fontSize.xs },
    lineHeight: { [sera]: lineHeight.xs },
    textTransform: { [sera]: "uppercase" },
    letterSpacing: { [sera]: letterSpacing.wider },
  }),

  cell: css({
    ...cellPadding,
    paddingBlock: {
      base: space[2],
      [maia]: space[3],
      [luma]: space[3],
      [sera]: space[3],
    },
    verticalAlign: "middle",
    whiteSpace: "nowrap",
  }),

  caption: css({
    marginTop: space[4],
    color: theme.mutedForeground,
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: lineHeight.xs,
      [mira]: lineHeight.xs,
    },
  }),

  figcaption: css({ textAlign: "center" }),
}

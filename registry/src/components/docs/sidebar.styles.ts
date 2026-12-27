import { css } from "@kirana-style/core"

import {
  duration,
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, radius, theme } from "@/lib/kirana/tokens"

const REDUCED = "@media (prefers-reduced-motion: reduce)"
const COARSE = "@media (pointer: coarse)"

export const sidebar = {
  // A column: what leads it, the list taking what is left and scrolling, then the site's foot.
  root: css({
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    height: "100%",
  }),
  head: css({ padding: space[3], paddingBlockEnd: space[2] }),
  header: css({ padding: space[3], paddingBlockEnd: 0 }),
  footer: css({ padding: space[3] }),

  // The filter: a plain field that narrows the list under it.
  filter: css({
    display: "flex",
    alignItems: "center",
    gap: space[2],
    height: space[9],
    minHeight: { [COARSE]: "2.75rem" },
    paddingInline: space["2.5"],
    borderRadius: radius.lg,
    backgroundColor: theme.muted,
    color: theme.mutedForeground,
    boxShadow: { base: "none", ":focus-within": `0 0 0 2px ${theme.ring}` },
    transitionProperty: "box-shadow",
    transitionDuration: duration[150],
  }),
  filterIcon: css({ flexShrink: 0, width: "0.875rem", height: "0.875rem" }),
  // The field's ring is drawn round the whole filter, above.
  filterInput: css({
    flex: "1",
    minWidth: 0,
    height: "100%",
    borderWidth: 0,
    backgroundColor: "transparent",
    fontFamily: "inherit",
    fontSize: fontSize.sm,
    color: theme.foreground,
    outlineStyle: "none",
    "::placeholder": { color: theme.mutedForeground },
  }),
  clear: css({
    position: "relative",
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
    width: space[6],
    height: space[6],
    borderWidth: 0,
    borderRadius: radius.md,
    backgroundColor: { base: "transparent", ":hover": alpha.muted50 },
    color: theme.mutedForeground,
    cursor: "pointer",
    // 24 px to look at, 44 px for a finger.
    "::after": { content: '""', position: "absolute", inset: "-0.625rem" },
  }),
  clearIcon: css({ width: "0.75rem", height: "0.75rem" }),
  count: css({
    margin: 0,
    paddingInline: space[3],
    paddingBlockStart: space[3],
    paddingBlockEnd: space[1],
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: theme.mutedForeground,
  }),
  trail: css({
    display: "block",
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.normal,
    color: theme.mutedForeground,
  }),
  // The words that found a page, in its title.
  match: css({
    borderRadius: `calc(${radius.sm} / 2)`,
    backgroundColor: alpha.primary20,
    color: "inherit",
  }),
  empty: css({
    display: "grid",
    gap: space[1],
    margin: 0,
    paddingInline: space[3],
    paddingBlock: space[8],
    textAlign: "center",
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.mutedForeground,
  }),
  emptyTitle: css({ fontWeight: fontWeight.medium, color: theme.foreground }),

  scroller: css({
    flex: "1",
    minHeight: 0,
    overflowY: "auto",
    overscrollBehavior: "contain",
    paddingInline: space[3],
    paddingBlockEnd: space[10],
    scrollbarWidth: "thin",
  }),
  // The plate's containing block: `useRowPlate` moves the plate down from this list's top.
  list: css({ position: "relative" }),
  // A quiet plate behind the page a reader is on, which slides under the pointer. It slides
  // only once it has been drawn somewhere (`data-placed`), and takes no pointer of its own.
  plate: css({
    position: "absolute",
    insetBlockStart: 0,
    insetInline: 0,
    borderRadius: radius.md,
    backgroundColor: theme.muted,
    pointerEvents: "none",
    opacity: { base: 0, "[data-shown]": 1 },
    transitionProperty: {
      base: "opacity",
      "[data-placed]": "translate, height, opacity",
    },
    transitionDuration: { base: "250ms", [REDUCED]: "0s" },
    transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
  }),
  group: css({ display: "grid", paddingBlockStart: space[6] }),
  // A section's name: read apart from the pages under it, without leading the column.
  label: css({
    paddingInline: space[3],
    paddingBlockEnd: space[2],
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.medium,
    color: theme.mutedForeground,
  }),
  // Over the plate, which is drawn first.
  row: css({
    position: "relative",
    display: "flex",
    alignItems: "center",
    gap: space[2],
    width: "100%",
    minHeight: { base: space[8], [COARSE]: "2.75rem" },
    borderWidth: 0,
    borderRadius: radius.md,
    backgroundColor: "transparent",
    paddingInline: space[3],
    // Only a row of two lines, a filter's result, is tall enough to feel this.
    paddingBlock: space["1.5"],
    fontFamily: "inherit",
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.normal,
    textAlign: "start",
    textDecorationLine: "none",
    cursor: "pointer",
    color: {
      base: theme.mutedForeground,
      ":hover": theme.foreground,
      '[aria-current="page"]': theme.foreground,
    },
    transitionProperty: "color",
    transitionDuration: duration[150],
  }),
  // The page a reader is on, marked before its name.
  mark: css({
    flexShrink: 0,
    width: "0.5rem",
    height: "0.5rem",
    borderRadius: `calc(${radius.sm} / 2)`,
    backgroundColor: theme.primary,
  }),
  rowLabel: css({ flex: "1", minWidth: 0 }),
  // A page that is new: a ring after its name, said in a word to a screen reader. A ring, so
  // it is not taken for the mark of the page a reader is on.
  fresh: css({
    display: "inline-block",
    width: space[2],
    height: space[2],
    marginInlineStart: space[2],
    verticalAlign: "middle",
    borderRadius: radius.full,
    boxShadow: `inset 0 0 0 2px ${theme.primary}`,
  }),
  // What a reference page documents: a quiet tag at the row's end.
  kind: css({
    flexShrink: 0,
    borderRadius: radius.sm,
    boxShadow: `inset 0 0 0 1px ${theme.border}`,
    paddingInline: "0.3rem",
    fontFamily: fontFamily.mono,
    fontSize: "0.625rem",
    lineHeight: "1rem",
    letterSpacing: "0.02em",
    color: theme.mutedForeground,
  }),
  // The branch's arrow turns down when it is open, and points along the line when it is not.
  chevron: css({
    display: "grid",
    flexShrink: 0,
    rotate: {
      base: "0deg",
      ":dir(rtl)": "180deg",
      "[data-open]": "90deg",
    },
    transitionProperty: "rotate",
    transitionDuration: { base: duration[200], [REDUCED]: "0s" },
  }),
  chevronIcon: css({ width: "0.875rem", height: "0.875rem" }),
  branch: css({
    marginInlineStart: space[4],
    paddingInlineStart: space[2],
    borderInlineStartWidth: "1px",
    borderInlineStartStyle: "solid",
    borderInlineStartColor: theme.border,
  }),
}

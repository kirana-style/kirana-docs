import { css } from "@kirana-style/core"

import {
  breakpoint,
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { radius, theme } from "@/lib/kirana/tokens"

/** A finger's target, where the pointer is one. */
const COARSE = "@media (pointer: coarse)"

export const componentsMatrix = {
  root: css({ marginBlock: space[8] }),
  // What the table comes to, as a sentence: the numbers are counted from the pages.
  summary: css({
    marginBlockStart: "0",
    marginBlockEnd: space[4],
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.mutedForeground,
    textWrap: "pretty",
  }),
  // More frameworks than a phone is wide are swiped through, without a scrollbar. Scrolling one
  // way makes the other scroll too, and a pixel of it would move under the open tab's line.
  list: css({
    maxWidth: "100%",
    // From its start: centred, a row wider than its room would hide its first tab for good.
    justifyContent: "flex-start",
    overflowX: "auto",
    overflowY: "hidden",
    scrollbarWidth: "none",
  }),
  tab: css({ flexShrink: 0 }),
  // With the tabs' own gap, the two rows of choices stand as far apart as the table under them.
  panel: css({ paddingBlockStart: space[2] }),
  // The table's frame: it scrolls sideways in its own box, never the page.
  frame: css({
    marginBlockStart: space[2],
    overflow: "hidden",
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius.xl,
  }),
  // The components' names stay in view while the columns scroll under them.
  name: css({
    position: "sticky",
    insetInlineStart: "0",
    zIndex: 1,
    minWidth: { base: "8.5rem", [breakpoint.md]: "12rem" },
    maxWidth: { base: "10rem", [breakpoint.md]: "none" },
    paddingInlineStart: space[4],
    backgroundColor: theme.background,
    textAlign: "start",
    fontWeight: fontWeight.medium,
    whiteSpace: "normal",
    overflowWrap: "anywhere",
  }),
  nameHead: css({ color: theme.mutedForeground, verticalAlign: "bottom" }),
  nameLink: css({
    color: theme.foreground,
    textDecorationLine: { base: "none", ":hover": "underline" },
    textUnderlineOffset: "4px",
  }),
  // A component that is new: a ring after its name, as the sidebar marks one.
  fresh: css({
    display: "inline-block",
    width: space[2],
    height: space[2],
    marginInlineStart: space[2],
    borderRadius: radius.full,
    boxShadow: `inset 0 0 0 2px ${theme.primary}`,
  }),
  // A component one base has alone: said beside its name.
  only: css({
    display: "inline-block",
    marginInlineStart: space[2],
    paddingInline: space["1.5"],
    borderRadius: radius.sm,
    backgroundColor: theme.muted,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.normal,
    color: theme.foreground,
    whiteSpace: "nowrap",
  }),
  head: css({
    height: "auto",
    paddingBlock: space["2.5"],
    textAlign: "center",
    verticalAlign: "bottom",
    fontWeight: fontWeight.medium,
    color: theme.foreground,
  }),
  headName: css({
    display: "inline-flex",
    alignItems: "center",
    gap: space["1.5"],
    // A name of two words takes two lines where the columns are many, so they all stay in view.
    whiteSpace: "normal",
    textAlign: "start",
  }),
  // A framework's name in the overview: pressing it shows that framework's bases by name.
  headButton: css({
    borderWidth: 0,
    borderRadius: radius.sm,
    paddingInline: space[1],
    backgroundColor: "transparent",
    fontFamily: "inherit",
    fontSize: "inherit",
    lineHeight: "inherit",
    fontWeight: "inherit",
    color: theme.foreground,
    textDecorationLine: "underline",
    textDecorationColor: { base: theme.border, ":hover": theme.foreground },
    textUnderlineOffset: "4px",
    cursor: "pointer",
    minHeight: { [COARSE]: "2.75rem" },
  }),
  // How many of the components a column has, under its name.
  count: css({
    display: "block",
    marginBlockStart: space["0.5"],
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.normal,
    color: theme.mutedForeground,
    whiteSpace: "nowrap",
  }),
  cell: css({ paddingBlock: "0", textAlign: "center" }),
  // A page there: the tick is its link, and takes the cell's room so a finger finds it.
  yes: css({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: space[9],
    height: space[9],
    minHeight: { [COARSE]: "2.75rem" },
    borderRadius: radius.md,
    color: theme.foreground,
    backgroundColor: { base: "transparent", ":is(a:hover)": theme.muted },
  }),
  tick: css({ width: "1rem", height: "1rem" }),
  no: css({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: space[9],
    height: space[9],
    color: theme.mutedForeground,
  }),
  // The overview's cell: a mark a base, then how many of them the component is on.
  cover: css({
    display: "inline-flex",
    alignItems: "center",
    gap: space[2],
    height: space[9],
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: theme.mutedForeground,
    whiteSpace: "nowrap",
  }),
  marks: css({ display: "inline-flex", gap: space[1] }),
  // A base as two letters. Outlined where the component has no page on it, filled where it has.
  mark: css({
    display: "inline-grid",
    placeItems: "center",
    width: space[6],
    height: space[5],
    borderRadius: radius.sm,
    boxShadow: `inset 0 0 0 1px ${theme.border}`,
    fontFamily: fontFamily.mono,
    fontSize: "0.6875rem",
    lineHeight: "1",
    color: theme.mutedForeground,
  }),
  markOn: css({
    boxShadow: "none",
    backgroundColor: theme.foreground,
    color: theme.background,
  }),
  // A site's own mark for a base, its logo say: no box, and faint where the component has no page.
  logo: css({
    display: "inline-grid",
    placeItems: "center",
    flexShrink: 0,
    width: space[4],
    height: space[4],
    color: theme.foreground,
  }),
  logoOff: css({ opacity: 0.28 }),
  // The same after a component's name, for the one base it is on.
  logoOnly: css({
    width: space[3],
    height: space[3],
    marginInlineStart: space[2],
  }),
  // The bases behind a framework's marks, in the tooltip over its name.
  key: css({ display: "grid", gap: space[1], textAlign: "start" }),
  keyLine: css({ display: "flex", alignItems: "center", gap: space[2] }),
  keyMark: css({ fontFamily: fontFamily.mono, opacity: 0.8 }),
  // On the tooltip's ground a logo takes its words' colour.
  keyLogo: css({ color: "inherit" }),
  empty: css({
    marginBlock: "0",
    paddingInline: space[4],
    paddingBlock: space[6],
    textAlign: "center",
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.mutedForeground,
  }),
  legend: css({
    display: "flex",
    flexWrap: "wrap",
    columnGap: space[5],
    rowGap: space[1],
    marginBlockStart: space[3],
    marginBlockEnd: "0",
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: theme.mutedForeground,
  }),
  legendItem: css({
    display: "inline-flex",
    alignItems: "center",
    gap: space["1.5"],
  }),
}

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

export const anatomy = {
  // On the page's own ground, where the quiet colour of a note is still read. A deep tree
  // scrolls sideways in it, never the page; a browser's own margins round a figure are taken off.
  figure: css({
    marginBlock: space[6],
    marginInline: "0",
    padding: { base: space[3], [breakpoint.sm]: space[6] },
    overflowX: "auto",
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius.xl,
    backgroundColor: theme.background,
  }),
  // The outline: a row to a part, the parts written inside it indented under it. It is never
  // narrower than its longest row: the figure scrolls before a name is cut.
  outline: css({
    minWidth: "max-content",
    marginBlock: "0",
    marginInline: "0",
    paddingBlock: "0",
    paddingInline: "0",
    listStyleType: "none",
  }),
  branch: css({
    marginBlock: "0",
    marginInlineStart: space["1.5"],
    marginInlineEnd: "0",
    paddingBlock: "0",
    paddingInlineStart: space[4],
    paddingInlineEnd: "0",
    listStyleType: "none",
  }),
  row: css({ position: "relative" }),
  // A row inside another: a guide down from the part that holds it, and a tick across to its
  // name. The last of its siblings ends the guide at its tick.
  nested: css({
    "::before": {
      content: '""',
      position: "absolute",
      insetBlockStart: "0.875rem",
      insetInlineStart: "-1rem",
      width: "0.625rem",
      borderBlockStartWidth: "1px",
      borderBlockStartStyle: "solid",
      borderBlockStartColor: theme.border,
    },
    "::after": {
      content: '""',
      position: "absolute",
      insetBlockStart: "0",
      insetBlockEnd: { base: "0", ":last-child": "auto" },
      height: { ":last-child": "0.875rem" },
      insetInlineStart: "-1rem",
      borderInlineStartWidth: "1px",
      borderInlineStartStyle: "solid",
      borderInlineStartColor: theme.border,
    },
  }),
  head: css({
    display: "flex",
    alignItems: "center",
    gap: space["1.5"],
    minHeight: "1.75rem",
    whiteSpace: "nowrap",
  }),
  label: css({
    fontFamily: fontFamily.mono,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.medium,
    color: theme.foreground,
  }),
  // A part that draws no element of its own: it is in the code, not in the page, and its name
  // is in a dashed pill.
  ghost: css({
    paddingBlock: "0.0625rem",
    paddingInline: space["1.5"],
    borderWidth: "1px",
    borderStyle: "dashed",
    borderColor: `color-mix(in oklab, ${theme.mutedForeground} 70%, transparent)`,
    borderRadius: radius.full,
  }),
  // What is true of a part, each note a small pill after its name.
  note: css({
    paddingInline: space["1.5"],
    borderRadius: radius.full,
    boxShadow: `inset 0 0 0 1px ${theme.border}`,
    fontSize: "0.6875rem",
    lineHeight: "1.125rem",
    color: theme.mutedForeground,
  }),
  caption: css({
    marginBlockStart: space[4],
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: theme.mutedForeground,
  }),
  rest: css({
    display: "flex",
    flexWrap: "wrap",
    gap: space[2],
    marginBlockStart: space[2],
  }),
  chip: css({
    paddingBlock: space[1],
    paddingInline: space["2.5"],
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius.full,
    fontFamily: fontFamily.mono,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: theme.foreground,
  }),
  // What could not be read, said where the outline is.
  problem: css({
    marginBlock: space[6],
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.destructive,
  }),
  code: css({ fontFamily: fontFamily.mono, fontSize: "0.875em" }),
  // Under the problem, what could be read keeps its own space.
  afterProblem: css({ marginBlockStart: `calc(${space[4]} - ${space[6]})` }),
}

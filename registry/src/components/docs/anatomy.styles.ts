import { css } from "@kirana-style/core"

import {
  breakpoint,
  fontFamily,
  fontSize,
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
  stack: css({
    display: "flex",
    flexDirection: "column",
    gap: space[2],
    marginBlock: "0",
    marginInline: "0",
    paddingBlock: "0",
    paddingInline: "0",
    listStyleType: "none",
  }),
  // A part is a frame, and the parts written inside it are frames inside it. It is never
  // narrower than what it holds: the figure scrolls before a name is cut.
  part: css({
    display: "flex",
    flexDirection: "column",
    gap: space[2],
    minWidth: "max-content",
    paddingBlock: space[2],
    paddingInline: space[3],
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius.lg,
  }),
  // A part that draws no element of its own: it is in the code, not in the page.
  ghost: css({ borderStyle: "dashed" }),
  head: css({
    display: "flex",
    alignItems: "baseline",
    flexWrap: "wrap",
    columnGap: space[2],
  }),
  label: css({
    fontFamily: fontFamily.mono,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: theme.foreground,
  }),
  // What is true of a part, each note apart from the next by a dot.
  note: css({
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: theme.mutedForeground,
    "::before": {
      content: { base: "none", ":is(span + span)": '"·"' },
      marginInlineEnd: space[2],
    },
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
    paddingInline: space[2],
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius.md,
    fontFamily: fontFamily.mono,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: theme.foreground,
  }),
  // What could not be read, said where the picture is.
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

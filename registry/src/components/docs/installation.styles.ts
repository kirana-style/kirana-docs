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

export const installation = {
  root: css({ marginBlockEnd: space[5] }),
  // The tabs' own gap is part of the room over it.
  panel: css({ paddingBlockStart: space[2] }),
  // What a site offers beside its command, under it.
  more: css({ marginBlockStart: space[4] }),
  // The picker stands over the steps, at its own width.
  picker: css({ marginBlockEnd: space[4] }),
  // The steps, numbered by the browser. From `md` up their numbers stand on a line down the
  // side; on a phone each stands before its step's words, and the steps keep the page's edge.
  steps: css({
    counterReset: "step",
    listStyleType: "none",
    marginBlock: "0",
    marginInlineStart: { base: "0", [breakpoint.md]: space[3] },
    paddingInlineStart: { base: "0", [breakpoint.md]: space[8] },
    borderInlineStartWidth: { base: "0", [breakpoint.md]: "1px" },
    borderInlineStartStyle: "solid",
    borderInlineStartColor: theme.border,
  }),
  step: css({
    position: "relative",
    counterIncrement: "step",
    paddingBlockEnd: { base: space[4], ":last-child": "0" },
  }),
  // The number stands beside the first line of its step's words, however many lines they take.
  title: css({
    display: "flex",
    alignItems: "flex-start",
    gap: space[3],
    marginBlockStart: "0",
    marginBlockEnd: space[3],
    fontWeight: fontWeight.medium,
    lineHeight: lineHeight.base,
  }),
  // A step with nothing under its words: the last one's words end the list.
  bare: css({ marginBlockEnd: "0" }),
  // The step's number in a disc: its middle on the line, a ring of the page's ground round it.
  disc: css({
    position: { [breakpoint.md]: "absolute" },
    insetInlineStart: {
      [breakpoint.md]: `calc(${space[8]} * -1 - ${space[3]} - 0.5px)`,
    },
    flexShrink: 0,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: space[6],
    height: space[6],
    borderRadius: radius.full,
    boxShadow: `0 0 0 4px ${theme.background}`,
    backgroundColor: theme.muted,
    fontFamily: fontFamily.mono,
    fontSize: fontSize.xs,
    lineHeight: "1",
    fontWeight: fontWeight.medium,
    "::before": { content: "counter(step)" },
  }),
  // A used component's name, as a link in a page's prose is drawn.
  link: css({
    color: theme.foreground,
    textDecorationLine: "underline",
    textDecorationThickness: "1px",
    textUnderlineOffset: "4px",
    textDecorationColor: { base: theme.border, ":hover": theme.foreground },
    transitionProperty: "text-decoration-color",
    transitionDuration: "150ms",
  }),
  // A long list of names wraps, and one long name breaks where it must.
  words: css({ minWidth: "0", overflowWrap: "break-word" }),
  // The block's own margin is the step's here; a file among several keeps a gap to the next.
  block: css({ marginBlockEnd: { base: space[3], ":last-child": "0" } }),
  // Said in place of the steps: while they are read, and when they cannot be.
  said: css({ marginBlock: "0", color: theme.mutedForeground }),
}

import { css } from "@kirana-style/core"

import {
  duration,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, radius, theme } from "@/lib/kirana/tokens"

import { CHROME } from "./chrome"

const COARSE = "@media (pointer: coarse)"
const REDUCED = "@media (prefers-reduced-motion: reduce)"
const OPEN = ":is(details[open] > summary > *)"

export const details = {
  root: css({
    marginBlock: space[5],
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius.xl,
    backgroundColor: theme.background,
  }),
  // The whole line folds and unfolds it, a finger's height on a touch screen.
  summary: css({
    display: "flex",
    alignItems: "flex-start",
    gap: space[2],
    minHeight: { [COARSE]: "2.75rem" },
    paddingBlock: space["2.5"],
    paddingInline: space[3],
    // Inside the frame's line.
    borderRadius: `calc(${radius.xl} - 1px)`,
    listStyleType: "none",
    cursor: "pointer",
    backgroundColor: { ":hover": alpha.muted50 },
    transitionProperty: "background-color",
    transitionDuration: duration[150],
  }),
  chevron: css({
    flexShrink: 0,
    width: "1rem",
    height: "1rem",
    marginBlock: "0.25rem",
    color: theme.mutedForeground,
    rotate: {
      base: "0deg",
      ":dir(rtl)": { base: "180deg", [OPEN]: "90deg" },
      [OPEN]: "90deg",
    },
    transitionProperty: "rotate",
    transitionDuration: { base: duration[150], [REDUCED]: "0s" },
  }),
  // A heading is a title here too: its place on the page is its level, not its size.
  title: css({
    flex: "1",
    minWidth: 0,
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
    fontWeight: fontWeight.medium,
    overflowWrap: "break-word",
    scrollMarginBlockStart: `calc(${CHROME} + ${space[4]})`,
  }),
  // Under the title's first letter. The last part's own margin is the room under it: every part of
  // a page's text has one, and it is kept inside the frame.
  body: css({
    display: "flow-root",
    paddingBlockStart: space[2],
    paddingInlineStart: `calc(${space[3]} + 1rem + ${space[2]})`,
    paddingInlineEnd: space[4],
  }),
}

import { css } from "@kirana-style/core"

import {
  duration,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { radius, theme } from "@/lib/kirana/tokens"

const REDUCED = "@media (prefers-reduced-motion: reduce)"

export const toc = {
  nav: css({ display: "grid", gap: space[3] }),
  label: css({
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.medium,
    color: theme.mutedForeground,
  }),
  // The mark's containing block: `useHeadingMark` moves the mark down from this list's top.
  list: css({ position: "relative", display: "grid" }),
  // Half its height above the list's top, so the hook's `translate`, the middle of an entry,
  // centres it there. It slides only once it has been drawn somewhere (`data-placed`).
  mark: css({
    position: "absolute",
    insetBlockStart: "-0.25rem",
    insetInlineStart: 0,
    width: "0.5rem",
    height: "0.5rem",
    borderRadius: `calc(${radius.sm} / 2)`,
    backgroundColor: theme.primary,
    opacity: { base: 0, "[data-shown]": 1 },
    transitionProperty: { base: "none", "[data-placed]": "translate" },
    transitionDuration: { base: "350ms", [REDUCED]: "0s" },
    transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
  }),
  entry: css({
    display: "block",
    paddingBlock: "0.3rem",
    paddingInlineStart: space[4],
    fontSize: "0.8125rem",
    lineHeight: "1.25rem",
    textDecorationLine: "none",
    color: {
      base: theme.mutedForeground,
      ":hover": theme.foreground,
      '[aria-current="location"]': theme.foreground,
    },
    transitionProperty: "color",
    transitionDuration: duration[150],
  }),
  // A heading under another: one step in.
  nested: css({ paddingInlineStart: space[7] }),
}

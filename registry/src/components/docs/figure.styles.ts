import { css } from "@kirana-style/core"

import { DARK_SCHEME, axes } from "@/lib/kirana/axes"
import { fontSize, lineHeight, space } from "@/lib/kirana/scales"
import { radius, theme } from "@/lib/kirana/tokens"

export const figure = {
  // A browser's own margins round a figure are taken off.
  root: css({
    display: "flex",
    flexDirection: "column",
    gap: space[2],
    marginInline: "0",
    marginBlock: space[6],
  }),
  // As wide as the text, and never wider than its own file.
  image: css({
    display: "block",
    width: "100%",
    height: "auto",
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius["2xl"],
  }),
  // Which file shows is read from `<html data-mode>` in CSS, as the design system reads it: a
  // picture cannot use `light-dark()`, and the mode is there before the page's scripts run. The
  // system's scheme decides until the mode pins one.
  light: css({
    display: {
      base: "block",
      [DARK_SCHEME]: "none",
      [axes.mode.light]: "block",
      [axes.mode.dark]: "none",
    },
  }),
  dark: css({
    display: {
      base: "none",
      [DARK_SCHEME]: "block",
      [axes.mode.light]: "none",
      [axes.mode.dark]: "block",
    },
  }),
  caption: css({
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.mutedForeground,
    textAlign: "center",
    textWrap: "balance",
  }),
}

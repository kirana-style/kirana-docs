import { css } from "@kirana-style/core"

import { duration, fontSize, lineHeight, space } from "@/lib/kirana/scales"
import { theme } from "@/lib/kirana/tokens"

export const breadcrumb = {
  list: css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: space["1.5"],
    margin: 0,
    padding: 0,
    listStyleType: "none",
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.mutedForeground,
  }),
  step: css({ display: "flex", alignItems: "center", gap: space["1.5"] }),
  // Between two steps, pointing the way a line runs.
  separator: css({
    flexShrink: 0,
    width: "0.75rem",
    height: "0.75rem",
    rotate: { base: "0deg", ":dir(rtl)": "180deg" },
  }),
  link: css({
    color: { base: theme.mutedForeground, ":hover": theme.foreground },
    textDecorationLine: "none",
    transitionProperty: "color",
    transitionDuration: duration[150],
  }),
  here: css({ color: theme.foreground }),
}

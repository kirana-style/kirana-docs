import { css } from "@kirana-style/core"

import { duration, fontSize, lineHeight, space } from "@/lib/kirana/scales"
import { theme } from "@/lib/kirana/tokens"

export const pageSource = {
  // One line, a part at each end of it; two where they do not fit.
  row: css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: space[6],
    rowGap: space[2],
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.mutedForeground,
  }),
  // A line of text to look at; the area a finger may press is 44 px high.
  edit: css({
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    gap: space[2],
    color: { base: theme.mutedForeground, ":hover": theme.foreground },
    textDecorationLine: "none",
    transitionProperty: "color",
    transitionDuration: duration[150],
    "::after": {
      content: '""',
      position: "absolute",
      insetBlock: "-0.75rem",
      insetInline: "0",
    },
  }),
  icon: css({ flexShrink: 0, width: "0.875rem", height: "0.875rem" }),
}

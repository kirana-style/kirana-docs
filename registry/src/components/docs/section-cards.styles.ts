import { css } from "@kirana-style/core"

import {
  breakpoint,
  duration,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { radius, theme } from "@/lib/kirana/tokens"

export const sectionCards = {
  // One column on a phone, two from `sm`.
  grid: css({
    display: "grid",
    gap: space[4],
    gridTemplateColumns: {
      base: "minmax(0, 1fr)",
      [breakpoint.sm]: "repeat(2, minmax(0, 1fr))",
    },
    marginBlock: space[6],
  }),
  // A long list: three to a row from `lg`, the cards closer together.
  dense: css({
    gap: space[3],
    gridTemplateColumns: { [breakpoint.lg]: "repeat(3, minmax(0, 1fr))" },
  }),
  // The page's link, whole: its name, then what the page is about. A frame on the page's own
  // ground, where the quiet text of a description is readable; a tinted tile makes it too faint.
  card: css({
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: space[1],
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius["2xl"],
    backgroundColor: { base: theme.background, ":hover": theme.muted },
    padding: space[6],
    color: theme.foreground,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    textDecorationLine: "none",
    // A long name breaks, and does not widen a phone's page.
    overflowWrap: "break-word",
    transitionProperty: "background-color",
    transitionDuration: duration[150],
  }),
  // In a long list a card is closer to its text, its corners to match.
  cardDense: css({ padding: space[4], borderRadius: radius.xl }),
  title: css({ maxWidth: "100%", fontWeight: fontWeight.medium }),
  // Under the pointer the card is tinted, and its description takes the text's own colour.
  description: css({
    maxWidth: "100%",
    lineHeight: "1.625",
    color: {
      base: theme.mutedForeground,
      ":is(a:hover > *)": theme.foreground,
    },
    transitionProperty: "color",
    transitionDuration: duration[150],
  }),
}

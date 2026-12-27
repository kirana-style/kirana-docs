import { css } from "@kirana-style/core"

import {
  duration,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { radius, theme } from "@/lib/kirana/tokens"

/** A finger's target, where the pointer is one. */
const COARSE = "@media (pointer: coarse)"

/** The room between the switch's frame and a link in it. */
const INSET = "3px"

export const variantSwitch = {
  root: css({ marginBlockEnd: space[6] }),
  // A frame on the page's ground, as wide as its links. More variants than a phone is wide are
  // swiped through, without a scrollbar: scrolling one way makes the other scroll too.
  list: css({
    display: "inline-flex",
    maxWidth: "100%",
    gap: "2px",
    marginBlock: "0",
    padding: INSET,
    listStyleType: "none",
    overflowX: "auto",
    overflowY: "hidden",
    scrollbarWidth: "none",
    borderWidth: "1px",
    borderColor: theme.border,
    // Round the links' own corners at the same centre.
    borderRadius: `calc(${radius.md} + ${INSET})`,
  }),
  item: css({ display: "flex", flexShrink: 0 }),
  link: css({
    display: "inline-flex",
    alignItems: "center",
    minHeight: { base: space[7], [COARSE]: "2.75rem" },
    paddingInline: space[3],
    borderRadius: radius.md,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    whiteSpace: "nowrap",
    textDecorationLine: "none",
    color: { base: theme.mutedForeground, ":hover": theme.foreground },
    transitionProperty: "color, background-color",
    transitionDuration: duration[150],
    // Inside the frame, which would cut a ring drawn outside the link.
    outlineOffset: "-2px",
  }),
  // The page being read: the one link on a ground of its own, in the text's colour.
  current: css({
    color: theme.foreground,
    backgroundColor: theme.muted,
  }),
}

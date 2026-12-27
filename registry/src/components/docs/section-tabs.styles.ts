import { css } from "@kirana-style/core"

import {
  duration,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, radius, theme } from "@/lib/kirana/tokens"

const REDUCED = "@media (prefers-reduced-motion: reduce)"
const COARSE = "@media (pointer: coarse)"

export const sectionTabs = {
  // The sections as words in a row, which scrolls where it is too narrow for them.
  row: css({
    display: "flex",
    minWidth: 0,
    alignItems: "stretch",
    gap: space[1],
    height: space[9],
    overflowX: "auto",
    scrollbarWidth: "none",
  }),
  tab: css({
    position: "relative",
    display: "inline-flex",
    flexShrink: 0,
    alignItems: "center",
    paddingInline: space[3],
    borderRadius: radius.md,
    whiteSpace: "nowrap",
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    textDecorationLine: "none",
    color: {
      base: theme.mutedForeground,
      ":hover": theme.foreground,
      "[aria-current]": theme.foreground,
    },
    transitionProperty: "color",
    transitionDuration: duration[150],
    // Inside the tab: the row scrolls, and would cut a ring drawn outside it.
    outlineOffset: "-2px",
  }),
  // A quiet plate under the section a reader is in. `useTabPlate` puts it back over the tab it
  // came from, and this transition takes it to its own.
  plate: css({
    position: "absolute",
    inset: 0,
    borderRadius: radius.md,
    backgroundColor: theme.muted,
    transitionProperty: "translate, right",
    transitionDuration: { base: "300ms", [REDUCED]: "0s" },
    transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
  }),
  // Over the plate.
  content: css({
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    gap: space[2],
  }),
}

export const sectionSwitcher = {
  // The section a reader is in as one wide row, which opens the others.
  current: css({
    display: "flex",
    alignItems: "center",
    gap: space["2.5"],
    width: "100%",
    minHeight: space[11],
    paddingInline: space["2.5"],
    borderWidth: 0,
    borderRadius: radius.lg,
    boxShadow: `inset 0 0 0 1px ${theme.border}`,
    backgroundColor: { base: theme.background, ":hover": alpha.muted50 },
    fontFamily: "inherit",
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    textAlign: "start",
    color: theme.foreground,
    cursor: "pointer",
  }),
  text: css({ display: "grid", flex: "1", minWidth: 0 }),
  hint: css({
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.normal,
    color: theme.mutedForeground,
  }),
  chevron: css({
    flexShrink: 0,
    width: "1rem",
    height: "1rem",
    color: theme.mutedForeground,
  }),
  menu: css({ minWidth: "16rem" }),
  item: css({
    gap: space["2.5"],
    minHeight: { base: space[9], [COARSE]: "2.75rem" },
  }),
}

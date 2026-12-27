import { css } from "@kirana-style/core"

import {
  duration,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, radius, theme } from "@/lib/kirana/tokens"

const COARSE = "@media (pointer: coarse)"

export const pageActions = {
  // Two buttons in one outline: the action, and the menu of the others.
  group: css({
    display: "inline-flex",
    alignItems: "stretch",
    height: space[8],
    minHeight: { [COARSE]: "2.75rem" },
    borderRadius: radius.lg,
    boxShadow: `inset 0 0 0 1px ${theme.border}`,
    backgroundColor: theme.background,
    overflow: "hidden",
  }),
  button: css({
    display: "inline-flex",
    alignItems: "center",
    gap: space["1.5"],
    paddingInline: space["2.5"],
    borderWidth: 0,
    fontFamily: "inherit",
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: theme.foreground,
    backgroundColor: { base: "transparent", ":hover": alpha.muted50 },
    cursor: "pointer",
    // Inside the outline, which would cut a ring drawn outside it.
    outlineOffset: "-2px",
    transitionProperty: "background-color",
    transitionDuration: duration[150],
  }),
  divider: css({ width: "1px", backgroundColor: theme.border }),
  more: css({
    paddingInline: space[2],
    minWidth: { [COARSE]: "2.75rem" },
    justifyContent: "center",
  }),
  icon: css({ flexShrink: 0, width: "1rem", height: "1rem" }),
  chevron: css({ width: "0.875rem", height: "0.875rem" }),
  menu: css({ width: "19rem" }),
  item: css({
    alignItems: "flex-start",
    gap: space[3],
    paddingBlock: space[2],
  }),
  // What the row does, as a drawing or a letter on a small tile.
  tile: css({
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
    width: space[8],
    height: space[8],
    borderRadius: radius.md,
    boxShadow: `inset 0 0 0 1px ${theme.border}`,
    backgroundColor: theme.background,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: theme.foreground,
  }),
  text: css({ display: "grid", gap: "1px" }),
  title: css({
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
  }),
  hint: css({
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: theme.mutedForeground,
  }),
}

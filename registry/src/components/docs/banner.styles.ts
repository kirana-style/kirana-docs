import { css } from "@kirana-style/core"

import { fontSize, fontWeight, lineHeight, space } from "@/lib/kirana/scales"
import { alpha, radius, theme } from "@/lib/kirana/tokens"

const COARSE = "@media (pointer: coarse)"

/** Set on `<html>` before the first paint by `bannerScript`, for a notice already dismissed. */
const DISMISSED = ":is([data-banner-dismissed] *)"

export const banner = {
  // The button's room at both ends, so the text is in the middle of the page.
  root: css({
    position: "relative",
    display: { base: "block", [DISMISSED]: "none" },
    paddingBlock: space["2.5"],
    paddingInline: space[12],
    backgroundColor: theme.muted,
    color: theme.foreground,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    textAlign: "center",
  }),
  text: css({ overflowWrap: "break-word", textWrap: "balance" }),
  link: css({
    fontWeight: fontWeight.medium,
    color: theme.foreground,
    textDecorationLine: "underline",
    textDecorationThickness: "1px",
    textUnderlineOffset: "4px",
  }),
  dismiss: css({
    position: "absolute",
    insetBlockStart: 0,
    insetInlineEnd: { base: space[2], [COARSE]: 0 },
    display: "grid",
    placeItems: "center",
    width: space[7],
    height: space[7],
    minWidth: { [COARSE]: "2.75rem" },
    minHeight: { [COARSE]: "2.75rem" },
    marginBlock: { base: "0.375rem", [COARSE]: 0 },
    borderRadius: radius.md,
    color: theme.foreground,
    backgroundColor: { base: "transparent", ":hover": alpha.foreground10 },
    cursor: "pointer",
  }),
  icon: css({ width: "1rem", height: "1rem" }),
}

import { css } from "@kirana-style/core"

import {
  breakpoint,
  duration,
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, radius, theme } from "@/lib/kirana/tokens"

/** A finger's target, where the pointer is one. */
const COARSE = "@media (pointer: coarse)"

export const codeBlock = {
  // A frame on the page's own ground: the engine's colours are made for it, and a comment is too
  // faint on a tinted one. A browser's own margins round a figure are taken off.
  root: css({
    position: "relative",
    marginInline: "0",
    marginBlockStart: "0",
    marginBlockEnd: space[5],
    overflow: "hidden",
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius.xl,
    backgroundColor: theme.background,
  }),
  header: css({
    display: "flex",
    alignItems: "center",
    gap: space[2],
    paddingInlineStart: space[3],
    paddingInlineEnd: space[2],
    paddingBlock: space["1.5"],
    borderBlockEndWidth: "1px",
    borderBlockEndColor: theme.border,
    color: theme.mutedForeground,
  }),
  icon: css({ flexShrink: 0, width: "0.875rem", height: "0.875rem" }),
  // A long path is cut with an ellipsis, and does not widen a phone's page.
  label: css({
    minWidth: "0",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    fontFamily: fontFamily.mono,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.medium,
  }),
  // The header's last control, pushed to its end.
  end: css({ marginInlineStart: "auto" }),
  copy: css({
    flexShrink: 0,
    display: "grid",
    placeItems: "center",
    width: space[7],
    height: space[7],
    minWidth: { [COARSE]: "2.75rem" },
    minHeight: { [COARSE]: "2.75rem" },
    borderWidth: 0,
    borderRadius: radius.md,
    color: { base: theme.mutedForeground, ":hover": theme.foreground },
    backgroundColor: { base: "transparent", ":hover": alpha.muted50 },
    cursor: "pointer",
    transitionProperty: "color, background-color",
    transitionDuration: duration[150],
  }),
  failed: css({ color: theme.destructive }),
  // A long file's toggle, with a rule between it and the copy button.
  toggle: css({
    flexShrink: 0,
    height: space[7],
    minHeight: { [COARSE]: "2.75rem" },
    paddingInline: space[2],
    borderWidth: 0,
    borderRadius: radius.md,
    fontFamily: "inherit",
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: { base: theme.mutedForeground, ":hover": theme.foreground },
    backgroundColor: { base: "transparent", ":hover": alpha.muted50 },
    cursor: "pointer",
    transitionProperty: "color, background-color",
    transitionDuration: duration[150],
  }),
  rule: css({
    flexShrink: 0,
    width: "1px",
    height: space[4],
    backgroundColor: theme.border,
  }),
  // The code scrolls sideways in its own box, never the page.
  panel: css({
    position: "relative",
    overflowX: "auto",
    scrollbarWidth: "thin",
  }),
  folded: css({ maxHeight: "16rem", overflow: "hidden" }),
  // The fade over a folded file's foot: the code goes out under it, and its word stands on the
  // ground below. Pressing it opens the file, as the header's toggle does.
  fade: css({
    position: "absolute",
    insetInline: "0",
    insetBlockEnd: "0",
    display: "flex",
    height: space[24],
    alignItems: "flex-end",
    justifyContent: "center",
    paddingBlockEnd: space[3],
    borderWidth: 0,
    backgroundImage: `linear-gradient(to bottom, transparent, ${theme.background} 65%)`,
    backgroundColor: "transparent",
    fontFamily: "inherit",
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: { base: theme.mutedForeground, ":hover": theme.foreground },
    cursor: "pointer",
  }),
  pre: css({
    marginBlock: "0",
    // As wide as its longest line, so a highlighted line is coloured to the scroller's end.
    width: "max-content",
    minWidth: "100%",
    paddingInline: space[4],
    paddingBlock: space["3.5"],
    fontFamily: fontFamily.mono,
    fontSize: "0.8125rem",
    lineHeight: "1.6",
    tabSize: 2,
  }),
  // A terminal's window: three dots in its bar, over what was typed and what it printed.
  bar: css({ paddingInlineStart: space["3.5"] }),
  lights: css({ display: "flex", gap: "6px", marginInlineEnd: space[1] }),
  // The dots have no colour of their own: they say "a window", and nothing else.
  light: css({
    width: "10px",
    height: "10px",
    borderRadius: radius.full,
    backgroundColor: "color-mix(in oklab, currentColor 28%, transparent)",
  }),
  session: css({ lineHeight: "1.7" }),
  // A rule's two sides, the right way first: side by side from a tablet up.
  pair: css({
    display: "grid",
    gap: space[3],
    marginBlockEnd: space[5],
    gridTemplateColumns: {
      base: "minmax(0, 1fr)",
      [breakpoint.md]: "repeat(2, minmax(0, 1fr))",
    },
  }),
  // Code too wide for half the page: one above the other, each at full width. Under the same
  // condition as the two columns it replaces, or that entry would still win.
  stacked: css({
    gridTemplateColumns: { [breakpoint.md]: "minmax(0, 1fr)" },
  }),
  paired: css({ marginBlockEnd: "0" }),
  sideLabel: css({
    fontFamily: "inherit",
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.semibold,
  }),
  do: css({ color: theme.foreground }),
  dont: css({ color: theme.destructive }),
}

import { css } from "@kirana-style/core"

import { duration, fontSize, lineHeight, space } from "@/lib/kirana/scales"
import { alpha, radius, theme } from "@/lib/kirana/tokens"

/** A finger's target, where the pointer is one. */
const COARSE = "@media (pointer: coarse)"
/** The code's lines, as the code block sets them: their size, and their height by it. */
const LINE = "0.8125rem * 1.6"

export const preview = {
  // A browser's own margins round a figure are taken off.
  root: css({
    marginInline: "0",
    marginBlockStart: "0",
    marginBlockEnd: space[5],
  }),
  // The picker stands over the frame's start, at its own width.
  picker: css({ marginBlockEnd: space[2] }),
  // The picker with a site's own choice in its row, which goes under it where there is no room.
  choices: css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: space[2],
    marginBlockEnd: space[2],
  }),
  beside: css({ marginInlineStart: "auto" }),
  // The item in a frame on the page's own ground: the framed page draws on it.
  box: css({
    overflow: "hidden",
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius.xl,
    backgroundColor: theme.background,
  }),
  // A site's own row, on the same ground as the item under it.
  bar: css({
    display: "flex",
    alignItems: "center",
    gap: space[2],
    minHeight: space[16],
    paddingInline: space[4],
    paddingBlock: space[2],
    borderBlockEndWidth: "1px",
    borderBlockEndColor: theme.border,
  }),
  stage: css({ position: "relative" }),
  frame: css({
    position: "relative",
    display: "block",
    width: "100%",
    borderWidth: 0,
  }),
  // Said while the frame's page is on its way, behind the frame: the page covers it or it goes.
  loading: css({
    position: "absolute",
    inset: "0",
    display: "grid",
    placeItems: "center",
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.mutedForeground,
  }),
  // A whole page of an item: laid out as on a desktop, 1600 px wide in a box of 4 to 2.5, and
  // cut at the box's end.
  blockStage: css({ aspectRatio: "4 / 2.5", overflow: "hidden" }),
  blockFrame: css({
    position: "absolute",
    insetBlock: "0",
    left: "0",
    width: "1600px",
    maxWidth: "none",
    height: "100%",
  }),
  // Read from right to left, a page starts at its right.
  blockFromRight: css({ left: "auto", right: "0" }),
  // An item whose own breakpoints must read the window: the frame as wide as the window, its
  // middle in the box's middle, cut by the box.
  wideStage: css({ overflow: "hidden" }),
  wideFrame: css({
    position: "absolute",
    insetBlock: "0",
    left: "50%",
    width: "100vw",
    maxWidth: "none",
    height: "100%",
    translate: "-50% 0",
  }),
  // The demo's code, under the frame and on the same ground: the engine's colours are made for
  // the page's own.
  code: css({
    position: "relative",
    borderBlockStartWidth: "1px",
    borderBlockStartColor: theme.border,
  }),
  // Clear of the actions in the code's corner.
  note: css({
    paddingInlineStart: space[4],
    paddingInlineEnd: "7rem",
    paddingBlockStart: space["3.5"],
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.mutedForeground,
  }),
  // Three lines and the room round them, whether the code has come or not.
  folded: css({
    overflow: "hidden",
    height: `calc(3 * ${LINE} + 2 * ${space["3.5"]})`,
  }),
  // All of it, scrolling both ways in a room of its own.
  all: css({ maxHeight: "18rem", overflow: "auto", scrollbarWidth: "thin" }),
  // The lines go out under the button that shows the rest.
  fade: css({
    position: "absolute",
    inset: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundImage: `linear-gradient(to top, ${theme.background}, color-mix(in oklab, ${theme.background} 55%, transparent))`,
  }),
  // In the code's far corner, over the fade, on ground of their own that runs to the corner: a
  // line under them is cut there, with none of it left showing past them.
  actions: css({
    position: "absolute",
    insetBlockStart: "0",
    insetInlineEnd: "0",
    display: "flex",
    gap: space["0.5"],
    padding: space["1.5"],
    borderEndStartRadius: radius.md,
    backgroundColor: theme.background,
  }),
  action: css({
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
  icon: css({ width: "0.875rem", height: "0.875rem" }),
  caption: css({
    marginBlockStart: space[3],
    textAlign: "center",
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.mutedForeground,
  }),
  missing: css({
    marginBlockEnd: space[5],
    color: theme.mutedForeground,
  }),
}

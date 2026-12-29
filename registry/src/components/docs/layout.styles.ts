import { css } from "@kirana-style/core"

import {
  breakpoint,
  duration,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, radius, theme } from "@/lib/kirana/tokens"

import { BAR, CHROME } from "./chrome"

const COARSE = "@media (pointer: coarse)"

/** The sidebar's column, and the rail it folds to. */
const SIDEBAR = "17rem"
const RAIL = "3.25rem"

export const layout = {
  frame: css({ minHeight: "100dvh", backgroundColor: theme.background }),
  // The first thing the keyboard reaches: past the bar and the sidebar, to the page.
  skip: css({
    position: "fixed",
    insetBlockStart: space[2],
    insetInlineStart: space[2],
    zIndex: 40,
    borderRadius: radius.md,
    backgroundColor: theme.primary,
    paddingInline: space[3],
    paddingBlock: space[2],
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: theme.primaryForeground,
    textDecorationLine: "none",
    translate: { base: "0 -200%", ":focus-visible": "0 0" },
  }),
  // One bar, kept at the top, the page passing behind it.
  header: css({
    position: "sticky",
    insetBlockStart: 0,
    zIndex: 30,
    display: "flex",
    alignItems: "center",
    height: BAR,
    // The blur is a layer of its own, so the bar is not the containing block of what opens
    // from it and stays fixed.
    isolation: "isolate",
    "::before": {
      content: '""',
      position: "absolute",
      inset: 0,
      zIndex: -1,
      backgroundColor: `color-mix(in oklab, ${theme.background} 80%, transparent)`,
      backdropFilter: "blur(18px) saturate(1.4)",
    },
  }),
  // The logo over the sidebar's column, so the sections start where the page does.
  brand: css({
    display: "flex",
    flexShrink: 0,
    alignItems: "center",
    gap: space[2],
    height: "100%",
    width: {
      base: "auto",
      [breakpoint.lg]: { base: SIDEBAR, "[data-collapsed]": "auto" },
    },
    paddingInline: { base: space[3], [breakpoint.sm]: space[4] },
  }),
  // What the site is of, beside its name: left out on a phone, where the bar has no room.
  badge: css({
    display: { base: "none", [breakpoint.sm]: "inline-block" },
    borderRadius: radius.full,
    backgroundColor: alpha.muted50,
    paddingInline: space[2],
    paddingBlock: "1px",
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.medium,
    color: theme.mutedForeground,
  }),
  // The sections, from `lg` up; below it the menu lists them. The room at their end is kept where
  // the bar is full: the plate under the last one would otherwise touch the search.
  tabs: css({
    display: { base: "none", [breakpoint.lg]: "flex" },
    flex: "0 1 auto",
    minWidth: 0,
    alignItems: "center",
    marginInlineEnd: space[4],
  }),
  // The search field, from `xl` up; below it an icon among the actions. In a full bar it narrows
  // before the tabs do, which would cut the last one.
  search: css({
    display: { base: "none", [breakpoint.xl]: "block" },
    flex: "0 10000 15rem",
    minWidth: "8rem",
    marginInlineStart: "auto",
  }),
  searchIcon: css({ display: { [breakpoint.xl]: "none" } }),
  actions: css({
    marginInlineStart: { base: "auto", [breakpoint.xl]: "0" },
    display: "flex",
    alignItems: "center",
    gap: { base: space[1], [breakpoint.sm]: space[2] },
    paddingInline: { base: space[2], [breakpoint.sm]: space[4] },
  }),
  menuButton: css({
    display: { [breakpoint.lg]: "none" },
    minWidth: { [COARSE]: "2.75rem" },
    minHeight: { [COARSE]: "2.75rem" },
  }),
  icon: css({ width: "1rem", height: "1rem" }),

  body: css({
    display: "grid",
    gridTemplateColumns: {
      base: "minmax(0, 1fr)",
      [breakpoint.lg]: {
        base: `${SIDEBAR} minmax(0, 1fr)`,
        "[data-collapsed]": `${RAIL} minmax(0, 1fr)`,
      },
    },
  }),
  // Under the bar as the page scrolls, as tall as what is left of the screen. A strip above the
  // bar takes from that until it has scrolled away (`--docs-banner`, from `useBannerOffset`).
  sidebar: css({
    display: { base: "none", [breakpoint.lg]: "block" },
    position: "sticky",
    insetBlockStart: CHROME,
    height: `calc(100dvh - ${CHROME} - var(--docs-banner, 0px))`,
    // Its first label on the line of the breadcrumb and of the table of contents' name.
    paddingBlockStart: space[4],
  }),
  rail: css({
    display: "flex",
    justifyContent: "center",
    paddingBlock: space[3],
  }),
  // A strip on the column's edge that folds the sidebar or opens it, its line shown under the
  // pointer. For a pointer alone: the keyboard has the key, and the rail its button.
  edge: css({
    position: "absolute",
    insetBlock: 0,
    insetInlineEnd: `calc(${space[2]} * -1)`,
    zIndex: 20,
    width: space[4],
    borderWidth: 0,
    padding: 0,
    backgroundColor: "transparent",
    cursor: { base: "w-resize", "[data-collapsed]": "e-resize" },
    "::after": {
      content: '""',
      position: "absolute",
      insetBlock: 0,
      // Physical, as `translate` is: in the middle whichever way a line runs.
      left: "50%",
      width: "2px",
      translate: "-50% 0",
      backgroundColor: { base: "transparent", ":hover": theme.border },
      transitionProperty: "background-color",
      transitionDuration: duration[150],
    },
  }),
  main: css({ minWidth: 0, outlineStyle: "none" }),

  // The menu on a small screen is a column: its name, the sections, then the pages taking what
  // is left, so that the list scrolls and the sheet does not.
  sheet: css({
    display: "flex",
    flexDirection: "column",
    gap: { "*": null, base: "0" },
    padding: { "*": null, base: "0" },
    overflow: "hidden",
  }),
  sheetTitle: css({ paddingInline: space[4], paddingBlockStart: space[4] }),
  sheetSwitcher: css({
    paddingInline: space[3],
    paddingBlockStart: space[3],
  }),
  sheetSidebar: css({ flex: "1", minHeight: 0 }),
}

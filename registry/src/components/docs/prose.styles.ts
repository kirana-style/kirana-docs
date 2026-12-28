import { css } from "@kirana-style/core"

import {
  breakpoint,
  fontFamily,
  fontSize,
  fontWeight,
  letterSpacing,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, font, radius, theme } from "@/lib/kirana/tokens"

import { CHROME } from "./chrome"

/** Where a heading a link scrolls to lands: under the bar, with room above it. */
const ANCHOR = `calc(${CHROME} + ${space[4]})`

/**
 * A word longer than its line breaks, and only then: a long name in a heading or a sentence does
 * not make a phone's page scroll sideways.
 */
const BREAK = "break-word"

export const prose = {
  h1: css({
    overflowWrap: BREAK,
    fontFamily: font.heading,
    fontSize: { base: fontSize["3xl"], [breakpoint.xl]: fontSize["4xl"] },
    lineHeight: { base: lineHeight["3xl"], [breakpoint.xl]: lineHeight["4xl"] },
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.tight,
    marginBlockEnd: space[4],
    scrollMarginBlockStart: ANCHOR,
    textWrap: "balance",
  }),
  // The page's description, under its title.
  lede: css({
    overflowWrap: BREAK,
    marginBlockEnd: space[8],
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    color: theme.mutedForeground,
    textWrap: "pretty",
  }),
  h2: css({
    overflowWrap: BREAK,
    fontFamily: font.heading,
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.medium,
    letterSpacing: letterSpacing.tight,
    marginBlockStart: space[12],
    marginBlockEnd: space[3],
    scrollMarginBlockStart: ANCHOR,
  }),
  h3: css({
    overflowWrap: BREAK,
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    fontWeight: fontWeight.medium,
    marginBlockStart: space[8],
    marginBlockEnd: space[2],
    scrollMarginBlockStart: ANCHOR,
  }),
  h4: css({
    overflowWrap: BREAK,
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
    fontWeight: fontWeight.semibold,
    marginBlockStart: space[6],
    marginBlockEnd: space[2],
    scrollMarginBlockStart: ANCHOR,
  }),
  // A heading links to itself: underlined under the pointer or the focus, with a `#` after it.
  anchor: css({ color: "inherit", textDecorationLine: "none" }),
  anchorText: css({
    textDecorationLine: {
      base: "none",
      ":is(a:hover > *)": "underline",
      ":is(a:focus-visible > *)": "underline",
    },
    textUnderlineOffset: "4px",
  }),
  anchorMark: css({
    marginInlineStart: space[2],
    color: theme.mutedForeground,
    opacity: {
      base: 0,
      ":is(a:hover > *)": 1,
      ":is(a:focus-visible > *)": 1,
    },
  }),
  // A heading that starts with a number ("2. Add the plugin") is a step: its number in a disc.
  numbered: css({ display: "flex", alignItems: "center", gap: space[3] }),
  number: css({
    display: "grid",
    flexShrink: 0,
    placeItems: "center",
    width: space[8],
    height: space[8],
    borderRadius: radius.full,
    backgroundColor: theme.muted,
    color: theme.foreground,
    fontFamily: fontFamily.mono,
    fontSize: fontSize.sm,
    lineHeight: "1",
    fontWeight: fontWeight.semibold,
  }),
  // A block of steps: each third-level heading in it is one, numbered by the browser, its
  // number in a disc on a line down the side from `md` up.
  steps: css({
    counterReset: "step",
    paddingBlockStart: space[2],
    marginInlineStart: { base: "0", [breakpoint.md]: space[4] },
    paddingInlineStart: { base: "0", [breakpoint.md]: space[8] },
    borderInlineStartWidth: { base: "0", [breakpoint.md]: "1px" },
    borderInlineStartStyle: "solid",
    borderInlineStartColor: theme.border,
  }),
  step: css({ position: "relative", counterIncrement: "step" }),
  disc: css({
    position: "absolute",
    insetInlineStart: "-50px",
    marginBlockStart: "-4px",
    display: { base: "none", [breakpoint.md]: "inline-flex" },
    alignItems: "center",
    justifyContent: "center",
    width: space[9],
    height: space[9],
    borderRadius: radius.full,
    boxShadow: `0 0 0 4px ${theme.background}`,
    backgroundColor: theme.muted,
    fontFamily: fontFamily.mono,
    fontSize: fontSize.base,
    lineHeight: "1",
    fontWeight: fontWeight.medium,
    "::before": { content: "counter(step)" },
  }),
  p: css({
    overflowWrap: BREAK,
    marginBlockEnd: space[4],
    fontSize: fontSize.base,
    lineHeight: "1.75",
  }),
  // A paragraph names no colour: it has the page's, a quote's in a quote, the alert's in a
  // callout. There it is the alert's size too, each paragraph closer to the next.
  pCallout: css({
    marginBlockEnd: { base: space[2], ":last-child": "0" },
    fontSize: "inherit",
    lineHeight: "1.625",
  }),
  // Underlined, quietly; the underline takes the text's colour under the pointer.
  a: css({
    fontWeight: fontWeight.medium,
    color: theme.foreground,
    textDecorationLine: "underline",
    textDecorationThickness: "1px",
    textUnderlineOffset: "4px",
    textDecorationColor: { base: theme.border, ":hover": theme.foreground },
    transitionProperty: "text-decoration-color",
    transitionDuration: "150ms",
  }),
  // A logo and its name are one label: a name of two words never breaks under its logo.
  withIcon: css({
    display: "inline-flex",
    alignItems: "center",
    gap: space["1.5"],
    whiteSpace: "nowrap",
  }),
  // One column that may be narrower than its content, so a long item wraps and does not widen
  // the page on a phone.
  list: css({
    overflowWrap: BREAK,
    marginBlockEnd: space[4],
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: space[2],
    paddingInlineStart: space[6],
    lineHeight: "1.75",
  }),
  ul: css({ listStyleType: "disc" }),
  ol: css({ listStyleType: "decimal" }),
  li: css({ paddingInlineStart: space[1] }),
  // A long string or path breaks where it must, and does not push a phone's page sideways.
  code: css({
    borderRadius: radius.sm,
    backgroundColor: alpha.muted50,
    paddingInline: space[1],
    paddingBlock: "0.125rem",
    fontFamily: fontFamily.mono,
    fontSize: "0.875em",
    color: theme.foreground,
    overflowWrap: "anywhere",
  }),
  // In a table's cell a name keeps to one line: `next-webpack` never breaks at its hyphen.
  codeCell: css({ whiteSpace: "nowrap", overflowWrap: "normal" }),
  blockquote: css({
    overflowWrap: BREAK,
    marginBlockEnd: space[4],
    borderInlineStartWidth: "2px",
    borderInlineStartStyle: "solid",
    borderInlineStartColor: theme.border,
    paddingInlineStart: space[4],
    color: theme.mutedForeground,
  }),
  image: css({
    maxWidth: "100%",
    height: "auto",
    borderRadius: radius.md,
    boxShadow: `0 0 0 1px ${theme.border}`,
  }),
  separator: css({ marginBlock: space[8] }),
  // A wide table scrolls in its own box, not the page.
  table: css({ marginBlockEnd: space[6], overflowX: "auto" }),
  // A table of prose wraps: the site's cells keep to one line, which suits a grid of data and
  // makes a cell of a sentence scroll the table sideways.
  cell: css({ whiteSpace: "normal", verticalAlign: "top" }),
  // Not `anywhere`: that lets a table shrink by breaking inside words, where it should scroll.
  cellText: css({
    paddingBlock: space["2.5"],
    lineHeight: "1.6",
    overflowWrap: "break-word",
  }),
}

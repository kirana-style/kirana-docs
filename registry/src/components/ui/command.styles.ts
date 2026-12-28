import { css, relation, select } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import { ctx } from "@/lib/kirana/context"
import {
  fontSize,
  fontSizeOf,
  fontWeight,
  leading,
  letterSpacing,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, radius, surface, theme } from "@/lib/kirana/tokens"
import { controlIcons } from "./control"

const { nova, vega, lyra, maia, mira, luma, rhea, sera } = axes.style

/** A row, read by its shortcut and its check (`group/command-item`). */
export const commandItemScope = relation("command-item")

const IN_DIALOG = ':is([data-slot="dialog-content"] *)'

const SELECTED = '[data-selected="true"]'
const FOCUSED = "[data-focused]"
const HIGHLIGHTED = "[data-highlighted]"
const DISABLED = ':is([data-disabled="true"], [data-disabled=""])'

const AFTER_START_ADDON =
  ':is([data-slot="input-group"]:has(> [data-align="inline-start"]) > *)'

export const command = {
  root: css({
    display: "flex",
    width: "100%",
    height: "100%",
    flexDirection: "column",
    overflow: "hidden",
    backgroundColor: theme.popover,
    color: theme.popoverForeground,
    borderRadius: {
      base: radius.xl,
      [lyra]: "0",
      [maia]: radius["4xl"],
      [luma]: radius["4xl"],
      [rhea]: radius["3xl"],
      [sera]: "0",
    },
    padding: { base: space[1], [lyra]: "0", [sera]: "0" },
  }),

  dialog: css({
    top: "calc(100% / 3)",
    translate: "-50% 0",
    overflow: "hidden",
    padding: "0",
    borderRadius: { [rhea]: radius["3xl"] },
  }),

  inputWrapper: css({
    paddingInline: { base: space[1], [lyra]: "0" },
    paddingTop: { base: space[1], [lyra]: "0" },
    paddingBottom: { base: "0", [sera]: space[1] },
    borderBottomWidth: { [lyra]: "1px" },
    borderBottomStyle: { [lyra]: "solid" },
    borderBottomColor: { [lyra]: theme.border },
  }),

  inputGroup: css({
    height: { [vega]: space[8], [mira]: space[8] },
    borderRadius: { [vega]: radius.lg },
    borderStyle: { [lyra]: "none" },
    boxShadow: { [vega]: "none" },
    backgroundColor: {
      "*": null,
      base: alpha.input30,
      [mira]: surface.controlSoft,
      [luma]: alpha.input50,
      [rhea]: alpha.input50,
      [sera]: "transparent",
    },
    paddingInline: { [sera]: space[3] },
  }),

  fieldAria: css({ display: "contents" }),

  inputIcon: css({ flexShrink: 0, opacity: 0.5 }),

  input: css({
    width: "100%",
    outlineStyle: "none",
    backgroundColor: "transparent",
    cursor: { ":disabled": "not-allowed" },
    opacity: { ":disabled": 0.5 },
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: lineHeight.xs,
      [mira]: leading.relaxed,
    },
    paddingInlineStart: {
      [AFTER_START_ADDON]: space["1.5"],
      [sera]: { base: space[2], [AFTER_START_ADDON]: space[2] },
    },
    paddingInlineEnd: { [sera]: space[2] },
    "::-webkit-search-cancel-button": { display: "none" },
  }),

  list: css({
    maxHeight: space[72],
    scrollPaddingBlock: { base: space[1], [lyra]: "0" },
    overflowX: "hidden",
    overflowY: "auto",
    outlineStyle: "none",
    scrollbarWidth: "none",
    "::-webkit-scrollbar": { display: "none" },
  }),

  empty: css({
    paddingBlock: space[6],
    textAlign: "center",
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: lineHeight.xs,
      [mira]: leading.relaxed,
    },
  }),

  group: css({
    overflow: "hidden",
    color: theme.foreground,
    padding: {
      base: space[1],
      [lyra]: "0",
      [luma]: space["1.5"],
      [sera]: space["1.5"],
    },
    [select.descendant("[cmdk-group-heading]")]: {
      color: theme.mutedForeground,
      fontSize: fontSize.xs,
      lineHeight: lineHeight.xs,
      fontWeight: {
        base: fontWeight.medium,
        [lyra]: "inherit",
        [sera]: fontWeight.semibold,
      },
      textTransform: { [sera]: "uppercase" },
      letterSpacing: { [sera]: letterSpacing.wider },
      paddingInline: {
        base: space[2],
        [maia]: space[3],
        [mira]: space["2.5"],
        [luma]: space[3],
        [sera]: space[3],
      },
      paddingBlock: {
        base: space["1.5"],
        [maia]: space[2],
        [luma]: space[2],
        [sera]: space[2],
      },
    },
  }),

  separator: css({
    height: "1px",
    width: { [vega]: "auto" },
    backgroundColor: {
      base: alpha.border50,
      [nova]: theme.border,
      [vega]: theme.border,
      [lyra]: theme.border,
    },
    marginInline: {
      base: `calc(${space[1]} * -1)`,
      [maia]: "0",
      [luma]: "0",
      [rhea]: "0",
      [sera]: `calc(${space["1.5"]} * -1)`,
    },
    marginBlock: {
      [maia]: space[1],
      [mira]: space[1],
      [luma]: space["1.5"],
      [rhea]: space[1],
      [sera]: space["1.5"],
    },
  }),

  item: css(commandItemScope.anchor, {
    position: "relative",
    display: "flex",
    cursor: "default",
    alignItems: "center",
    gap: space[2],
    outlineStyle: "none",
    userSelect: "none",
    ...controlIcons,
    [ctx.iconSize]: { base: "1rem", [mira]: "0.875rem", [sera]: "0.875rem" },
    borderRadius: {
      base: radius.sm,
      [IN_DIALOG]: radius.lg,
      [lyra]: { base: "0", [IN_DIALOG]: "0" },
      [maia]: { base: radius.lg, [IN_DIALOG]: radius["2xl"] },
      [mira]: { base: radius.md, [IN_DIALOG]: radius.md },
      [luma]: { base: radius["2xl"], [IN_DIALOG]: radius["3xl"] },
      [rhea]: { base: radius.xl, [IN_DIALOG]: radius["2xl"] },
      [sera]: { base: "0", [IN_DIALOG]: "0" },
    },
    paddingInline: {
      base: space[2],
      [maia]: space[3],
      [mira]: space["2.5"],
      [luma]: space[3],
      [sera]: space[3],
    },
    paddingBlock: {
      base: space["1.5"],
      [lyra]: space[2],
      [maia]: space[2],
      [luma]: space[2],
      [sera]: space[2],
    },
    minHeight: { [mira]: space[7], [rhea]: space[7] },
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: lineHeight.xs,
      [mira]: leading.relaxed,
    },
    fontWeight: { [luma]: fontWeight.medium },
    backgroundColor: {
      [SELECTED]: theme.muted,
      [FOCUSED]: theme.muted,
      [HIGHLIGHTED]: theme.muted,
    },
    color: {
      [SELECTED]: theme.foreground,
      [FOCUSED]: theme.foreground,
      [HIGHLIGHTED]: theme.foreground,
    },
    pointerEvents: { [DISABLED]: "none" },
    opacity: { [DISABLED]: 0.5 },
  }),

  itemIndicator: css({
    marginInlineStart: "auto",
    opacity: { base: 0, [commandItemScope.within('[data-checked="true"]')]: 1 },
    display: {
      [commandItemScope.within(':has([data-slot="command-shortcut"])')]: "none",
    },
  }),

  shortcut: css({
    marginInlineStart: "auto",
    fontSize: { base: fontSize.xs, [mira]: fontSizeOf("0.625rem") },
    lineHeight: { base: lineHeight.xs, [mira]: "inherit" },
    letterSpacing: letterSpacing.widest,
    color: {
      base: theme.mutedForeground,
      [commandItemScope.within(SELECTED)]: theme.foreground,
      [commandItemScope.within(FOCUSED)]: theme.foreground,
      [commandItemScope.within(HIGHLIGHTED)]: theme.foreground,
    },
  }),
}

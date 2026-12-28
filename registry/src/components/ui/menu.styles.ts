import { css, relation } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import { ctx, menuCtx } from "@/lib/kirana/context"
import {
  blur,
  fontSize,
  fontSizeOf,
  fontWeight,
  leading,
  letterSpacing,
  lineHeight,
  shadow,
  space,
  spacing,
  zIndex,
} from "@/lib/kirana/scales"
import { item, when } from "@/lib/kirana/states"
import { alpha, radius, surface, theme } from "@/lib/kirana/tokens"
import { controlIcons } from "./control"
import { AVAILABLE_HEIGHT } from "./overlay.styles"

const { nova, vega, lyra, maia, mira, luma, rhea, sera } = axes.style
const { inverted, translucent } = axes.menuColor

/** A menu row, read by its shortcut (`group/dropdown-menu-item`). */
export const menuRow = relation("menu-row")

/** `ring-1 ring-foreground/10` composed before the drop shadow, as Tailwind composes them. */
export const ringAndShadow = (ring: string, drop: string) =>
  `0 0 0 1px ${ring}, ${drop}`

const ROW_INLINE = {
  base: space["1.5"],
  [vega]: space[2],
  [lyra]: space[2],
  [maia]: space[3],
  [mira]: space[2],
  [luma]: space[3],
  [rhea]: space[2],
  [sera]: space[3],
}

export const INSET = {
  base: space[7],
  [vega]: space[8],
  [maia]: spacing(9.5),
  [mira]: spacing(7.5),
  [luma]: spacing(9.5),
  [sera]: spacing(9.5),
}

const FAINT_SEPARATOR = {
  base: alpha.border50,
  [axes.menuColor.translucent]: alpha.foreground5,
}

export const menuPositioner = css({
  isolation: "isolate",
  zIndex: zIndex.popover,
  outlineStyle: "none",
})

/** The popup itself: solid, inverted or glass by the menu colour. Padding is the menu's own. */
export const menuSurface = css({
  zIndex: zIndex.popover,
  maxHeight: AVAILABLE_HEIGHT,
  overflowX: "hidden",
  overflowY: "auto",
  outlineStyle: "none",
  color: theme.popoverForeground,
  borderRadius: {
    base: radius.lg,
    [vega]: radius.md,
    [lyra]: "0",
    [maia]: radius["2xl"],
    [luma]: radius["3xl"],
    [rhea]: radius["2xl"],
    [sera]: "0",
  },
  boxShadow: {
    base: ringAndShadow(alpha.foreground10, shadow.md),
    [maia]: ringAndShadow(alpha.foreground5, shadow["2xl"]),
    [luma]: ringAndShadow(surface.ringSoft, shadow.lg),
    [rhea]: ringAndShadow(surface.ringSoft, shadow.lg),
  },
  ...controlIcons,

  colorScheme: { [inverted]: "dark" },

  position: { [translucent]: "relative" },
  backgroundColor: { base: theme.popover, [translucent]: alpha.popover70 },
  transitionProperty: { [translucent]: "none" },
  [menuCtx.highlight]: { [translucent]: alpha.foreground10 },
  [menuCtx.destructive]: { [translucent]: theme.accentForeground },
  [menuCtx.destructiveHighlight]: { [translucent]: alpha.foreground10 },
  [menuCtx.separator]: {
    [translucent]: alpha.foreground5,
    [maia]: FAINT_SEPARATOR,
    [mira]: FAINT_SEPARATOR,
    [sera]: FAINT_SEPARATOR,
  },
  backdropFilter: { [translucent]: `blur(${blur["2xl"]}) saturate(150%)` },
})

export const menuList = css({
  maxHeight: "inherit",
  overflowX: "hidden",
  overflowY: "auto",
  outlineStyle: "none",
})

export const menuRowBase = css(menuRow.anchor, {
  position: "relative",
  display: "flex",
  cursor: "default",
  alignItems: "center",
  outlineStyle: "none",
  userSelect: "none",
  pointerEvents: { ...when(item.disabled, "none") },
  opacity: { ...when(item.disabled, 0.5) },
  ...controlIcons,
  [ctx.iconSize]: { base: "1rem", [mira]: "0.875rem", [sera]: "0.875rem" },

  gap: {
    base: space["1.5"],
    [vega]: space[2],
    [lyra]: space[2],
    [maia]: space["2.5"],
    [mira]: space[2],
    [luma]: space["2.5"],
    [rhea]: space[2],
    [sera]: space["2.5"],
  },
  borderRadius: {
    base: radius.md,
    [vega]: radius.sm,
    [lyra]: "0",
    [maia]: radius.xl,
    [luma]: radius["2xl"],
    [rhea]: radius.xl,
    [sera]: "0",
  },
  paddingBlock: {
    base: space[1],
    [vega]: space["1.5"],
    [lyra]: space[2],
    [maia]: space[2],
    [luma]: space[2],
    [rhea]: space["1.5"],
    [sera]: space[2],
  },
  minHeight: { [mira]: space[7], [rhea]: space[7] },
  fontSize: {
    base: fontSize.sm,
    [lyra]: fontSize.xs,
    [mira]: fontSize.xs,
    [sera]: fontSize.xs,
  },
  lineHeight: {
    base: lineHeight.sm,
    [lyra]: lineHeight.xs,
    [mira]: leading.relaxed,
    [sera]: lineHeight.xs,
  },
  fontWeight: { [luma]: fontWeight.medium, [sera]: fontWeight.medium },
  textTransform: { [sera]: "uppercase" },
  letterSpacing: { [sera]: letterSpacing.wider },
  backgroundColor: {
    ":focus": menuCtx.highlight,
    ...when(item.highlighted, menuCtx.highlight),
  },
  color: {
    ":focus": theme.accentForeground,
    ...when(item.highlighted, theme.accentForeground),
  },
})

/** A plain row's sides, and its inset. */
export const menuRowPadding = css({
  paddingInlineEnd: ROW_INLINE,
  paddingInlineStart: { ...ROW_INLINE, "[data-inset]": INSET },
})

/** A row with a trailing check (`pr-8`): checkbox and radio items, select items. */
export const menuCheckableRowPadding = css({
  paddingBlock: { [mira]: space["1.5"] },
  lineHeight: { [mira]: lineHeight.xs },
  paddingInlineEnd: space[8],
  paddingInlineStart: { ...ROW_INLINE, "[data-inset]": INSET },
})

/** `data-[variant=destructive]`: a destructive row, tinted rather than highlighted. */
export const menuRowDestructive = css({
  color: {
    base: menuCtx.destructive,
    ":focus": menuCtx.destructive,
    ...when(item.highlighted, menuCtx.destructive),
  },
  backgroundColor: {
    ":focus": menuCtx.destructiveHighlight,
    ...when(item.highlighted, menuCtx.destructiveHighlight),
  },
})

export const menuIndicator = css({
  pointerEvents: "none",
  position: "absolute",
  insetInlineEnd: space[2],
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
})

export const menuLabel = css({
  color: theme.mutedForeground,
  fontSize: fontSize.xs,
  lineHeight: lineHeight.xs,
  paddingInlineEnd: ROW_INLINE,
  paddingInlineStart: { ...ROW_INLINE, "[data-inset]": INSET },
  paddingBlock: {
    base: space[1],
    [vega]: space["1.5"],
    [lyra]: space[2],
    [maia]: space["2.5"],
    [mira]: space["1.5"],
    [luma]: space["2.5"],
    [sera]: space[2],
  },
  fontWeight: { [sera]: fontWeight.semibold },
  textTransform: { [sera]: "uppercase" },
  letterSpacing: { [sera]: letterSpacing.wider },
})

export const menuSeparator = css({
  height: "1px",
  marginInline: {
    base: `calc(${space[1]} * -1)`,
    [luma]: `calc(${space["1.5"]} * -1)`,
    [sera]: `calc(${space["1.5"]} * -1)`,
  },
  marginBlock: {
    [nova]: space[1],
    [vega]: space[1],
    [maia]: space[1],
    [mira]: space[1],
    [luma]: space["1.5"],
    [rhea]: space[1],
    [sera]: space["1.5"],
  },
  backgroundColor: menuCtx.separator,
})

export const menuShortcut = css({
  marginInlineStart: "auto",
  fontSize: { base: fontSize.xs, [mira]: fontSizeOf("0.625rem") },
  lineHeight: { base: lineHeight.xs, [mira]: "inherit" },
  letterSpacing: letterSpacing.widest,
  color: {
    base: theme.mutedForeground,
    [menuRow.within(":focus")]: theme.accentForeground,
  },
})

/** For a component that wants a label's weight. */
export const menuLabelWeight = css({
  fontWeight: { [nova]: fontWeight.medium, [vega]: fontWeight.medium },
})

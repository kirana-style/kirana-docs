import { css, recipe } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import { ctx } from "@/lib/kirana/context"
import {
  duration,
  easing,
  fontSize,
  fontSizeOf,
  fontWeight,
  leading,
  letterSpacing,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, radius, surface, theme } from "@/lib/kirana/tokens"
import { controlIcons, controlShadow, focusRing, laterRings } from "./control"
import {
  IN_BUTTON_GROUP,
  FOCUSED_IN_BUTTON_GROUP,
  joinedInButtonGroup,
} from "./scope.styles"

const { nova, vega, lyra, maia, mira, luma, rhea, sera } = axes.style

const cappedRadius = (novaCap: string, vegaCap: string, miraValue: string) => ({
  base: `min(${radius.md}, ${novaCap})`,
  [nova]: { [IN_BUTTON_GROUP]: radius.lg },
  [vega]: {
    base: `min(${radius.md}, ${vegaCap})`,
    [IN_BUTTON_GROUP]: radius.md,
  },
  [lyra]: "0",
  [maia]: radius["4xl"],
  [mira]: miraValue,
  [luma]: radius["4xl"],
  [rhea]: radius["2xl"],
  [sera]: "0",
})

const inlinePadding = (
  side: "inline-start" | "inline-end",
  rest: Record<string, string>,
  withIcon: Record<string, string>
) => ({
  ...rest,
  [`:has([data-icon="${side}"])`]: withIcon,
})

export const button = recipe({
  base: {
    display: "inline-flex",
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    whiteSpace: "nowrap",
    outlineStyle: "none",
    userSelect: "none",
    transitionProperty:
      "color, background-color, border-color, box-shadow, translate",
    transitionDuration: duration[150],
    transitionTimingFunction: easing.inOut,
    pointerEvents: { ":disabled": "none" },
    opacity: { ":disabled": 0.5 },
    ...controlIcons,
    [ctx.iconSize]: { base: "1rem", [sera]: "0.875rem" },

    borderWidth: "1px",
    borderStyle: "solid",
    backgroundClip: "padding-box",
    borderRadius: {
      base: radius.lg,
      [vega]: radius.md,
      [lyra]: "0",
      [maia]: radius["4xl"],
      [mira]: radius.md,
      [luma]: radius["4xl"],
      [rhea]: radius["2xl"],
      [sera]: "0",
    },
    ...joinedInButtonGroup,
    ...FOCUSED_IN_BUTTON_GROUP,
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
    fontWeight: { base: fontWeight.medium, [sera]: fontWeight.semibold },
    textTransform: { [sera]: "uppercase" },
    letterSpacing: { [sera]: letterSpacing.widest },
    translate: { ":not([aria-haspopup]):active": "0 1px" },
    borderColor: {
      base: "transparent",
      ":focus-visible": theme.ring,
      '[aria-invalid="true"]': surface.borderInvalid,
    },
    boxShadow: {
      ":focus-visible": focusRing(alpha.ring50, laterRings(alpha.ring30)),
      '[aria-invalid="true"]': focusRing(surface.ringInvalid),
    },
  },
  variants: {
    variant: {
      default: {
        backgroundColor: { base: theme.primary, ":hover": alpha.primary80 },
        color: theme.primaryForeground,
      },
      outline: {
        borderColor: {
          base: surface.outlineBorder,
          [maia]: theme.border,
          [mira]: theme.border,
          [luma]: theme.border,
          [rhea]: theme.border,
          [sera]: theme.border,
          ":focus-visible": theme.ring,
          '[aria-invalid="true"]': surface.borderInvalid,
        },
        backgroundColor: {
          base: surface.outlineBackground,
          ":hover": surface.outlineHover,
          '[aria-expanded="true"]': {
            base: surface.outlineExpanded,
            ":hover": surface.outlineHover,
          },
          [maia]: {
            base: alpha.input30,
            ":hover": alpha.input50,
            '[aria-expanded="true"]': {
              base: theme.muted,
              ":hover": theme.muted,
            },
          },
          [mira]: {
            base: surface.control,
            ":hover": surface.outlineHoverInput,
            '[aria-expanded="true"]': {
              base: surface.outlineExpanded,
              ":hover": surface.outlineExpanded,
            },
          },
          [luma]: {
            base: surface.outlineQuiet,
            ":hover": surface.outlineQuietHover,
            '[aria-expanded="true"]': {
              base: surface.outlineQuietExpanded,
              ":hover": surface.outlineQuietHover,
            },
          },
          [rhea]: {
            base: surface.outlineQuiet,
            ":hover": surface.outlineQuietHover,
            '[aria-expanded="true"]': {
              base: surface.outlineQuietExpanded,
              ":hover": surface.outlineQuietHover,
            },
          },
          [sera]: {
            base: "transparent",
            ":hover": surface.outlineQuietHover,
            '[aria-expanded="true"]': {
              base: theme.muted,
              ":hover": surface.outlineQuietHover,
            },
          },
        },
        color: {
          ":hover": theme.foreground,
          '[aria-expanded="true"]': theme.foreground,
        },
        boxShadow: controlShadow(
          alpha.ring50,
          surface.ringInvalid,
          laterRings(alpha.ring30)
        ),
      },
      secondary: {
        backgroundColor: {
          base: theme.secondary,
          ":hover": `color-mix(in oklch, ${theme.secondary}, ${theme.foreground} 5%)`,
          '[aria-expanded="true"]': theme.secondary,
        },
        color: theme.secondaryForeground,
      },
      ghost: {
        backgroundColor: {
          ":hover": surface.hover,
          '[aria-expanded="true"]': {
            base: theme.muted,
            ":hover": surface.hover,
          },
        },
        color: {
          ":hover": theme.foreground,
          '[aria-expanded="true"]': theme.foreground,
        },
      },
      destructive: {
        backgroundColor: {
          base: surface.destructiveSoft,
          ":hover": surface.destructiveSoftHover,
        },
        color: theme.destructive,
        borderColor: { ":focus-visible": alpha.destructive40 },
        boxShadow: {
          ":focus-visible": focusRing(surface.ringInvalid),
        },
      },
      link: {
        color: theme.primary,
        textUnderlineOffset: "4px",
        textDecorationLine: { ":hover": "underline", [sera]: "underline" },
      },
    },
    size: {
      default: {
        height: {
          base: space[8],
          [vega]: space[9],
          [maia]: space[9],
          [mira]: space[7],
          [luma]: space[9],
          [sera]: space[10],
        },
        gap: { base: space["1.5"], [mira]: space[1] },
        paddingInlineStart: inlinePadding(
          "inline-start",
          {
            base: space["2.5"],
            [maia]: space[3],
            [mira]: space[2],
            [luma]: space[3],
            [rhea]: space[3],
            [sera]: space[6],
          },
          {
            base: space[2],
            [maia]: space["2.5"],
            [mira]: space["1.5"],
            [luma]: space["2.5"],
            [rhea]: space["2.5"],
            [sera]: space[4],
          }
        ),
        paddingInlineEnd: inlinePadding(
          "inline-end",
          {
            base: space["2.5"],
            [maia]: space[3],
            [mira]: space[2],
            [luma]: space[3],
            [rhea]: space[3],
            [sera]: space[6],
          },
          {
            base: space[2],
            [maia]: space["2.5"],
            [mira]: space["1.5"],
            [luma]: space["2.5"],
            [rhea]: space["2.5"],
            [sera]: space[4],
          }
        ),
        [ctx.iconSize]: { [mira]: "0.875rem" },
      },
      xs: {
        height: { base: space[6], [mira]: space[5], [sera]: space[7] },
        gap: space[1],
        borderRadius: cappedRadius("10px", "8px", radius.sm),
        paddingInlineStart: inlinePadding(
          "inline-start",
          {
            base: space[2],
            [maia]: space["2.5"],
            [luma]: space["2.5"],
            [rhea]: space["2.5"],
            [sera]: space[3],
          },
          {
            base: space["1.5"],
            [maia]: space[2],
            [luma]: space[2],
            [rhea]: space[2],
            [sera]: space[2],
          }
        ),
        paddingInlineEnd: inlinePadding(
          "inline-end",
          {
            base: space[2],
            [maia]: space["2.5"],
            [luma]: space["2.5"],
            [rhea]: space["2.5"],
            [sera]: space[3],
          },
          {
            base: space["1.5"],
            [maia]: space[2],
            [luma]: space[2],
            [rhea]: space[2],
            [sera]: space[2],
          }
        ),
        fontSize: { base: fontSize.xs, [mira]: fontSizeOf("0.625rem") },
        lineHeight: { base: lineHeight.xs, [mira]: "inherit" },
        [ctx.iconSize]: {
          base: "0.75rem",
          [mira]: "0.625rem",
          [sera]: "0.75rem",
        },
      },
      sm: {
        height: {
          base: space[7],
          [vega]: space[8],
          [maia]: space[8],
          [mira]: space[6],
          [luma]: space[8],
          [sera]: space[9],
        },
        gap: space[1],
        borderRadius: cappedRadius("12px", "10px", radius.md),
        paddingInlineStart: inlinePadding(
          "inline-start",
          {
            base: space["2.5"],
            [maia]: space[3],
            [mira]: space[2],
            [luma]: space[3],
            [rhea]: space[3],
            [sera]: space[4],
          },
          {
            base: space["1.5"],
            [maia]: space[2],
            [luma]: space[2],
            [rhea]: space[2],
            [sera]: space[3],
          }
        ),
        paddingInlineEnd: inlinePadding(
          "inline-end",
          {
            base: space["2.5"],
            [maia]: space[3],
            [mira]: space[2],
            [luma]: space[3],
            [rhea]: space[3],
            [sera]: space[4],
          },
          {
            base: space["1.5"],
            [maia]: space[2],
            [luma]: space[2],
            [rhea]: space[2],
            [sera]: space[3],
          }
        ),
        fontSize: {
          base: fontSizeOf("0.8rem"),
          [vega]: fontSize.sm,
          [maia]: fontSize.sm,
          [luma]: fontSize.sm,
          [rhea]: fontSize.sm,
        },
        lineHeight: {
          base: "inherit",
          [vega]: lineHeight.sm,
          [maia]: lineHeight.sm,
          [luma]: lineHeight.sm,
          [rhea]: lineHeight.sm,
        },
        [ctx.iconSize]: {
          base: "0.875rem",
          [vega]: "1rem",
          [maia]: "1rem",
          [mira]: "0.75rem",
          [luma]: "1rem",
          [rhea]: "1rem",
        },
      },
      lg: {
        height: {
          base: space[9],
          [vega]: space[10],
          [maia]: space[10],
          [mira]: space[8],
          [luma]: space[10],
          [sera]: space[11],
        },
        gap: { base: space["1.5"], [mira]: space[1] },
        paddingInlineStart: inlinePadding(
          "inline-start",
          {
            base: space["2.5"],
            [maia]: space[4],
            [luma]: space[4],
            [rhea]: space[4],
            [sera]: space[8],
          },
          {
            base: space[2],
            [maia]: space[3],
            [luma]: space[3],
            [rhea]: space[3],
            [sera]: space[5],
          }
        ),
        paddingInlineEnd: inlinePadding(
          "inline-end",
          {
            base: space["2.5"],
            [maia]: space[4],
            [luma]: space[4],
            [rhea]: space[4],
            [sera]: space[8],
          },
          {
            base: space[2],
            [maia]: space[3],
            [luma]: space[3],
            [rhea]: space[3],
            [sera]: space[5],
          }
        ),
      },
      icon: {
        width: {
          base: space[8],
          [vega]: space[9],
          [maia]: space[9],
          [mira]: space[7],
          [luma]: space[9],
          [sera]: space[10],
        },
        height: {
          base: space[8],
          [vega]: space[9],
          [maia]: space[9],
          [mira]: space[7],
          [luma]: space[9],
          [sera]: space[10],
        },
        [ctx.iconSize]: { [mira]: "0.875rem" },
      },
      "icon-xs": {
        width: { base: space[6], [mira]: space[5], [sera]: space[7] },
        height: { base: space[6], [mira]: space[5], [sera]: space[7] },
        borderRadius: cappedRadius("10px", "8px", radius.sm),
        [ctx.iconSize]: {
          base: "0.75rem",
          [mira]: "0.625rem",
          [sera]: "0.75rem",
        },
      },
      "icon-sm": {
        width: {
          base: space[7],
          [vega]: space[8],
          [maia]: space[8],
          [mira]: space[6],
          [luma]: space[8],
          [sera]: space[9],
        },
        height: {
          base: space[7],
          [vega]: space[8],
          [maia]: space[8],
          [mira]: space[6],
          [luma]: space[8],
          [sera]: space[9],
        },
        borderRadius: cappedRadius("12px", "10px", radius.md),
        [ctx.iconSize]: { [mira]: "0.75rem" },
      },
      "icon-lg": {
        width: {
          base: space[9],
          [vega]: space[10],
          [maia]: space[10],
          [mira]: space[8],
          [luma]: space[10],
          [sera]: space[11],
        },
        height: {
          base: space[9],
          [vega]: space[10],
          [maia]: space[10],
          [mira]: space[8],
          [luma]: space[10],
          [sera]: space[11],
        },
      },
    },
  },
  defaultVariants: { variant: "default", size: "default" },
})

/**
 * Text given to a button, trimmed to its capitals so they sit centred: a flex container centres
 * the line box, not the capitals, and Chrome's whole-pixel baseline moved them up to 2px. Kept
 * from kirana-ui's earlier port; browsers without `text-box` show the untrimmed text.
 */
export const buttonLabel = css({ textBox: "trim-both cap alphabetic" })

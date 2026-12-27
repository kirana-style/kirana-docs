import { css } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import {
  breakpoint,
  duration,
  fontSize,
  leading,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, radius, surface, theme } from "@/lib/kirana/tokens"
import { controlShadow, controlTransition, laterRings } from "./control"
import { fullInField } from "./field-scope.styles"

const { nova, vega, lyra, maia, mira, luma, rhea, sera } = axes.style

export const textarea = css({
  display: "flex",
  fieldSizing: "content",
  minHeight: space[16],
  width: fullInField,
  outlineStyle: "none",
  ...controlTransition,
  transitionProperty: {
    base: "color, background-color, border-color",
    [vega]: "color, box-shadow",
    [luma]: "color, box-shadow, background-color",
    [rhea]: "color, box-shadow",
    [sera]: "color, border-color",
  },
  transitionDuration: { base: duration[150], [rhea]: duration[200] },
  cursor: { ":disabled": "not-allowed" },
  opacity: { ":disabled": 0.5 },
  resize: {
    [maia]: "none",
    [mira]: "none",
    [luma]: "none",
    [rhea]: "none",
    [sera]: "none",
  },

  paddingInline: {
    base: space["2.5"],
    [maia]: space[3],
    [mira]: space[2],
    [luma]: space[3],
    [sera]: "0",
  },
  paddingBlock: {
    base: space[2],
    [maia]: space[3],
    [luma]: space[3],
    [sera]: space[3],
  },
  borderRadius: {
    [nova]: radius.lg,
    [vega]: radius.md,
    [lyra]: "0",
    [maia]: radius.xl,
    [mira]: radius.md,
    [luma]: radius["2xl"],
    [rhea]: radius["2xl"],
    [sera]: "0",
  },
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: {
    base: theme.input,
    ":focus-visible": theme.ring,
    '[aria-invalid="true"]': surface.borderInvalid,
    [luma]: {
      base: "transparent",
      ":focus-visible": theme.ring,
      '[aria-invalid="true"]': surface.borderInvalid,
    },
    [rhea]: {
      base: "transparent",
      ":focus-visible": theme.ring,
      '[aria-invalid="true"]': surface.borderInvalid,
    },
    [sera]: {
      base: "transparent",
      ":focus-visible": "transparent",
      '[aria-invalid="true"]': "transparent",
    },
  },
  borderBottomColor: {
    [sera]: {
      base: theme.input,
      ":focus-visible": theme.ring,
      '[aria-invalid="true"]': surface.borderInvalid,
    },
  },
  boxShadow: controlShadow(
    alpha.ring50,
    surface.ringInvalid,
    laterRings(alpha.ring30, { sera: "none" }),
    laterRings(surface.ringInvalid, { sera: "none" })
  ),
  backgroundColor: {
    base: surface.control,
    ":disabled": surface.controlDisabled,
    [vega]: { ":disabled": surface.control },
    [maia]: { base: alpha.input30, ":disabled": alpha.input30 },
    [mira]: { base: surface.controlSoft, ":disabled": surface.controlSoft },
    [luma]: { base: alpha.input50, ":disabled": alpha.input50 },
    [rhea]: { base: alpha.input50, ":disabled": alpha.input50 },
    [sera]: { base: "transparent", ":disabled": "transparent" },
  },
  fontSize: {
    base: fontSize.base,
    [breakpoint.md]: fontSize.sm,
    [lyra]: { base: fontSize.xs, [breakpoint.md]: fontSize.xs },
    [mira]: { base: fontSize.sm, [breakpoint.md]: fontSize.xs },
  },
  lineHeight: {
    base: lineHeight.base,
    [breakpoint.md]: lineHeight.sm,
    [lyra]: { base: lineHeight.xs, [breakpoint.md]: lineHeight.xs },
    [mira]: { base: lineHeight.sm, [breakpoint.md]: leading.relaxed },
  },

  "::placeholder": { color: theme.mutedForeground },
})

import { css } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import {
  breakpoint,
  duration,
  fontSize,
  fontWeight,
  leading,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, radius, surface, theme } from "@/lib/kirana/tokens"
import { controlShadow, controlTransition, laterRings } from "./control"
import { fullInField } from "./field-scope.styles"
import {
  BUTTON_GROUP_CHILD,
  IN_OUTLINE_BUTTON_GROUP,
  FOCUSED_IN_BUTTON_GROUP,
  joinedInButtonGroup,
} from "./scope.styles"

const { nova, vega, lyra, maia, mira, luma, rhea, sera } = axes.style

export const input = css({
  width: fullInField,
  minWidth: 0,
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
  pointerEvents: { ":disabled": "none" },
  cursor: { ":disabled": "not-allowed" },
  opacity: { ":disabled": 0.5 },

  height: {
    base: space[8],
    [vega]: space[9],
    [maia]: space[9],
    [mira]: space[7],
    [luma]: space[9],
    [sera]: space[10],
  },
  paddingInline: {
    base: space["2.5"],
    [maia]: space[3],
    [mira]: space[2],
    [luma]: space[3],
    [sera]: { base: "0", [BUTTON_GROUP_CHILD]: space[4] },
  },
  paddingBlock: { base: space[1], [mira]: space["0.5"] },
  flex: { [BUTTON_GROUP_CHILD]: "1 1 0%" },
  borderRadius: {
    [nova]: radius.lg,
    [vega]: radius.md,
    [lyra]: "0",
    [maia]: radius["4xl"],
    [mira]: radius.md,
    [luma]: radius["3xl"],
    [rhea]: radius["2xl"],
  },
  ...joinedInButtonGroup,
  ...FOCUSED_IN_BUTTON_GROUP,
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: {
    base: theme.input,
    ":focus-visible": theme.ring,
    '[aria-invalid="true"]': surface.borderInvalid,
    [luma]: {
      base: "transparent",
      [IN_OUTLINE_BUTTON_GROUP]: {
        base: theme.border,
        ":focus-visible": theme.ring,
      },
      ":focus-visible": theme.ring,
      '[aria-invalid="true"]': surface.borderInvalid,
    },
    [rhea]: {
      base: "transparent",
      [IN_OUTLINE_BUTTON_GROUP]: {
        base: theme.border,
        ":focus-visible": theme.ring,
      },
      ":focus-visible": theme.ring,
      '[aria-invalid="true"]': surface.borderInvalid,
    },
    [sera]: {
      base: "transparent",
      [IN_OUTLINE_BUTTON_GROUP]: {
        base: theme.border,
        ":focus-visible": theme.ring,
      },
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
  "::file-selector-button": {
    display: "inline-flex",
    height: {
      base: space[6],
      [vega]: space[7],
      [maia]: space[7],
      [luma]: space[7],
      [sera]: space[7],
    },
    borderWidth: 0,
    backgroundColor: "transparent",
    color: theme.foreground,
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: lineHeight.xs,
      [mira]: leading.relaxed,
    },
    fontWeight: fontWeight.medium,
  },
})

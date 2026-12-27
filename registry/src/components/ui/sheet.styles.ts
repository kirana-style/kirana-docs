import { css, keyframes } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import {
  blur,
  breakpoint,
  containerSize,
  duration,
  easing,
  fontSize,
  fontWeight,
  leading,
  letterSpacing,
  lineHeight,
  shadow,
  space,
  zIndex,
} from "@/lib/kirana/scales"
import { overlay, presence, when } from "@/lib/kirana/states"
import { font, theme } from "@/lib/kirana/tokens"

const { nova, vega, lyra, maia, mira, luma, rhea, sera } = axes.style

const TRAVEL = "2.5rem"

const slide = (away: string) => ({
  base: "0",
  ...when(overlay.starting, away),
  ...when(overlay.ending, away),
})

const fadeIn = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } })
const fadeOut = keyframes({ from: { opacity: 1 }, to: { opacity: 0 } })
const enterTop = keyframes({
  from: { opacity: 0, translate: `0 -${TRAVEL}` },
  to: { opacity: 1, translate: "0" },
})
const exitTop = keyframes({
  from: { opacity: 1, translate: "0" },
  to: { opacity: 0, translate: `0 -${TRAVEL}` },
})
const enterRight = keyframes({
  from: { opacity: 0, translate: `${TRAVEL} 0` },
  to: { opacity: 1, translate: "0" },
})
const exitRight = keyframes({
  from: { opacity: 1, translate: "0" },
  to: { opacity: 0, translate: `${TRAVEL} 0` },
})
const enterBottom = keyframes({
  from: { opacity: 0, translate: `0 ${TRAVEL}` },
  to: { opacity: 1, translate: "0" },
})
const exitBottom = keyframes({
  from: { opacity: 1, translate: "0" },
  to: { opacity: 0, translate: `0 ${TRAVEL}` },
})
const enterLeft = keyframes({
  from: { opacity: 0, translate: `-${TRAVEL} 0` },
  to: { opacity: 1, translate: "0" },
})
const exitLeft = keyframes({
  from: { opacity: 1, translate: "0" },
  to: { opacity: 0, translate: `-${TRAVEL} 0` },
})

const EDGE = "1px"

const BAND_PADDING = {
  base: space[4],
  [maia]: space[6],
  [mira]: space[6],
  [luma]: space[6],
  [rhea]: space[6],
  [sera]: space[8],
}

export const sheet = {
  overlay: css({
    position: "fixed",
    inset: 0,
    zIndex: zIndex.overlay,
    transitionProperty: "opacity",
    transitionDuration: duration[150],
    transitionTimingFunction: easing.inOut,
    animationDuration: duration[150],
    animationTimingFunction: easing.inOut,
    animationName: {
      ...when(presence.open, fadeIn),
      ...when(presence.closed, fadeOut),
    },
    opacity: {
      base: 1,
      ...when(overlay.starting, 0),
      ...when(overlay.ending, 0),
    },
    backgroundColor: {
      base: "rgb(0 0 0 / 0.1)",
      [maia]: "rgb(0 0 0 / 0.8)",
      [mira]: "rgb(0 0 0 / 0.8)",
      [luma]: "rgb(0 0 0 / 0.3)",
      [rhea]: "rgb(0 0 0 / 0.3)",
      [sera]: "rgb(0 0 0 / 0.2)",
    },
    backdropFilter: {
      base: `blur(${blur.xs})`,
      [luma]: `blur(${blur.sm})`,
      [rhea]: `blur(${blur.sm})`,
      [sera]: `blur(${blur.sm})`,
    },
    fontSize: { [lyra]: fontSize.xs },
    lineHeight: { [lyra]: leading.relaxed },
  }),

  content: css({
    position: "fixed",
    zIndex: zIndex.popover,
    display: "flex",
    flexDirection: "column",
    backgroundColor: theme.popover,
    backgroundClip: "padding-box",
    color: theme.popoverForeground,
    outlineStyle: "none",
    gap: { [nova]: space[4], [vega]: space[4] },
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: leading.relaxed,
      [mira]: leading.relaxed,
    },
    boxShadow: {
      base: shadow.lg,
      [luma]: shadow.xl,
      [rhea]: shadow.xl,
      [sera]: shadow.md,
    },
    transitionProperty: "opacity, translate",
    transitionDuration: duration[200],
    transitionTimingFunction: easing.inOut,
    animationDuration: duration[200],
    animationTimingFunction: easing.inOut,
    opacity: {
      base: 1,
      ...when(overlay.starting, 0),
      ...when(overlay.ending, 0),
    },
    borderColor: theme.border,
  }),

  side: {
    top: css({
      top: 0,
      left: 0,
      right: 0,
      height: "auto",
      borderBottomWidth: EDGE,
      translate: slide(`0 -${TRAVEL}`),
      animationName: {
        ...when(presence.open, enterTop),
        ...when(presence.closed, exitTop),
      },
    }),
    right: css({
      top: 0,
      bottom: 0,
      right: 0,
      height: "100%",
      width: "75%",
      maxWidth: { [breakpoint.sm]: containerSize.sm },
      borderLeftWidth: EDGE,
      translate: slide(`${TRAVEL} 0`),
      animationName: {
        ...when(presence.open, enterRight),
        ...when(presence.closed, exitRight),
      },
    }),
    bottom: css({
      bottom: 0,
      left: 0,
      right: 0,
      height: "auto",
      borderTopWidth: EDGE,
      translate: slide(`0 ${TRAVEL}`),
      animationName: {
        ...when(presence.open, enterBottom),
        ...when(presence.closed, exitBottom),
      },
    }),
    left: css({
      top: 0,
      bottom: 0,
      left: 0,
      height: "100%",
      width: "75%",
      maxWidth: { [breakpoint.sm]: containerSize.sm },
      borderRightWidth: EDGE,
      translate: slide(`-${TRAVEL} 0`),
      animationName: {
        ...when(presence.open, enterLeft),
        ...when(presence.closed, exitLeft),
      },
    }),
  },

  inner: css({
    display: "inherit",
    height: "100%",
    maxHeight: "inherit",
    flexDirection: "inherit",
    gap: "inherit",
    outlineStyle: "none",
  }),

  close: css({
    position: "absolute",
    top: { base: space[4], [nova]: space[3], [lyra]: space[3] },
    insetInlineEnd: { base: space[4], [nova]: space[3], [lyra]: space[3] },
    backgroundColor: {
      [luma]: theme.secondary,
      [rhea]: theme.secondary,
      [sera]: theme.secondary,
    },
  }),

  header: css({
    display: "flex",
    flexDirection: "column",
    gap: { base: space["1.5"], [nova]: space["0.5"], [lyra]: space["0.5"] },
    padding: BAND_PADDING,
  }),

  footer: css({
    marginTop: "auto",
    display: "flex",
    flexDirection: "column",
    gap: space[2],
    padding: BAND_PADDING,
  }),

  title: css({
    fontFamily: font.heading,
    color: theme.foreground,
    fontWeight: { base: fontWeight.medium, [sera]: fontWeight.semibold },
    fontSize: {
      [nova]: fontSize.base,
      [lyra]: fontSize.sm,
      [maia]: fontSize.base,
      [mira]: fontSize.sm,
      [luma]: fontSize.base,
      [rhea]: fontSize.base,
      [sera]: fontSize.lg,
    },
    lineHeight: {
      [nova]: lineHeight.base,
      [lyra]: lineHeight.sm,
      [maia]: lineHeight.base,
      [mira]: lineHeight.sm,
      [luma]: lineHeight.base,
      [rhea]: lineHeight.base,
      [sera]: lineHeight.lg,
    },
    letterSpacing: { [sera]: letterSpacing.wider },
    textTransform: { [sera]: "uppercase" },
  }),

  description: css({
    color: theme.mutedForeground,
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: leading.relaxed,
      [mira]: leading.relaxed,
      [sera]: leading.relaxed,
    },
    marginTop: { [sera]: space["0.5"] },
  }),
}

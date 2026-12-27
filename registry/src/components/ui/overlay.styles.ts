import { css, keyframes } from "@kirana-style/core"

import { duration, easing, space } from "@/lib/kirana/scales"
import { overlay, presence, side, when } from "@/lib/kirana/states"

export const ANCHOR_WIDTH =
  "var(--anchor-width, var(--trigger-width, var(--reference-width, var(--reka-popper-anchor-width, var(--bits-floating-anchor-width)))))"
export const AVAILABLE_HEIGHT =
  "var(--available-height, var(--reka-popper-available-height, var(--bits-floating-available-height, var(--uisdk-available-height, 100dvh))))"
export const AVAILABLE_WIDTH =
  "var(--available-width, var(--reka-popper-available-width, var(--bits-floating-available-width, var(--uisdk-available-width))))"
export const TRANSFORM_ORIGIN =
  "var(--transform-origin, var(--trigger-anchor-point, var(--reka-popper-transform-origin, var(--bits-floating-transform-origin))))"

const SLIDE = space[2]
const BACK = `calc(${SLIDE} * -1)`

const zoomIn = keyframes({
  from: { opacity: 0, scale: 0.95 },
  to: { opacity: 1, scale: 1 },
})
const zoomOut = keyframes({
  from: { opacity: 1, scale: 1 },
  to: { opacity: 0, scale: 0.95 },
})
const fadeIn = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } })
const fadeOut = keyframes({ from: { opacity: 1 }, to: { opacity: 0 } })

const arkTiming = {
  animationDuration: duration[100],
  animationTimingFunction: easing.ease,
}

const fadeAndZoom = {
  transitionDuration: duration[100],
  transitionTimingFunction: easing.ease,
  ...arkTiming,
  animationName: {
    ...when(presence.open, zoomIn),
    ...when(presence.closed, zoomOut),
  },
  opacity: {
    base: 1,
    ...when(overlay.starting, 0),
    ...when(overlay.ending, 0),
  },
  scale: {
    base: 1,
    ...when(overlay.starting, 0.95),
    ...when(overlay.ending, 0.95),
  },
}

/**
 * A popup anchored to a trigger: it fades, scales, and slides in from the trigger's side, on each
 * base's first frame with that base's side attribute.
 */
export const popupMotion = css({
  ...fadeAndZoom,
  transformOrigin: TRANSFORM_ORIGIN,
  transitionProperty: "opacity, scale, translate",
  translate: {
    base: "0",
    ...when(overlay.starting, {
      base: "0",
      ...when(side.top, `0 ${SLIDE}`),
      ...when(side.bottom, `0 ${BACK}`),
      ...when(side.left, `${SLIDE} 0`),
      ...when(side.right, `${BACK} 0`),
      ...when(side.inlineStart, {
        base: `${SLIDE} 0`,
        ":dir(rtl)": `${BACK} 0`,
      }),
      ...when(side.inlineEnd, { base: `${BACK} 0`, ":dir(rtl)": `${SLIDE} 0` }),
    }),
  },
})

/** A centred modal: it fades and scales in place. */
export const modalMotion = css({
  ...fadeAndZoom,
  transitionProperty: "opacity, scale",
})

/** The backdrop behind a modal: it fades. */
export const backdropMotion = css({
  transitionProperty: "opacity",
  transitionDuration: duration[100],
  transitionTimingFunction: easing.ease,
  ...arkTiming,
  animationName: {
    ...when(presence.open, fadeIn),
    ...when(presence.closed, fadeOut),
  },
  opacity: {
    base: 1,
    ...when(overlay.starting, 0),
    ...when(overlay.ending, 0),
  },
})

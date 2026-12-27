import { defineTokens } from "@kirana-style/core"

import { surface, theme } from "./tokens"

export const ctx = defineTokens(
  "ctx",
  {
    iconSize: "1rem",
  },
  { variable: true }
)

/**
 * The colours a menu's rows use, set by the menu's surface: solid by default, glass when the menu
 * colour is translucent. A row never knows which surface it is on.
 */
export const menuCtx = defineTokens(
  "menuCtx",
  {
    highlight: theme.accent,
    destructive: theme.destructive,
    destructiveHighlight: surface.destructiveSoft,
    separator: theme.border,
  },
  { variable: true }
)

/**
 * A checkbox's, a radio's or a switch's look, set on the control itself for its style (`check.styles.ts` reads
 * it), so its states read one value instead of restating every style: its edge and fill at rest
 * and checked, its ring's width and focus colour, and the shadow under the ring (Vega's
 * `shadow-xs`). `stateEdge` is the edge its state gives before checking, which a control whose
 * edge does not change when checked takes as its checked edge.
 */
export const checkCtx = defineTokens(
  "checkCtx",
  {
    edge: theme.input,
    checkedEdge: theme.primary,
    stateEdge: theme.input,
    fill: "transparent",
    checkedFill: theme.primary,
    ringWidth: "3px",
    ringFocus: theme.ring,
    shadow: "0 0 #0000",
  },
  { variable: true }
)

/** A card's inner rhythm (`--card-spacing`): its padding and gaps, set by the card's size. */
export const cardCtx = defineTokens(
  "cardCtx",
  { spacing: "1rem" },
  { variable: true }
)

/**
 * A sidebar's widths (`--sidebar-width`, `--sidebar-width-icon`): expanded, and collapsed to its
 * icons. The mobile sheet sets its own expanded width.
 */
export const sidebarCtx = defineTokens(
  "sidebarCtx",
  { width: "16rem", widthIcon: "3rem" },
  { variable: true }
)

export const toastCtx = defineTokens(
  "toastCtx",
  {
    gap: "0.75rem",
    peek: "0.75rem",
    height: "auto",
    scale: "1",
    shrink: "0",
    offsetY: "0px",
  },
  { variable: true }
)

/** A calendar's cell (`--cell-size`, `--cell-radius`): every part of its grid agrees on them. */
export const calendarCtx = defineTokens(
  "calendarCtx",
  { cellSize: "1.75rem", cellRadius: "0" },
  { variable: true }
)

export const scrollFadeCtx = defineTokens("scrollFadeCtx", {
  size: { syntax: "*" },
  topSize: { syntax: "*" },
  bottomSize: { syntax: "*" },
  startSize: { syntax: "*" },
  endSize: { syntax: "*" },
  reveal: { syntax: "*" },
  top: { value: "0px", syntax: "<length-percentage>", inherits: false },
  bottom: { value: "0px", syntax: "<length-percentage>", inherits: false },
  start: { value: "0px", syntax: "<length-percentage>", inherits: false },
  end: { value: "0px", syntax: "<length-percentage>", inherits: false },
})

export const shimmerCtx = defineTokens("shimmerCtx", {
  color: { syntax: "*" },
  duration: { syntax: "*" },
  spread: { syntax: "*" },
  angle: { value: "20deg", syntax: "<angle>" },
  highlight: { syntax: "*" },
})

/**
 * Marquee's knobs, set on its root and read by its copies with `fallback()`: `duration`, one loop,
 * and `gap`, the space between items and between the two copies.
 */
export const marqueeCtx = defineTokens("marqueeCtx", {
  duration: { syntax: "*" },
  gap: { syntax: "*" },
})

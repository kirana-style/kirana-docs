import { css } from "@kirana-style/core"

import { DARK_SCHEME, axes } from "@/lib/kirana/axes"
import { space } from "@/lib/kirana/scales"

const COARSE = "@media (pointer: coarse)"

const icon = css({ flexShrink: 0, width: "1rem", height: "1rem" })

/**
 * Which mode shows is read from `<html data-mode>` in CSS, as the design system reads it. The
 * saved mode is there before the first paint and in React's state only once the page's scripts
 * run, so a name chosen from state would read System first.
 */
export const themeToggle = {
  // A finger's height on a touch screen, whatever size the button is drawn at.
  button: css({ gap: space[2], minHeight: { [COARSE]: "2.75rem" } }),
  mode: css({ alignItems: "center", gap: space[2] }),
  system: css({
    display: {
      base: "inline-flex",
      [axes.mode.light]: "none",
      [axes.mode.dark]: "none",
    },
  }),
  light: css({ display: { base: "none", [axes.mode.light]: "inline-flex" } }),
  dark: css({ display: { base: "none", [axes.mode.dark]: "inline-flex" } }),
  icon,
}

export const themeMenu = {
  trigger: css({
    minWidth: { [COARSE]: "2.75rem" },
    minHeight: { [COARSE]: "2.75rem" },
  }),
  // The scheme on screen: the system's, unless the mode pins one.
  sun: css({
    display: {
      base: "block",
      [DARK_SCHEME]: "none",
      [axes.mode.light]: "block",
      [axes.mode.dark]: "none",
    },
  }),
  moon: css({
    display: {
      base: "none",
      [DARK_SCHEME]: "block",
      [axes.mode.light]: "none",
      [axes.mode.dark]: "block",
    },
  }),
  menu: css({ width: "auto", minWidth: "12rem" }),
  item: css({ gap: space[2] }),
  icon,
}

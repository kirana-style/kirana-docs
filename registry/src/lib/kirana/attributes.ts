import type { Axis } from "./config"

/** The attribute each axis is written to on `<html>`. The framework and base change no style. */
export const AXIS_ATTRIBUTES = {
  style: "data-style",
  baseColor: "data-base-color",
  theme: "data-theme",
  chartColor: "data-chart-color",
  font: "data-font",
  fontHeading: "data-font-heading",
  radius: "data-radius",
  menuColor: "data-menu-color",
  menuAccent: "data-menu-accent",
} as const satisfies Partial<Record<Axis, string>>

export const POINTER_ATTRIBUTE = "data-pointer"

export const SURFACE_ATTRIBUTE = "data-surface"

export const CHARTS_ATTRIBUTE = "data-charts"

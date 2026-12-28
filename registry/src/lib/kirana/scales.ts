import { font } from "./tokens"

export {
  blur,
  breakpoint,
  color,
  containerSize,
  duration,
  fontFamily,
  fontWeight,
  leading,
  letterSpacing,
  lineHeight,
  shadow,
  space,
  spacing,
} from "@kirana-style/preset-scales"

export { fontSize } from "./tokens"

/**
 * A text size between the scale's steps, on the scale: `fontSizeOf("0.625rem")` is 0.625rem times
 * `font.scale`, so it grows and shrinks with the `fontSize` steps around it.
 */
export const fontSizeOf = (size: string) => `calc(${size} * ${font.scale})`

/**
 * Curves. `inOut` is Tailwind's default transition curve; `ease` is the CSS keyword that
 * `tw-animate-css`'s `animate-in` and `animate-out` use for every shadcn/ui popup.
 */
export const easing = {
  inOut: "cubic-bezier(0.4, 0, 0.2, 1)",
  ease: "ease",
} as const

export const zIndex = {
  raised: "10",
  overlay: "50",
  popover: "50",
} as const

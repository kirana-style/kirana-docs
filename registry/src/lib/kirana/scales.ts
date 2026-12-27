/**
 * The Tailwind vocabulary the styles are written in: plain constants that the compiler inlines, so
 * they emit no CSS until a style uses them. Most come from `@kirana-style/preset-scales`, generated
 * from Tailwind's own theme; the rest are this design system's own.
 */
export {
  blur,
  breakpoint,
  color,
  containerSize,
  duration,
  fontFamily,
  fontSize,
  fontWeight,
  leading,
  letterSpacing,
  lineHeight,
  shadow,
  space,
  spacing,
} from "@kirana-style/preset-scales"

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

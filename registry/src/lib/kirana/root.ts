import { on } from "./axes"
import { FONT_INFO, RADIUS_VALUES } from "./config"

export const radiusWhen = {
  [on.radius.none]: { value: RADIUS_VALUES.none },
  [on.radius.small]: { value: RADIUS_VALUES.small },
  [on.radius.medium]: { value: RADIUS_VALUES.medium },
  [on.radius.large]: { value: RADIUS_VALUES.large },
  [on.style.lyra]: { value: RADIUS_VALUES.none },
  [on.style.sera]: { value: RADIUS_VALUES.none },
  [`${on.style.rhea}${on.radius.large}`]: { value: RADIUS_VALUES.default },
}

/** The body's family, for every font but the default, whose family is the token's own (Inter). */
export const fontWhen = {
  [on.font["noto-sans"]]: { sans: FONT_INFO["noto-sans"].family },
  [on.font["nunito-sans"]]: { sans: FONT_INFO["nunito-sans"].family },
  [on.font.figtree]: { sans: FONT_INFO.figtree.family },
  [on.font.roboto]: { sans: FONT_INFO.roboto.family },
  [on.font.raleway]: { sans: FONT_INFO.raleway.family },
  [on.font["dm-sans"]]: { sans: FONT_INFO["dm-sans"].family },
  [on.font["public-sans"]]: { sans: FONT_INFO["public-sans"].family },
  [on.font.outfit]: { sans: FONT_INFO.outfit.family },
  [on.font["jetbrains-mono"]]: { sans: FONT_INFO["jetbrains-mono"].family },
  [on.font.geist]: { sans: FONT_INFO.geist.family },
  [on.font["geist-mono"]]: { sans: FONT_INFO["geist-mono"].family },
  [on.font.lora]: { sans: FONT_INFO.lora.family },
  [on.font.merriweather]: { sans: FONT_INFO.merriweather.family },
  [on.font["playfair-display"]]: {
    sans: FONT_INFO["playfair-display"].family,
  },
  [on.font["noto-serif"]]: { sans: FONT_INFO["noto-serif"].family },
  [on.font["roboto-slab"]]: { sans: FONT_INFO["roboto-slab"].family },
  [on.font.oxanium]: { sans: FONT_INFO.oxanium.family },
  [on.font.manrope]: { sans: FONT_INFO.manrope.family },
  [on.font["space-grotesk"]]: { sans: FONT_INFO["space-grotesk"].family },
  [on.font.montserrat]: { sans: FONT_INFO.montserrat.family },
  [on.font["ibm-plex-sans"]]: { sans: FONT_INFO["ibm-plex-sans"].family },
  [on.font["source-sans-3"]]: { sans: FONT_INFO["source-sans-3"].family },
  [on.font["instrument-sans"]]: {
    sans: FONT_INFO["instrument-sans"].family,
  },
  [on.font["eb-garamond"]]: { sans: FONT_INFO["eb-garamond"].family },
  [on.font["instrument-serif"]]: {
    sans: FONT_INFO["instrument-serif"].family,
  },
}

/**
 * The headings' family, for every heading font: without one, headings take the body's
 * (`font.heading` reads `font.sans`).
 */
export const headingWhen = {
  [on.fontHeading.inter]: { heading: FONT_INFO.inter.family },
  [on.fontHeading["noto-sans"]]: { heading: FONT_INFO["noto-sans"].family },
  [on.fontHeading["nunito-sans"]]: {
    heading: FONT_INFO["nunito-sans"].family,
  },
  [on.fontHeading.figtree]: { heading: FONT_INFO.figtree.family },
  [on.fontHeading.roboto]: { heading: FONT_INFO.roboto.family },
  [on.fontHeading.raleway]: { heading: FONT_INFO.raleway.family },
  [on.fontHeading["dm-sans"]]: { heading: FONT_INFO["dm-sans"].family },
  [on.fontHeading["public-sans"]]: {
    heading: FONT_INFO["public-sans"].family,
  },
  [on.fontHeading.outfit]: { heading: FONT_INFO.outfit.family },
  [on.fontHeading["jetbrains-mono"]]: {
    heading: FONT_INFO["jetbrains-mono"].family,
  },
  [on.fontHeading.geist]: { heading: FONT_INFO.geist.family },
  [on.fontHeading["geist-mono"]]: { heading: FONT_INFO["geist-mono"].family },
  [on.fontHeading.lora]: { heading: FONT_INFO.lora.family },
  [on.fontHeading.merriweather]: { heading: FONT_INFO.merriweather.family },
  [on.fontHeading["playfair-display"]]: {
    heading: FONT_INFO["playfair-display"].family,
  },
  [on.fontHeading["noto-serif"]]: { heading: FONT_INFO["noto-serif"].family },
  [on.fontHeading["roboto-slab"]]: {
    heading: FONT_INFO["roboto-slab"].family,
  },
  [on.fontHeading.oxanium]: { heading: FONT_INFO.oxanium.family },
  [on.fontHeading.manrope]: { heading: FONT_INFO.manrope.family },
  [on.fontHeading["space-grotesk"]]: {
    heading: FONT_INFO["space-grotesk"].family,
  },
  [on.fontHeading.montserrat]: { heading: FONT_INFO.montserrat.family },
  [on.fontHeading["ibm-plex-sans"]]: {
    heading: FONT_INFO["ibm-plex-sans"].family,
  },
  [on.fontHeading["source-sans-3"]]: {
    heading: FONT_INFO["source-sans-3"].family,
  },
  [on.fontHeading["instrument-sans"]]: {
    heading: FONT_INFO["instrument-sans"].family,
  },
  [on.fontHeading["eb-garamond"]]: {
    heading: FONT_INFO["eb-garamond"].family,
  },
  [on.fontHeading["instrument-serif"]]: {
    heading: FONT_INFO["instrument-serif"].family,
  },
}

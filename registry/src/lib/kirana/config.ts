export type Axis =
  | "framework"
  | "base"
  | "style"
  | "baseColor"
  | "theme"
  | "chartColor"
  | "iconLibrary"
  | "font"
  | "fontHeading"
  | "radius"
  | "menuColor"
  | "menuAccent"

export type IconLibrary =
  | "lucide"
  | "hugeicons"
  | "tabler"
  | "phosphor"
  | "remixicon"

export const DEFAULT_DESIGN_SYSTEM = {
  framework: "react",
  base: "kirana",
  style: "nova",
  baseColor: "neutral",
  theme: "neutral",
  chartColor: "neutral",
  iconLibrary: "lucide",
  font: "inter",
  fontHeading: "inherit",
  radius: "default",
  menuColor: "default",
  menuAccent: "subtle",
} as const

export const FONT_INFO = {
  inter: {
    title: "Inter",
    type: "sans",
    family: "'Inter Variable', sans-serif",
    dependency: "@fontsource-variable/inter",
  },
  "noto-sans": {
    title: "Noto Sans",
    type: "sans",
    family: "'Noto Sans Variable', sans-serif",
    dependency: "@fontsource-variable/noto-sans",
  },
  "nunito-sans": {
    title: "Nunito Sans",
    type: "sans",
    family: "'Nunito Sans Variable', sans-serif",
    dependency: "@fontsource-variable/nunito-sans",
  },
  figtree: {
    title: "Figtree",
    type: "sans",
    family: "'Figtree Variable', sans-serif",
    dependency: "@fontsource-variable/figtree",
  },
  roboto: {
    title: "Roboto",
    type: "sans",
    family: "'Roboto Variable', sans-serif",
    dependency: "@fontsource-variable/roboto",
  },
  raleway: {
    title: "Raleway",
    type: "sans",
    family: "'Raleway Variable', sans-serif",
    dependency: "@fontsource-variable/raleway",
  },
  "dm-sans": {
    title: "DM Sans",
    type: "sans",
    family: "'DM Sans Variable', sans-serif",
    dependency: "@fontsource-variable/dm-sans",
  },
  "public-sans": {
    title: "Public Sans",
    type: "sans",
    family: "'Public Sans Variable', sans-serif",
    dependency: "@fontsource-variable/public-sans",
  },
  outfit: {
    title: "Outfit",
    type: "sans",
    family: "'Outfit Variable', sans-serif",
    dependency: "@fontsource-variable/outfit",
  },
  "jetbrains-mono": {
    title: "JetBrains Mono",
    type: "mono",
    family: "'JetBrains Mono Variable', monospace",
    dependency: "@fontsource-variable/jetbrains-mono",
  },
  geist: {
    title: "Geist",
    type: "sans",
    family: "'Geist Variable', sans-serif",
    dependency: "@fontsource-variable/geist",
  },
  "geist-mono": {
    title: "Geist Mono",
    type: "mono",
    family: "'Geist Mono Variable', monospace",
    dependency: "@fontsource-variable/geist-mono",
  },
  lora: {
    title: "Lora",
    type: "serif",
    family: "'Lora Variable', serif",
    dependency: "@fontsource-variable/lora",
  },
  merriweather: {
    title: "Merriweather",
    type: "serif",
    family: "'Merriweather Variable', serif",
    dependency: "@fontsource-variable/merriweather",
  },
  "playfair-display": {
    title: "Playfair Display",
    type: "serif",
    family: "'Playfair Display Variable', serif",
    dependency: "@fontsource-variable/playfair-display",
  },
  "noto-serif": {
    title: "Noto Serif",
    type: "serif",
    family: "'Noto Serif Variable', serif",
    dependency: "@fontsource-variable/noto-serif",
  },
  "roboto-slab": {
    title: "Roboto Slab",
    type: "serif",
    family: "'Roboto Slab Variable', serif",
    dependency: "@fontsource-variable/roboto-slab",
  },
  oxanium: {
    title: "Oxanium",
    type: "sans",
    family: "'Oxanium Variable', sans-serif",
    dependency: "@fontsource-variable/oxanium",
  },
  manrope: {
    title: "Manrope",
    type: "sans",
    family: "'Manrope Variable', sans-serif",
    dependency: "@fontsource-variable/manrope",
  },
  "space-grotesk": {
    title: "Space Grotesk",
    type: "sans",
    family: "'Space Grotesk Variable', sans-serif",
    dependency: "@fontsource-variable/space-grotesk",
  },
  montserrat: {
    title: "Montserrat",
    type: "sans",
    family: "'Montserrat Variable', sans-serif",
    dependency: "@fontsource-variable/montserrat",
  },
  "ibm-plex-sans": {
    title: "IBM Plex Sans",
    type: "sans",
    family: "'IBM Plex Sans Variable', sans-serif",
    dependency: "@fontsource-variable/ibm-plex-sans",
  },
  "source-sans-3": {
    title: "Source Sans 3",
    type: "sans",
    family: "'Source Sans 3 Variable', sans-serif",
    dependency: "@fontsource-variable/source-sans-3",
  },
  "instrument-sans": {
    title: "Instrument Sans",
    type: "sans",
    family: "'Instrument Sans Variable', sans-serif",
    dependency: "@fontsource-variable/instrument-sans",
  },
  "eb-garamond": {
    title: "EB Garamond",
    type: "serif",
    family: "'EB Garamond Variable', serif",
    dependency: "@fontsource-variable/eb-garamond",
  },
  "instrument-serif": {
    title: "Instrument Serif",
    type: "serif",
    family: "'Instrument Serif', serif",
    dependency: "@fontsource/instrument-serif",
  },
} as const

export const RADIUS_VALUES = {
  default: "0.625rem",
  none: "0rem",
  small: "0.45rem",
  medium: "0.625rem",
  large: "0.875rem",
} as const

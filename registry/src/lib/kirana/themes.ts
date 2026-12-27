import { theme } from "./tokens"

const themeColors = {
  stone: {
    primary: "light-dark(oklch(0.216 0.006 56.043), oklch(0.923 0.003 48.717))",
    primaryForeground:
      "light-dark(oklch(0.985 0.001 106.423), oklch(0.216 0.006 56.043))",
    secondary:
      "light-dark(oklch(0.97 0.001 106.424), oklch(0.268 0.007 34.298))",
    secondaryForeground:
      "light-dark(oklch(0.216 0.006 56.043), oklch(0.985 0.001 106.423))",
    sidebarPrimary:
      "light-dark(oklch(0.216 0.006 56.043), oklch(0.488 0.243 264.376))",
    sidebarPrimaryForeground: "oklch(0.985 0.001 106.423)",
  },
  zinc: {
    primary: "light-dark(oklch(0.21 0.006 285.885), oklch(0.92 0.004 286.32))",
    primaryForeground:
      "light-dark(oklch(0.985 0 0), oklch(0.21 0.006 285.885))",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.488 0.243 264.376))",
    sidebarPrimaryForeground: "oklch(0.985 0 0)",
  },
  mauve: {
    primary: "light-dark(oklch(0.212 0.019 322.12), oklch(0.922 0.005 325.62))",
    primaryForeground:
      "light-dark(oklch(0.985 0 0), oklch(0.212 0.019 322.12))",
    secondary: "light-dark(oklch(0.96 0.003 325.6), oklch(0.263 0.024 320.12))",
    secondaryForeground:
      "light-dark(oklch(0.212 0.019 322.12), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.212 0.019 322.12), oklch(0.488 0.243 264.376))",
    sidebarPrimaryForeground: "oklch(0.985 0 0)",
  },
  olive: {
    primary: "light-dark(oklch(0.228 0.013 107.4), oklch(0.93 0.007 106.5))",
    primaryForeground:
      "light-dark(oklch(0.988 0.003 106.5), oklch(0.228 0.013 107.4))",
    secondary: "light-dark(oklch(0.966 0.005 106.5), oklch(0.286 0.016 107.4))",
    secondaryForeground:
      "light-dark(oklch(0.228 0.013 107.4), oklch(0.988 0.003 106.5))",
    sidebarPrimary:
      "light-dark(oklch(0.228 0.013 107.4), oklch(0.488 0.243 264.376))",
    sidebarPrimaryForeground: "oklch(0.988 0.003 106.5)",
  },
  mist: {
    primary: "light-dark(oklch(0.218 0.008 223.9), oklch(0.925 0.005 214.3))",
    primaryForeground:
      "light-dark(oklch(0.987 0.002 197.1), oklch(0.218 0.008 223.9))",
    secondary: "light-dark(oklch(0.963 0.002 197.1), oklch(0.275 0.011 216.9))",
    secondaryForeground:
      "light-dark(oklch(0.218 0.008 223.9), oklch(0.987 0.002 197.1))",
    sidebarPrimary:
      "light-dark(oklch(0.218 0.008 223.9), oklch(0.488 0.243 264.376))",
    sidebarPrimaryForeground: "oklch(0.987 0.002 197.1)",
  },
  taupe: {
    primary: "light-dark(oklch(0.214 0.009 43.1), oklch(0.922 0.005 34.3))",
    primaryForeground:
      "light-dark(oklch(0.986 0.002 67.8), oklch(0.214 0.009 43.1))",
    secondary: "light-dark(oklch(0.96 0.002 17.2), oklch(0.268 0.011 36.5))",
    secondaryForeground:
      "light-dark(oklch(0.214 0.009 43.1), oklch(0.986 0.002 67.8))",
    sidebarPrimary:
      "light-dark(oklch(0.214 0.009 43.1), oklch(0.488 0.243 264.376))",
    sidebarPrimaryForeground: "oklch(0.986 0.002 67.8)",
  },
  amber: {
    primary: "light-dark(oklch(0.555 0.163 48.998), oklch(0.473 0.137 46.201))",
    primaryForeground: "oklch(0.987 0.022 95.277)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.666 0.179 58.318), oklch(0.769 0.188 70.08))",
    sidebarPrimaryForeground:
      "light-dark(oklch(0.987 0.022 95.277), oklch(0.279 0.077 45.635))",
  },
  blue: {
    primary:
      "light-dark(oklch(0.488 0.243 264.376), oklch(0.424 0.199 265.638))",
    primaryForeground: "oklch(0.97 0.014 254.604)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.546 0.245 262.881), oklch(0.623 0.214 259.815))",
    sidebarPrimaryForeground: "oklch(0.97 0.014 254.604)",
  },
  cyan: {
    primary: "light-dark(oklch(0.52 0.105 223.128), oklch(0.45 0.085 224.283))",
    primaryForeground: "oklch(0.984 0.019 200.873)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.609 0.126 221.723), oklch(0.715 0.143 215.221))",
    sidebarPrimaryForeground:
      "light-dark(oklch(0.984 0.019 200.873), oklch(0.302 0.056 229.695))",
  },
  emerald: {
    primary:
      "light-dark(oklch(0.508 0.118 165.612), oklch(0.432 0.095 166.913))",
    primaryForeground: "oklch(0.979 0.021 166.113)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.596 0.145 163.225), oklch(0.696 0.17 162.48))",
    sidebarPrimaryForeground:
      "light-dark(oklch(0.979 0.021 166.113), oklch(0.262 0.051 172.552))",
  },
  fuchsia: {
    primary:
      "light-dark(oklch(0.518 0.253 323.949), oklch(0.452 0.211 324.591))",
    primaryForeground: "oklch(0.977 0.017 320.058)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.591 0.293 322.896), oklch(0.667 0.295 322.15))",
    sidebarPrimaryForeground: "oklch(0.977 0.017 320.058)",
  },
  green: {
    primary:
      "light-dark(oklch(0.527 0.154 150.069), oklch(0.448 0.119 151.328))",
    primaryForeground: "oklch(0.982 0.018 155.826)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.627 0.194 149.214), oklch(0.723 0.219 149.579))",
    sidebarPrimaryForeground: "oklch(0.982 0.018 155.826)",
  },
  indigo: {
    primary:
      "light-dark(oklch(0.457 0.24 277.023), oklch(0.398 0.195 277.366))",
    primaryForeground: "oklch(0.962 0.018 272.314)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.511 0.262 276.966), oklch(0.585 0.233 277.117))",
    sidebarPrimaryForeground: "oklch(0.962 0.018 272.314)",
  },
  lime: {
    primary: "light-dark(oklch(0.841 0.238 128.85), oklch(0.768 0.233 130.85))",
    primaryForeground: "oklch(0.405 0.101 131.063)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.648 0.2 131.684), oklch(0.768 0.233 130.85))",
    sidebarPrimaryForeground:
      "light-dark(oklch(0.986 0.031 120.757), oklch(0.274 0.072 132.109))",
  },
  orange: {
    primary: "light-dark(oklch(0.553 0.195 38.402), oklch(0.47 0.157 37.304))",
    primaryForeground: "oklch(0.98 0.016 73.684)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.646 0.222 41.116), oklch(0.705 0.213 47.604))",
    sidebarPrimaryForeground: "oklch(0.98 0.016 73.684)",
  },
  pink: {
    primary: "light-dark(oklch(0.525 0.223 3.958), oklch(0.459 0.187 3.815))",
    primaryForeground: "oklch(0.971 0.014 343.198)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.592 0.249 0.584), oklch(0.656 0.241 354.308))",
    sidebarPrimaryForeground: "oklch(0.971 0.014 343.198)",
  },
  purple: {
    primary:
      "light-dark(oklch(0.496 0.265 301.924), oklch(0.438 0.218 303.724))",
    primaryForeground: "oklch(0.977 0.014 308.299)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.558 0.288 302.321), oklch(0.627 0.265 303.9))",
    sidebarPrimaryForeground: "oklch(0.977 0.014 308.299)",
  },
  red: {
    primary: "light-dark(oklch(0.505 0.213 27.518), oklch(0.444 0.177 26.899))",
    primaryForeground: "oklch(0.971 0.013 17.38)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.577 0.245 27.325), oklch(0.637 0.237 25.331))",
    sidebarPrimaryForeground: "oklch(0.971 0.013 17.38)",
  },
  rose: {
    primary: "light-dark(oklch(0.514 0.222 16.935), oklch(0.455 0.188 13.697))",
    primaryForeground: "oklch(0.969 0.015 12.422)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.586 0.253 17.585), oklch(0.645 0.246 16.439))",
    sidebarPrimaryForeground: "oklch(0.969 0.015 12.422)",
  },
  sky: {
    primary: "light-dark(oklch(0.5 0.134 242.749), oklch(0.443 0.11 240.79))",
    primaryForeground: "oklch(0.977 0.013 236.62)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.588 0.158 241.966), oklch(0.685 0.169 237.323))",
    sidebarPrimaryForeground:
      "light-dark(oklch(0.977 0.013 236.62), oklch(0.293 0.066 243.157))",
  },
  teal: {
    primary:
      "light-dark(oklch(0.511 0.096 186.391), oklch(0.437 0.078 188.216))",
    primaryForeground: "oklch(0.984 0.014 180.72)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.6 0.118 184.704), oklch(0.704 0.14 182.503))",
    sidebarPrimaryForeground:
      "light-dark(oklch(0.984 0.014 180.72), oklch(0.277 0.046 192.524))",
  },
  violet: {
    primary:
      "light-dark(oklch(0.491 0.27 292.581), oklch(0.432 0.232 292.759))",
    primaryForeground: "oklch(0.969 0.016 293.756)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.541 0.281 293.009), oklch(0.606 0.25 292.717))",
    sidebarPrimaryForeground: "oklch(0.969 0.016 293.756)",
  },
  yellow: {
    primary: "light-dark(oklch(0.852 0.199 91.936), oklch(0.795 0.184 86.047))",
    primaryForeground: "oklch(0.421 0.095 57.708)",
    secondary:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    secondaryForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarPrimary:
      "light-dark(oklch(0.681 0.162 75.834), oklch(0.795 0.184 86.047))",
    sidebarPrimaryForeground: "oklch(0.987 0.026 102.212)",
  },
} as const

export const themeEntries = {
  [theme.primary]: {
    ['[data-theme="stone"]']: themeColors.stone.primary,
    ['[data-theme="zinc"]']: themeColors.zinc.primary,
    ['[data-theme="mauve"]']: themeColors.mauve.primary,
    ['[data-theme="olive"]']: themeColors.olive.primary,
    ['[data-theme="mist"]']: themeColors.mist.primary,
    ['[data-theme="taupe"]']: themeColors.taupe.primary,
    ['[data-theme="amber"]']: themeColors.amber.primary,
    ['[data-theme="blue"]']: themeColors.blue.primary,
    ['[data-theme="cyan"]']: themeColors.cyan.primary,
    ['[data-theme="emerald"]']: themeColors.emerald.primary,
    ['[data-theme="fuchsia"]']: themeColors.fuchsia.primary,
    ['[data-theme="green"]']: themeColors.green.primary,
    ['[data-theme="indigo"]']: themeColors.indigo.primary,
    ['[data-theme="lime"]']: themeColors.lime.primary,
    ['[data-theme="orange"]']: themeColors.orange.primary,
    ['[data-theme="pink"]']: themeColors.pink.primary,
    ['[data-theme="purple"]']: themeColors.purple.primary,
    ['[data-theme="red"]']: themeColors.red.primary,
    ['[data-theme="rose"]']: themeColors.rose.primary,
    ['[data-theme="sky"]']: themeColors.sky.primary,
    ['[data-theme="teal"]']: themeColors.teal.primary,
    ['[data-theme="violet"]']: themeColors.violet.primary,
    ['[data-theme="yellow"]']: themeColors.yellow.primary,
  },
  [theme.primaryForeground]: {
    ['[data-theme="stone"]']: themeColors.stone.primaryForeground,
    ['[data-theme="zinc"]']: themeColors.zinc.primaryForeground,
    ['[data-theme="mauve"]']: themeColors.mauve.primaryForeground,
    ['[data-theme="olive"]']: themeColors.olive.primaryForeground,
    ['[data-theme="mist"]']: themeColors.mist.primaryForeground,
    ['[data-theme="taupe"]']: themeColors.taupe.primaryForeground,
    ['[data-theme="amber"]']: themeColors.amber.primaryForeground,
    ['[data-theme="blue"]']: themeColors.blue.primaryForeground,
    ['[data-theme="cyan"]']: themeColors.cyan.primaryForeground,
    ['[data-theme="emerald"]']: themeColors.emerald.primaryForeground,
    ['[data-theme="fuchsia"]']: themeColors.fuchsia.primaryForeground,
    ['[data-theme="green"]']: themeColors.green.primaryForeground,
    ['[data-theme="indigo"]']: themeColors.indigo.primaryForeground,
    ['[data-theme="lime"]']: themeColors.lime.primaryForeground,
    ['[data-theme="orange"]']: themeColors.orange.primaryForeground,
    ['[data-theme="pink"]']: themeColors.pink.primaryForeground,
    ['[data-theme="purple"]']: themeColors.purple.primaryForeground,
    ['[data-theme="red"]']: themeColors.red.primaryForeground,
    ['[data-theme="rose"]']: themeColors.rose.primaryForeground,
    ['[data-theme="sky"]']: themeColors.sky.primaryForeground,
    ['[data-theme="teal"]']: themeColors.teal.primaryForeground,
    ['[data-theme="violet"]']: themeColors.violet.primaryForeground,
    ['[data-theme="yellow"]']: themeColors.yellow.primaryForeground,
  },
  [theme.secondary]: {
    ['[data-theme="stone"]']: themeColors.stone.secondary,
    ['[data-theme="zinc"]']: themeColors.zinc.secondary,
    ['[data-theme="mauve"]']: themeColors.mauve.secondary,
    ['[data-theme="olive"]']: themeColors.olive.secondary,
    ['[data-theme="mist"]']: themeColors.mist.secondary,
    ['[data-theme="taupe"]']: themeColors.taupe.secondary,
    ['[data-theme="amber"]']: themeColors.amber.secondary,
    ['[data-theme="blue"]']: themeColors.blue.secondary,
    ['[data-theme="cyan"]']: themeColors.cyan.secondary,
    ['[data-theme="emerald"]']: themeColors.emerald.secondary,
    ['[data-theme="fuchsia"]']: themeColors.fuchsia.secondary,
    ['[data-theme="green"]']: themeColors.green.secondary,
    ['[data-theme="indigo"]']: themeColors.indigo.secondary,
    ['[data-theme="lime"]']: themeColors.lime.secondary,
    ['[data-theme="orange"]']: themeColors.orange.secondary,
    ['[data-theme="pink"]']: themeColors.pink.secondary,
    ['[data-theme="purple"]']: themeColors.purple.secondary,
    ['[data-theme="red"]']: themeColors.red.secondary,
    ['[data-theme="rose"]']: themeColors.rose.secondary,
    ['[data-theme="sky"]']: themeColors.sky.secondary,
    ['[data-theme="teal"]']: themeColors.teal.secondary,
    ['[data-theme="violet"]']: themeColors.violet.secondary,
    ['[data-theme="yellow"]']: themeColors.yellow.secondary,
  },
  [theme.secondaryForeground]: {
    ['[data-theme="stone"]']: themeColors.stone.secondaryForeground,
    ['[data-theme="zinc"]']: themeColors.zinc.secondaryForeground,
    ['[data-theme="mauve"]']: themeColors.mauve.secondaryForeground,
    ['[data-theme="olive"]']: themeColors.olive.secondaryForeground,
    ['[data-theme="mist"]']: themeColors.mist.secondaryForeground,
    ['[data-theme="taupe"]']: themeColors.taupe.secondaryForeground,
    ['[data-theme="amber"]']: themeColors.amber.secondaryForeground,
    ['[data-theme="blue"]']: themeColors.blue.secondaryForeground,
    ['[data-theme="cyan"]']: themeColors.cyan.secondaryForeground,
    ['[data-theme="emerald"]']: themeColors.emerald.secondaryForeground,
    ['[data-theme="fuchsia"]']: themeColors.fuchsia.secondaryForeground,
    ['[data-theme="green"]']: themeColors.green.secondaryForeground,
    ['[data-theme="indigo"]']: themeColors.indigo.secondaryForeground,
    ['[data-theme="lime"]']: themeColors.lime.secondaryForeground,
    ['[data-theme="orange"]']: themeColors.orange.secondaryForeground,
    ['[data-theme="pink"]']: themeColors.pink.secondaryForeground,
    ['[data-theme="purple"]']: themeColors.purple.secondaryForeground,
    ['[data-theme="red"]']: themeColors.red.secondaryForeground,
    ['[data-theme="rose"]']: themeColors.rose.secondaryForeground,
    ['[data-theme="sky"]']: themeColors.sky.secondaryForeground,
    ['[data-theme="teal"]']: themeColors.teal.secondaryForeground,
    ['[data-theme="violet"]']: themeColors.violet.secondaryForeground,
    ['[data-theme="yellow"]']: themeColors.yellow.secondaryForeground,
  },
  [theme.sidebarPrimary]: {
    ['[data-theme="stone"]']: themeColors.stone.sidebarPrimary,
    ['[data-theme="zinc"]']: themeColors.zinc.sidebarPrimary,
    ['[data-theme="mauve"]']: themeColors.mauve.sidebarPrimary,
    ['[data-theme="olive"]']: themeColors.olive.sidebarPrimary,
    ['[data-theme="mist"]']: themeColors.mist.sidebarPrimary,
    ['[data-theme="taupe"]']: themeColors.taupe.sidebarPrimary,
    ['[data-theme="amber"]']: themeColors.amber.sidebarPrimary,
    ['[data-theme="blue"]']: themeColors.blue.sidebarPrimary,
    ['[data-theme="cyan"]']: themeColors.cyan.sidebarPrimary,
    ['[data-theme="emerald"]']: themeColors.emerald.sidebarPrimary,
    ['[data-theme="fuchsia"]']: themeColors.fuchsia.sidebarPrimary,
    ['[data-theme="green"]']: themeColors.green.sidebarPrimary,
    ['[data-theme="indigo"]']: themeColors.indigo.sidebarPrimary,
    ['[data-theme="lime"]']: themeColors.lime.sidebarPrimary,
    ['[data-theme="orange"]']: themeColors.orange.sidebarPrimary,
    ['[data-theme="pink"]']: themeColors.pink.sidebarPrimary,
    ['[data-theme="purple"]']: themeColors.purple.sidebarPrimary,
    ['[data-theme="red"]']: themeColors.red.sidebarPrimary,
    ['[data-theme="rose"]']: themeColors.rose.sidebarPrimary,
    ['[data-theme="sky"]']: themeColors.sky.sidebarPrimary,
    ['[data-theme="teal"]']: themeColors.teal.sidebarPrimary,
    ['[data-theme="violet"]']: themeColors.violet.sidebarPrimary,
    ['[data-theme="yellow"]']: themeColors.yellow.sidebarPrimary,
  },
  [theme.sidebarPrimaryForeground]: {
    ['[data-theme="stone"]']: themeColors.stone.sidebarPrimaryForeground,
    ['[data-theme="zinc"]']: themeColors.zinc.sidebarPrimaryForeground,
    ['[data-theme="mauve"]']: themeColors.mauve.sidebarPrimaryForeground,
    ['[data-theme="olive"]']: themeColors.olive.sidebarPrimaryForeground,
    ['[data-theme="mist"]']: themeColors.mist.sidebarPrimaryForeground,
    ['[data-theme="taupe"]']: themeColors.taupe.sidebarPrimaryForeground,
    ['[data-theme="amber"]']: themeColors.amber.sidebarPrimaryForeground,
    ['[data-theme="blue"]']: themeColors.blue.sidebarPrimaryForeground,
    ['[data-theme="cyan"]']: themeColors.cyan.sidebarPrimaryForeground,
    ['[data-theme="emerald"]']: themeColors.emerald.sidebarPrimaryForeground,
    ['[data-theme="fuchsia"]']: themeColors.fuchsia.sidebarPrimaryForeground,
    ['[data-theme="green"]']: themeColors.green.sidebarPrimaryForeground,
    ['[data-theme="indigo"]']: themeColors.indigo.sidebarPrimaryForeground,
    ['[data-theme="lime"]']: themeColors.lime.sidebarPrimaryForeground,
    ['[data-theme="orange"]']: themeColors.orange.sidebarPrimaryForeground,
    ['[data-theme="pink"]']: themeColors.pink.sidebarPrimaryForeground,
    ['[data-theme="purple"]']: themeColors.purple.sidebarPrimaryForeground,
    ['[data-theme="red"]']: themeColors.red.sidebarPrimaryForeground,
    ['[data-theme="rose"]']: themeColors.rose.sidebarPrimaryForeground,
    ['[data-theme="sky"]']: themeColors.sky.sidebarPrimaryForeground,
    ['[data-theme="teal"]']: themeColors.teal.sidebarPrimaryForeground,
    ['[data-theme="violet"]']: themeColors.violet.sidebarPrimaryForeground,
    ['[data-theme="yellow"]']: themeColors.yellow.sidebarPrimaryForeground,
  },
}

import { theme } from "./tokens"

const baseColors = {
  stone: {
    background: "light-dark(oklch(1 0 0), oklch(0.147 0.004 49.25))",
    foreground:
      "light-dark(oklch(0.147 0.004 49.25), oklch(0.985 0.001 106.423))",
    card: "light-dark(oklch(1 0 0), oklch(0.216 0.006 56.043))",
    cardForeground:
      "light-dark(oklch(0.147 0.004 49.25), oklch(0.985 0.001 106.423))",
    popover: "light-dark(oklch(1 0 0), oklch(0.216 0.006 56.043))",
    popoverForeground:
      "light-dark(oklch(0.147 0.004 49.25), oklch(0.985 0.001 106.423))",
    muted: "light-dark(oklch(0.97 0.001 106.424), oklch(0.268 0.007 34.298))",
    mutedForeground:
      "light-dark(oklch(0.553 0.013 58.071), oklch(0.709 0.01 56.259))",
    accent: "light-dark(oklch(0.97 0.001 106.424), oklch(0.268 0.007 34.298))",
    accentForeground:
      "light-dark(oklch(0.216 0.006 56.043), oklch(0.985 0.001 106.423))",
    destructive:
      "light-dark(oklch(0.577 0.245 27.325), oklch(0.704 0.191 22.216))",
    border: "light-dark(oklch(0.923 0.003 48.717), oklch(1 0 0 / 10%))",
    input: "light-dark(oklch(0.923 0.003 48.717), oklch(1 0 0 / 15%))",
    ring: "light-dark(oklch(0.709 0.01 56.259), oklch(0.553 0.013 58.071))",
    sidebar:
      "light-dark(oklch(0.985 0.001 106.423), oklch(0.216 0.006 56.043))",
    sidebarForeground:
      "light-dark(oklch(0.147 0.004 49.25), oklch(0.985 0.001 106.423))",
    sidebarAccent:
      "light-dark(oklch(0.97 0.001 106.424), oklch(0.268 0.007 34.298))",
    sidebarAccentForeground:
      "light-dark(oklch(0.216 0.006 56.043), oklch(0.985 0.001 106.423))",
    sidebarBorder: "light-dark(oklch(0.923 0.003 48.717), oklch(1 0 0 / 10%))",
    sidebarRing:
      "light-dark(oklch(0.709 0.01 56.259), oklch(0.553 0.013 58.071))",
  },
  zinc: {
    background: "light-dark(oklch(1 0 0), oklch(0.141 0.005 285.823))",
    foreground: "light-dark(oklch(0.141 0.005 285.823), oklch(0.985 0 0))",
    card: "light-dark(oklch(1 0 0), oklch(0.21 0.006 285.885))",
    cardForeground: "light-dark(oklch(0.141 0.005 285.823), oklch(0.985 0 0))",
    popover: "light-dark(oklch(1 0 0), oklch(0.21 0.006 285.885))",
    popoverForeground:
      "light-dark(oklch(0.141 0.005 285.823), oklch(0.985 0 0))",
    muted: "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    mutedForeground:
      "light-dark(oklch(0.552 0.016 285.938), oklch(0.705 0.015 286.067))",
    accent:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    accentForeground: "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    destructive:
      "light-dark(oklch(0.577 0.245 27.325), oklch(0.704 0.191 22.216))",
    border: "light-dark(oklch(0.92 0.004 286.32), oklch(1 0 0 / 10%))",
    input: "light-dark(oklch(0.92 0.004 286.32), oklch(1 0 0 / 15%))",
    ring: "light-dark(oklch(0.705 0.015 286.067), oklch(0.552 0.016 285.938))",
    sidebar: "light-dark(oklch(0.985 0 0), oklch(0.21 0.006 285.885))",
    sidebarForeground:
      "light-dark(oklch(0.141 0.005 285.823), oklch(0.985 0 0))",
    sidebarAccent:
      "light-dark(oklch(0.967 0.001 286.375), oklch(0.274 0.006 286.033))",
    sidebarAccentForeground:
      "light-dark(oklch(0.21 0.006 285.885), oklch(0.985 0 0))",
    sidebarBorder: "light-dark(oklch(0.92 0.004 286.32), oklch(1 0 0 / 10%))",
    sidebarRing:
      "light-dark(oklch(0.705 0.015 286.067), oklch(0.552 0.016 285.938))",
  },
  mauve: {
    background: "light-dark(oklch(1 0 0), oklch(0.145 0.008 326))",
    foreground: "light-dark(oklch(0.145 0.008 326), oklch(0.985 0 0))",
    card: "light-dark(oklch(1 0 0), oklch(0.212 0.019 322.12))",
    cardForeground: "light-dark(oklch(0.145 0.008 326), oklch(0.985 0 0))",
    popover: "light-dark(oklch(1 0 0), oklch(0.212 0.019 322.12))",
    popoverForeground: "light-dark(oklch(0.145 0.008 326), oklch(0.985 0 0))",
    muted: "light-dark(oklch(0.96 0.003 325.6), oklch(0.263 0.024 320.12))",
    mutedForeground:
      "light-dark(oklch(0.542 0.034 322.5), oklch(0.711 0.019 323.02))",
    accent: "light-dark(oklch(0.96 0.003 325.6), oklch(0.263 0.024 320.12))",
    accentForeground: "light-dark(oklch(0.212 0.019 322.12), oklch(0.985 0 0))",
    destructive:
      "light-dark(oklch(0.577 0.245 27.325), oklch(0.704 0.191 22.216))",
    border: "light-dark(oklch(0.922 0.005 325.62), oklch(1 0 0 / 10%))",
    input: "light-dark(oklch(0.922 0.005 325.62), oklch(1 0 0 / 15%))",
    ring: "light-dark(oklch(0.711 0.019 323.02), oklch(0.542 0.034 322.5))",
    sidebar: "light-dark(oklch(0.985 0 0), oklch(0.212 0.019 322.12))",
    sidebarForeground: "light-dark(oklch(0.145 0.008 326), oklch(0.985 0 0))",
    sidebarAccent:
      "light-dark(oklch(0.96 0.003 325.6), oklch(0.263 0.024 320.12))",
    sidebarAccentForeground:
      "light-dark(oklch(0.212 0.019 322.12), oklch(0.985 0 0))",
    sidebarBorder: "light-dark(oklch(0.922 0.005 325.62), oklch(1 0 0 / 10%))",
    sidebarRing:
      "light-dark(oklch(0.711 0.019 323.02), oklch(0.542 0.034 322.5))",
  },
  olive: {
    background: "light-dark(oklch(1 0 0), oklch(0.153 0.006 107.1))",
    foreground:
      "light-dark(oklch(0.153 0.006 107.1), oklch(0.988 0.003 106.5))",
    card: "light-dark(oklch(1 0 0), oklch(0.228 0.013 107.4))",
    cardForeground:
      "light-dark(oklch(0.153 0.006 107.1), oklch(0.988 0.003 106.5))",
    popover: "light-dark(oklch(1 0 0), oklch(0.228 0.013 107.4))",
    popoverForeground:
      "light-dark(oklch(0.153 0.006 107.1), oklch(0.988 0.003 106.5))",
    muted: "light-dark(oklch(0.966 0.005 106.5), oklch(0.286 0.016 107.4))",
    mutedForeground:
      "light-dark(oklch(0.58 0.031 107.3), oklch(0.737 0.021 106.9))",
    accent: "light-dark(oklch(0.966 0.005 106.5), oklch(0.286 0.016 107.4))",
    accentForeground:
      "light-dark(oklch(0.228 0.013 107.4), oklch(0.988 0.003 106.5))",
    destructive:
      "light-dark(oklch(0.577 0.245 27.325), oklch(0.704 0.191 22.216))",
    border: "light-dark(oklch(0.93 0.007 106.5), oklch(1 0 0 / 10%))",
    input: "light-dark(oklch(0.93 0.007 106.5), oklch(1 0 0 / 15%))",
    ring: "light-dark(oklch(0.737 0.021 106.9), oklch(0.58 0.031 107.3))",
    sidebar: "light-dark(oklch(0.988 0.003 106.5), oklch(0.228 0.013 107.4))",
    sidebarForeground:
      "light-dark(oklch(0.153 0.006 107.1), oklch(0.988 0.003 106.5))",
    sidebarAccent:
      "light-dark(oklch(0.966 0.005 106.5), oklch(0.286 0.016 107.4))",
    sidebarAccentForeground:
      "light-dark(oklch(0.228 0.013 107.4), oklch(0.988 0.003 106.5))",
    sidebarBorder: "light-dark(oklch(0.93 0.007 106.5), oklch(1 0 0 / 10%))",
    sidebarRing:
      "light-dark(oklch(0.737 0.021 106.9), oklch(0.58 0.031 107.3))",
  },
  mist: {
    background: "light-dark(oklch(1 0 0), oklch(0.148 0.004 228.8))",
    foreground:
      "light-dark(oklch(0.148 0.004 228.8), oklch(0.987 0.002 197.1))",
    card: "light-dark(oklch(1 0 0), oklch(0.218 0.008 223.9))",
    cardForeground:
      "light-dark(oklch(0.148 0.004 228.8), oklch(0.987 0.002 197.1))",
    popover: "light-dark(oklch(1 0 0), oklch(0.218 0.008 223.9))",
    popoverForeground:
      "light-dark(oklch(0.148 0.004 228.8), oklch(0.987 0.002 197.1))",
    muted: "light-dark(oklch(0.963 0.002 197.1), oklch(0.275 0.011 216.9))",
    mutedForeground:
      "light-dark(oklch(0.56 0.021 213.5), oklch(0.723 0.014 214.4))",
    accent: "light-dark(oklch(0.963 0.002 197.1), oklch(0.275 0.011 216.9))",
    accentForeground:
      "light-dark(oklch(0.218 0.008 223.9), oklch(0.987 0.002 197.1))",
    destructive:
      "light-dark(oklch(0.577 0.245 27.325), oklch(0.704 0.191 22.216))",
    border: "light-dark(oklch(0.925 0.005 214.3), oklch(1 0 0 / 10%))",
    input: "light-dark(oklch(0.925 0.005 214.3), oklch(1 0 0 / 15%))",
    ring: "light-dark(oklch(0.723 0.014 214.4), oklch(0.56 0.021 213.5))",
    sidebar: "light-dark(oklch(0.987 0.002 197.1), oklch(0.218 0.008 223.9))",
    sidebarForeground:
      "light-dark(oklch(0.148 0.004 228.8), oklch(0.987 0.002 197.1))",
    sidebarAccent:
      "light-dark(oklch(0.963 0.002 197.1), oklch(0.275 0.011 216.9))",
    sidebarAccentForeground:
      "light-dark(oklch(0.218 0.008 223.9), oklch(0.987 0.002 197.1))",
    sidebarBorder: "light-dark(oklch(0.925 0.005 214.3), oklch(1 0 0 / 10%))",
    sidebarRing:
      "light-dark(oklch(0.723 0.014 214.4), oklch(0.56 0.021 213.5))",
  },
  taupe: {
    background: "light-dark(oklch(1 0 0), oklch(0.147 0.004 49.3))",
    foreground: "light-dark(oklch(0.147 0.004 49.3), oklch(0.986 0.002 67.8))",
    card: "light-dark(oklch(1 0 0), oklch(0.214 0.009 43.1))",
    cardForeground:
      "light-dark(oklch(0.147 0.004 49.3), oklch(0.986 0.002 67.8))",
    popover: "light-dark(oklch(1 0 0), oklch(0.214 0.009 43.1))",
    popoverForeground:
      "light-dark(oklch(0.147 0.004 49.3), oklch(0.986 0.002 67.8))",
    muted: "light-dark(oklch(0.96 0.002 17.2), oklch(0.268 0.011 36.5))",
    mutedForeground:
      "light-dark(oklch(0.547 0.021 43.1), oklch(0.714 0.014 41.2))",
    accent: "light-dark(oklch(0.96 0.002 17.2), oklch(0.268 0.011 36.5))",
    accentForeground:
      "light-dark(oklch(0.214 0.009 43.1), oklch(0.986 0.002 67.8))",
    destructive:
      "light-dark(oklch(0.577 0.245 27.325), oklch(0.704 0.191 22.216))",
    border: "light-dark(oklch(0.922 0.005 34.3), oklch(1 0 0 / 10%))",
    input: "light-dark(oklch(0.922 0.005 34.3), oklch(1 0 0 / 15%))",
    ring: "light-dark(oklch(0.714 0.014 41.2), oklch(0.547 0.021 43.1))",
    sidebar: "light-dark(oklch(0.986 0.002 67.8), oklch(0.214 0.009 43.1))",
    sidebarForeground:
      "light-dark(oklch(0.147 0.004 49.3), oklch(0.986 0.002 67.8))",
    sidebarAccent:
      "light-dark(oklch(0.96 0.002 17.2), oklch(0.268 0.011 36.5))",
    sidebarAccentForeground:
      "light-dark(oklch(0.214 0.009 43.1), oklch(0.986 0.002 67.8))",
    sidebarBorder: "light-dark(oklch(0.922 0.005 34.3), oklch(1 0 0 / 10%))",
    sidebarRing: "light-dark(oklch(0.714 0.014 41.2), oklch(0.547 0.021 43.1))",
  },
} as const

export const baseColorEntries = {
  [theme.background]: {
    ['[data-base-color="stone"]']: baseColors.stone.background,
    ['[data-base-color="zinc"]']: baseColors.zinc.background,
    ['[data-base-color="mauve"]']: baseColors.mauve.background,
    ['[data-base-color="olive"]']: baseColors.olive.background,
    ['[data-base-color="mist"]']: baseColors.mist.background,
    ['[data-base-color="taupe"]']: baseColors.taupe.background,
  },
  [theme.foreground]: {
    ['[data-base-color="stone"]']: baseColors.stone.foreground,
    ['[data-base-color="zinc"]']: baseColors.zinc.foreground,
    ['[data-base-color="mauve"]']: baseColors.mauve.foreground,
    ['[data-base-color="olive"]']: baseColors.olive.foreground,
    ['[data-base-color="mist"]']: baseColors.mist.foreground,
    ['[data-base-color="taupe"]']: baseColors.taupe.foreground,
  },
  [theme.card]: {
    ['[data-base-color="stone"]']: baseColors.stone.card,
    ['[data-base-color="zinc"]']: baseColors.zinc.card,
    ['[data-base-color="mauve"]']: baseColors.mauve.card,
    ['[data-base-color="olive"]']: baseColors.olive.card,
    ['[data-base-color="mist"]']: baseColors.mist.card,
    ['[data-base-color="taupe"]']: baseColors.taupe.card,
  },
  [theme.cardForeground]: {
    ['[data-base-color="stone"]']: baseColors.stone.cardForeground,
    ['[data-base-color="zinc"]']: baseColors.zinc.cardForeground,
    ['[data-base-color="mauve"]']: baseColors.mauve.cardForeground,
    ['[data-base-color="olive"]']: baseColors.olive.cardForeground,
    ['[data-base-color="mist"]']: baseColors.mist.cardForeground,
    ['[data-base-color="taupe"]']: baseColors.taupe.cardForeground,
  },
  [theme.popover]: {
    ['[data-base-color="stone"]']: baseColors.stone.popover,
    ['[data-base-color="zinc"]']: baseColors.zinc.popover,
    ['[data-base-color="mauve"]']: baseColors.mauve.popover,
    ['[data-base-color="olive"]']: baseColors.olive.popover,
    ['[data-base-color="mist"]']: baseColors.mist.popover,
    ['[data-base-color="taupe"]']: baseColors.taupe.popover,
  },
  [theme.popoverForeground]: {
    ['[data-base-color="stone"]']: baseColors.stone.popoverForeground,
    ['[data-base-color="zinc"]']: baseColors.zinc.popoverForeground,
    ['[data-base-color="mauve"]']: baseColors.mauve.popoverForeground,
    ['[data-base-color="olive"]']: baseColors.olive.popoverForeground,
    ['[data-base-color="mist"]']: baseColors.mist.popoverForeground,
    ['[data-base-color="taupe"]']: baseColors.taupe.popoverForeground,
  },
  [theme.muted]: {
    ['[data-base-color="stone"]']: baseColors.stone.muted,
    ['[data-base-color="zinc"]']: baseColors.zinc.muted,
    ['[data-base-color="mauve"]']: baseColors.mauve.muted,
    ['[data-base-color="olive"]']: baseColors.olive.muted,
    ['[data-base-color="mist"]']: baseColors.mist.muted,
    ['[data-base-color="taupe"]']: baseColors.taupe.muted,
  },
  [theme.mutedForeground]: {
    ['[data-base-color="stone"]']: baseColors.stone.mutedForeground,
    ['[data-base-color="zinc"]']: baseColors.zinc.mutedForeground,
    ['[data-base-color="mauve"]']: baseColors.mauve.mutedForeground,
    ['[data-base-color="olive"]']: baseColors.olive.mutedForeground,
    ['[data-base-color="mist"]']: baseColors.mist.mutedForeground,
    ['[data-base-color="taupe"]']: baseColors.taupe.mutedForeground,
  },
  [theme.accent]: {
    ['[data-menu-accent="bold"]']: theme.primary,
    ['[data-base-color="stone"]']: {
      base: baseColors.stone.accent,
      ['[data-menu-accent="bold"]']: theme.primary,
    },
    ['[data-base-color="zinc"]']: {
      base: baseColors.zinc.accent,
      ['[data-menu-accent="bold"]']: theme.primary,
    },
    ['[data-base-color="mauve"]']: {
      base: baseColors.mauve.accent,
      ['[data-menu-accent="bold"]']: theme.primary,
    },
    ['[data-base-color="olive"]']: {
      base: baseColors.olive.accent,
      ['[data-menu-accent="bold"]']: theme.primary,
    },
    ['[data-base-color="mist"]']: {
      base: baseColors.mist.accent,
      ['[data-menu-accent="bold"]']: theme.primary,
    },
    ['[data-base-color="taupe"]']: {
      base: baseColors.taupe.accent,
      ['[data-menu-accent="bold"]']: theme.primary,
    },
  },
  [theme.accentForeground]: {
    ['[data-menu-accent="bold"]']: theme.primaryForeground,
    ['[data-base-color="stone"]']: {
      base: baseColors.stone.accentForeground,
      ['[data-menu-accent="bold"]']: theme.primaryForeground,
    },
    ['[data-base-color="zinc"]']: {
      base: baseColors.zinc.accentForeground,
      ['[data-menu-accent="bold"]']: theme.primaryForeground,
    },
    ['[data-base-color="mauve"]']: {
      base: baseColors.mauve.accentForeground,
      ['[data-menu-accent="bold"]']: theme.primaryForeground,
    },
    ['[data-base-color="olive"]']: {
      base: baseColors.olive.accentForeground,
      ['[data-menu-accent="bold"]']: theme.primaryForeground,
    },
    ['[data-base-color="mist"]']: {
      base: baseColors.mist.accentForeground,
      ['[data-menu-accent="bold"]']: theme.primaryForeground,
    },
    ['[data-base-color="taupe"]']: {
      base: baseColors.taupe.accentForeground,
      ['[data-menu-accent="bold"]']: theme.primaryForeground,
    },
  },
  [theme.destructive]: {
    ['[data-base-color="stone"]']: baseColors.stone.destructive,
    ['[data-base-color="zinc"]']: baseColors.zinc.destructive,
    ['[data-base-color="mauve"]']: baseColors.mauve.destructive,
    ['[data-base-color="olive"]']: baseColors.olive.destructive,
    ['[data-base-color="mist"]']: baseColors.mist.destructive,
    ['[data-base-color="taupe"]']: baseColors.taupe.destructive,
  },
  [theme.border]: {
    ['[data-base-color="stone"]']: baseColors.stone.border,
    ['[data-base-color="zinc"]']: baseColors.zinc.border,
    ['[data-base-color="mauve"]']: baseColors.mauve.border,
    ['[data-base-color="olive"]']: baseColors.olive.border,
    ['[data-base-color="mist"]']: baseColors.mist.border,
    ['[data-base-color="taupe"]']: baseColors.taupe.border,
  },
  [theme.input]: {
    ['[data-base-color="stone"]']: baseColors.stone.input,
    ['[data-base-color="zinc"]']: baseColors.zinc.input,
    ['[data-base-color="mauve"]']: baseColors.mauve.input,
    ['[data-base-color="olive"]']: baseColors.olive.input,
    ['[data-base-color="mist"]']: baseColors.mist.input,
    ['[data-base-color="taupe"]']: baseColors.taupe.input,
  },
  [theme.ring]: {
    ['[data-base-color="stone"]']: baseColors.stone.ring,
    ['[data-base-color="zinc"]']: baseColors.zinc.ring,
    ['[data-base-color="mauve"]']: baseColors.mauve.ring,
    ['[data-base-color="olive"]']: baseColors.olive.ring,
    ['[data-base-color="mist"]']: baseColors.mist.ring,
    ['[data-base-color="taupe"]']: baseColors.taupe.ring,
  },
  [theme.sidebar]: {
    ['[data-base-color="stone"]']: baseColors.stone.sidebar,
    ['[data-base-color="zinc"]']: baseColors.zinc.sidebar,
    ['[data-base-color="mauve"]']: baseColors.mauve.sidebar,
    ['[data-base-color="olive"]']: baseColors.olive.sidebar,
    ['[data-base-color="mist"]']: baseColors.mist.sidebar,
    ['[data-base-color="taupe"]']: baseColors.taupe.sidebar,
  },
  [theme.sidebarForeground]: {
    ['[data-base-color="stone"]']: baseColors.stone.sidebarForeground,
    ['[data-base-color="zinc"]']: baseColors.zinc.sidebarForeground,
    ['[data-base-color="mauve"]']: baseColors.mauve.sidebarForeground,
    ['[data-base-color="olive"]']: baseColors.olive.sidebarForeground,
    ['[data-base-color="mist"]']: baseColors.mist.sidebarForeground,
    ['[data-base-color="taupe"]']: baseColors.taupe.sidebarForeground,
  },
  [theme.sidebarAccent]: {
    ['[data-base-color="stone"]']: baseColors.stone.sidebarAccent,
    ['[data-base-color="zinc"]']: baseColors.zinc.sidebarAccent,
    ['[data-base-color="mauve"]']: baseColors.mauve.sidebarAccent,
    ['[data-base-color="olive"]']: baseColors.olive.sidebarAccent,
    ['[data-base-color="mist"]']: baseColors.mist.sidebarAccent,
    ['[data-base-color="taupe"]']: baseColors.taupe.sidebarAccent,
  },
  [theme.sidebarAccentForeground]: {
    ['[data-base-color="stone"]']: baseColors.stone.sidebarAccentForeground,
    ['[data-base-color="zinc"]']: baseColors.zinc.sidebarAccentForeground,
    ['[data-base-color="mauve"]']: baseColors.mauve.sidebarAccentForeground,
    ['[data-base-color="olive"]']: baseColors.olive.sidebarAccentForeground,
    ['[data-base-color="mist"]']: baseColors.mist.sidebarAccentForeground,
    ['[data-base-color="taupe"]']: baseColors.taupe.sidebarAccentForeground,
  },
  [theme.sidebarBorder]: {
    ['[data-base-color="stone"]']: baseColors.stone.sidebarBorder,
    ['[data-base-color="zinc"]']: baseColors.zinc.sidebarBorder,
    ['[data-base-color="mauve"]']: baseColors.mauve.sidebarBorder,
    ['[data-base-color="olive"]']: baseColors.olive.sidebarBorder,
    ['[data-base-color="mist"]']: baseColors.mist.sidebarBorder,
    ['[data-base-color="taupe"]']: baseColors.taupe.sidebarBorder,
  },
  [theme.sidebarRing]: {
    ['[data-base-color="stone"]']: baseColors.stone.sidebarRing,
    ['[data-base-color="zinc"]']: baseColors.zinc.sidebarRing,
    ['[data-base-color="mauve"]']: baseColors.mauve.sidebarRing,
    ['[data-base-color="olive"]']: baseColors.olive.sidebarRing,
    ['[data-base-color="mist"]']: baseColors.mist.sidebarRing,
    ['[data-base-color="taupe"]']: baseColors.taupe.sidebarRing,
  },
}

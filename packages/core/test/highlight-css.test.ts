import { describe, expect, it } from "vite-plus/test"

import { highlightCss } from "../src/highlight-css.ts"

/** A colour's relative luminance, as WCAG defines it. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light! + 0.05) / (dark! + 0.05)
}

/** What code stands on by day and by night: the page, and the grey of a tile. */
const SURFACES = [
  ["#ffffff", "#0a0a0a"],
  ["#f3f3f5", "#262626"],
] as const

describe("the colours of highlighted code", () => {
  const colours = [
    ...highlightCss().matchAll(
      /--th-([\w-]+): light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\)/g
    ),
  ].map((match) => [match[1]!, match[2]!, match[3]!] as const)

  it("are all there", () => {
    expect(colours.map(([name]) => name)).toEqual(
      expect.arrayContaining(["comment", "keyword", "string", "token"])
    )
  })

  it.each(colours)("%s reads at 4.5 : 1 or more", (_, day, night) => {
    for (const [light, dark] of SURFACES) {
      expect(contrast(day, light)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(night, dark)).toBeGreaterThanOrEqual(4.5)
    }
  })
})

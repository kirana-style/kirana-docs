/**
 * What every browser test shares: a page wired as `ui init` wires a project (Kirana's stylesheet,
 * the design system's reset after it, its styles on `<html>`), and a place to mount on, cleared
 * between tests.
 */
import type { ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { props as styleProps } from "@kirana-style/core"
import { afterEach } from "vite-plus/test"

import "@kirana-style/core/stylesheet.css"
import "@/components/ui/reset.css"
import { htmlStyles } from "@/lib/kirana/document"

document.documentElement.className = styleProps(htmlStyles).className ?? ""

const mounted: (() => void)[] = []

afterEach(() => {
  for (const unmount of mounted.splice(0)) unmount()
  document.body.replaceChildren()
  document.documentElement.style.colorScheme = ""
  window.scrollTo(0, 0)
})

/** Renders into a new element of the page; unmounted when the test ends. */
export function mount(node: ReactNode) {
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  root.render(node)
  mounted.push(() => root.unmount())
  return { render: (next: ReactNode) => root.render(next) }
}

/** A CSS colour as the browser paints it, in sRGB: `light-dark()` and `oklch()` resolved. */
function painted(color: string): [number, number, number] {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const context = canvas.getContext("2d", { willReadFrequently: true })!
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data
  return [red!, green!, blue!]
}

const luminance = (color: string) => {
  const [red, green, blue] = painted(color).map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
}

/** WCAG's contrast ratio of an element's text on the page's background. */
export function contrast(element: Element): number {
  const text = luminance(getComputedStyle(element).color)
  const page = luminance(
    getComputedStyle(document.documentElement).backgroundColor
  )
  return (Math.max(text, page) + 0.05) / (Math.min(text, page) + 0.05)
}

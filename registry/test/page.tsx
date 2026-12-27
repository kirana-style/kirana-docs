/**
 * What every browser test shares: a page wired as `ui init` wires a project (Kirana's stylesheet,
 * the design system's reset after it, its styles on `<html>`), and a place to mount on, cleared
 * between tests.
 */
import { useEffect } from "react"
import type { ReactNode } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { DocsProvider } from "@kirana-docs/react/provider"
import type { DocsConfig, LinkComponent } from "@kirana-docs/react/provider"
import { ThemeProvider, useTheme } from "@kirana-docs/react/theme"
import { props as styleProps } from "@kirana-style/core"
import { waitForStyles } from "@kirana-style/vite/client"
import { afterEach, vi } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import "@kirana-style/core/stylesheet.css"
import "@/components/ui/reset.css"
import { htmlStyles } from "@/lib/kirana/document"

document.documentElement.className = styleProps(htmlStyles).className ?? ""

const mounted: (() => void)[] = []

afterEach(() => {
  for (const unmount of mounted.splice(0)) unmount()
  document.body.replaceChildren()
  document.documentElement.style.colorScheme = ""
  document.documentElement.removeAttribute("dir")
  delete document.documentElement.dataset.mode
  localStorage.clear()
  sessionStorage.clear()
  vi.restoreAllMocks()
  window.scrollTo(0, 0)
})

/**
 * Draws into a new element of the page, at once; unmounted when the test ends. It resolves once the
 * page's stylesheet holds the rules of every module the test imported and nothing is in motion
 * (`styled`): the dev server compiles a module when the page first asks for it, and a stylesheet
 * fetched before that lacks its rules, which a computed style would then read as missing. The
 * pointer is put out of the way first (`parked`).
 */
export async function mount(node: ReactNode) {
  await parked()
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  // Drawn before it returns: a test reads the page on its next line.
  const draw = (next: ReactNode) => flushSync(() => root.render(next))
  draw(node)
  mounted.push(() => root.unmount())
  await styled()
  return { render: draw }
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

/** WCAG's contrast ratio of an element's text on the page's background, or on another's. */
export function contrast(
  element: Element,
  on: Element = document.documentElement
): number {
  const text = luminance(getComputedStyle(element).color)
  const page = luminance(getComputedStyle(on).backgroundColor)
  return (Math.max(text, page) + 0.05) / (Math.min(text, page) + 0.05)
}

/**
 * A router's link, as an app hands one to the provider: an anchor that takes `sx`, and follows a
 * press without a page load, which would here leave the test's own page.
 */
const Link: LinkComponent = ({ href, sx, children, onClick, ...rest }) => (
  <a
    {...rest}
    href={href}
    onClick={(event) => {
      onClick?.(event)
      event.preventDefault()
    }}
    sx={sx}
  >
    {children}
  </a>
)

/** The docs a frame's part stands in: the app's link, and what a test gives in place of the rest. */
export function Docs({
  children,
  value,
}: {
  children: ReactNode
  value?: Partial<DocsConfig>
}) {
  return (
    <DocsProvider
      value={{
        Link,
        navigate: () => {},
        nav: [],
        pages: [],
        search: () => [],
        site: { url: "https://example.com", name: "Example" },
        ...value,
      }}
    >
      {children}
    </DocsProvider>
  )
}

/**
 * Puts the pointer in the page's far corner, on nothing a test draws. The browser keeps it where
 * the last test left it, and what the next test draws there is under it from the start: a link
 * in its hover colour, a card lifted.
 */
async function parked() {
  const corner = document.createElement("div")
  corner.style.cssText =
    "position:fixed;bottom:0;right:0;width:8px;height:8px;z-index:2147483647"
  document.body.append(corner)
  await userEvent.hover(corner)
  corner.remove()
}

/**
 * Resolves once the page's stylesheet holds the rules of every module imported so far, and what
 * is in motion has come to rest: a test that reads a colour or a place on its next line reads
 * where it ends, not where it is on the way. Called by `mount`, and again by a test after a
 * module it loads later, as a dialog loaded when it first opens.
 */
export async function styled() {
  await waitForStyles()
  await Promise.all(
    document
      .getAnimations()
      .map((animation) => animation.finished.catch(() => {}))
  )
}

/** The mode on `<html>`, where a site's root route writes it and the design system reads it. */
function Mode() {
  const { mode } = useTheme()
  useEffect(() => {
    document.documentElement.dataset.mode = mode
  }, [mode])
  return null
}

/** A site with a colour mode: the provider, and `<html data-mode>` kept to it. */
export function Site({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <Mode />
      {children}
    </ThemeProvider>
  )
}

/** The stylesheet's rules that reach an element inside a media query, as it declares them. */
function underMedia(element: Element, query: string): CSSStyleDeclaration[] {
  const rules = (list: CSSRuleList): CSSRule[] =>
    [...list].flatMap((rule) => [
      rule,
      ...("cssRules" in rule ? rules(rule.cssRules as CSSRuleList) : []),
    ])
  return [...document.styleSheets]
    .flatMap((sheet) => rules(sheet.cssRules))
    .filter(
      (rule): rule is CSSMediaRule =>
        rule instanceof CSSMediaRule && rule.conditionText.includes(query)
    )
    .flatMap((media) => rules(media.cssRules))
    .filter(
      (rule): rule is CSSStyleRule =>
        rule instanceof CSSStyleRule && element.matches(rule.selectorText)
    )
    .map((rule) => rule.style)
}

/**
 * How long an element's transitions take for a reader who asked for less motion: read from the
 * stylesheet's own rules, since a test cannot change what the reader's system says.
 */
export function reducedDurations(element: Element): string[] {
  return underMedia(element, "prefers-reduced-motion: reduce")
    .map((style) => style.transitionDuration)
    .filter(Boolean)
}

/** The least size an element takes on a touch screen, read the same way. */
export function touchSize(element: Element): {
  width: string[]
  height: string[]
} {
  const styles = underMedia(element, "pointer: coarse")
  return {
    width: styles.map((style) => style.minWidth).filter(Boolean),
    height: styles.map((style) => style.minHeight).filter(Boolean),
  }
}

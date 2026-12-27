/**
 * The colour mode a reader chose: held for everything under the provider, kept in a cookie so the
 * server renders the next page in it, and put on `<html>` before the first paint so a saved dark
 * page never opens light.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import type { ReactNode } from "react"

/** The colour modes: `system` follows the operating system, `light` and `dark` pin it. */
export const THEME_MODES = ["system", "light", "dark"] as const

export type ThemeMode = (typeof THEME_MODES)[number]

export function isThemeMode(value: unknown): value is ThemeMode {
  return THEME_MODES.includes(value as ThemeMode)
}

/** The mode saved in a `Cookie` header or `document.cookie`, if it names one. */
export function readThemeCookie(
  cookies: string | undefined,
  name: string
): ThemeMode | undefined {
  const value = cookies
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1)
  return isThemeMode(value) ? value : undefined
}

type ThemeContextValue = {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  /** Cycles system, light, dark, and system again. */
  cycleMode: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

/** A year: the choice outlives the session, and every choice renews it. */
const MAX_AGE = 60 * 60 * 24 * 365

/** The mode `<html>` already shows, which the head script put there; none on the server. */
function shownMode(): unknown {
  return typeof document === "undefined"
    ? undefined
    : document.documentElement.dataset.mode
}

/**
 * Holds the colour mode for everything under it. With `cookie`, the choice is written to that
 * cookie, so the server renders the next page in it (pass what it reads as `defaultMode`), and
 * sent to the site's other tabs over a `BroadcastChannel` of the same name; a page restored from
 * the back-forward cache reads the cookie again. Without `cookie`, the mode lasts as long as the
 * page.
 */
export function ThemeProvider({
  children,
  defaultMode = "system",
  cookie,
}: {
  children: ReactNode
  defaultMode?: ThemeMode
  /** The cookie, and the channel, that keep the choice across reloads and tabs. */
  cookie?: string
}) {
  // In the browser, start from the mode the page already shows: a prerendered page is written in
  // the system mode and the head script puts the saved one on `<html>` before paint, so starting
  // from `defaultMode` would make a toggle's first step start from System.
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const shown = shownMode()
    return isThemeMode(shown) ? shown : defaultMode
  })
  const channel = useRef<BroadcastChannel | null>(null)

  useEffect(() => {
    if (!cookie) return
    const other =
      typeof BroadcastChannel === "undefined"
        ? null
        : new BroadcastChannel(cookie)
    channel.current = other
    if (other)
      other.onmessage = (event: MessageEvent) => {
        if (isThemeMode(event.data)) setModeState(event.data)
      }
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return
      const saved = readThemeCookie(document.cookie, cookie)
      if (saved) setModeState(saved)
    }
    window.addEventListener("pageshow", onShow)
    return () => {
      other?.close()
      channel.current = null
      window.removeEventListener("pageshow", onShow)
    }
  }, [cookie])

  const setMode = useCallback(
    (next: ThemeMode) => {
      setModeState(next)
      if (!cookie) return
      document.cookie = `${cookie}=${next}; path=/; max-age=${MAX_AGE}; samesite=lax`
      channel.current?.postMessage(next)
    },
    [cookie]
  )

  const cycleMode = useCallback(() => {
    setMode(THEME_MODES[(THEME_MODES.indexOf(mode) + 1) % THEME_MODES.length]!)
  }, [mode, setMode])

  const value = useMemo(
    () => ({ mode, setMode, cycleMode }),
    [mode, setMode, cycleMode]
  )

  return <ThemeContext value={value}>{children}</ThemeContext>
}

/** The mode and its setters; outside `<ThemeProvider>` it stops, saying what is missing. */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context)
    throw new Error("@kirana-docs/react: wrap the site in <ThemeProvider>")
  return context
}

/** Whether a key press belongs to something the reader is typing in. */
function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  )
}

/**
 * A key that steps the colour mode, `D` unless another is named: not while the reader types, holds
 * a modifier or keeps the key down. For one control on a page; a second one passes `false`.
 */
export function useThemeHotkey(enabled = true, key = "d") {
  const { cycleMode } = useTheme()
  useEffect(() => {
    if (!enabled) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== key.toLowerCase() || event.repeat) return
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
        return
      if (typing(event.target)) return
      event.preventDefault()
      cycleMode()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [enabled, key, cycleMode])
}

/**
 * A script for `<head>` that puts the saved mode on `<html>` before the first paint. A
 * prerendered page is written in the system mode, and the provider applies the saved one only
 * once the page's scripts run, so without this a reader who chose dark would see the light page
 * first on a slow connection. It writes the classes the document renders for that mode
 * (`classesOf`), so React finds them as it renders them, and `data-mode`, which the provider
 * starts from.
 */
export function modeScript(
  classesOf: (mode: ThemeMode) => string,
  cookie: string
): string {
  const classes = Object.fromEntries(
    THEME_MODES.map((mode) => [mode, classesOf(mode)])
  )
  const prefix = `${cookie}=`
  return `(() => {
  const classes = ${JSON.stringify(classes)}
  const saved = document.cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(${JSON.stringify(prefix)}))?.slice(${prefix.length})
  if (!saved || !Object.hasOwn(classes, saved)) return
  document.documentElement.className = classes[saved]
  document.documentElement.dataset.mode = saved
})()`
}

/**
 * The page's ground in each scheme, for the browser's own chrome, as two `<meta>` for `<head>`.
 * Written there directly: a router that keeps one `meta` per `name` drops the light one of a pair
 * that differs only in `media`.
 */
export function ThemeColorMeta({
  light,
  dark,
}: {
  light: string
  dark: string
}) {
  return (
    <>
      <meta
        name="theme-color"
        content={light}
        media="(prefers-color-scheme: light)"
      />
      <meta
        name="theme-color"
        content={dark}
        media="(prefers-color-scheme: dark)"
      />
    </>
  )
}

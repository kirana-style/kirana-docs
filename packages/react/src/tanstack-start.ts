/**
 * What `@kirana-docs/react` needs from TanStack Start, the one entry that imports it.
 *
 * TanStack Start's compiler writes each half of `createIsomorphicFn` into the build it belongs
 * to, so the browser never loads the code that reads a request. It compiles an installed package
 * that names `@tanstack/react-start` as a peer dependency, which this package does. Without that
 * compiler the function is its server half everywhere, so this entry is tested in an app
 * TanStack Start builds (the product's own site), not beside the others.
 */
import { createIsomorphicFn } from "@tanstack/react-start"
import { getCookie } from "@tanstack/react-start/server"

import { isThemeMode, readThemeCookie } from "./theme.tsx"
import type { ThemeMode } from "./theme.tsx"

/**
 * The reader's colour mode, from the cookie `ThemeProvider` keeps it in: read from the request on
 * the server, so a page it renders is written in the saved mode, and from `document.cookie` in
 * the browser, so a client-side navigation asks nothing of the server. `system` when the cookie
 * is missing or names no mode. Call it in the root route's `beforeLoad` and hand the answer to
 * `ThemeProvider` as `defaultMode`.
 */
export const readThemeMode = createIsomorphicFn()
  .server((cookie: string): ThemeMode => {
    const value = getCookie(cookie)
    return isThemeMode(value) ? value : "system"
  })
  .client(
    (cookie: string): ThemeMode =>
      readThemeCookie(document.cookie, cookie) ?? "system"
  )

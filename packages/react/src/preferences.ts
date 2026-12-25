import { useSyncExternalStore } from "react"

/**
 * A reader's choice kept in localStorage and read as an external store: the server renders it
 * off, the page switches after hydration, and a change in one tab reaches the others through the
 * storage event. A browser that refuses storage keeps the choice off and takes a write quietly.
 */
export type Preference = {
  read: () => boolean
  write: (value: boolean) => void
  subscribe: (onChange: () => void) => () => void
}

export function createPreference(key: string): Preference {
  return {
    read() {
      try {
        return localStorage.getItem(key) === "1"
      } catch {
        return false
      }
    },
    write(value) {
      try {
        localStorage.setItem(key, value ? "1" : "0")
      } catch {
        // Storage is refused: the choice lasts as long as nothing reads it again.
      }
      window.dispatchEvent(new Event(key))
    },
    subscribe(onChange) {
      window.addEventListener("storage", onChange)
      window.addEventListener(key, onChange)
      return () => {
        window.removeEventListener("storage", onChange)
        window.removeEventListener(key, onChange)
      }
    },
  }
}

const off = () => false

/** A preference's value and its setter; off on the server and until the page has hydrated. */
export function usePreference(
  preference: Preference
): [boolean, (value: boolean) => void] {
  return [
    useSyncExternalStore(preference.subscribe, preference.read, off),
    preference.write,
  ]
}

/** Whether a docs page drops its reading width and fills the column. */
export const widePreference = createPreference("docs-ui:wide")
/** Whether the docs sidebar is folded to a rail. */
export const collapsedPreference = createPreference("docs-ui:sidebar-collapsed")

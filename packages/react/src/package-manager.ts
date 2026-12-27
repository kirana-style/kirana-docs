import { useSyncExternalStore } from "react"
import {
  PACKAGE_MANAGERS,
  PACKAGE_MANAGER_NAMES,
  installLines,
} from "@kirana-docs/core/package-managers"
import type {
  InstallRequest,
  PackageManager,
} from "@kirana-docs/core/package-managers"

export { PACKAGE_MANAGERS, PACKAGE_MANAGER_NAMES }
export type { InstallRequest, PackageManager }

/** Where the reader's package manager is kept, and the event that tells this page it changed. */
const KEY = "docs-ui:package-manager"

function read(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

// The storage event is another tab's change; the page's own is told by an event of its own.
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange)
  window.addEventListener(KEY, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(KEY, onChange)
  }
}

/** Keeps the reader's package manager: every block on the page follows, and every other tab. */
export function choosePackageManager(manager: PackageManager): void {
  try {
    localStorage.setItem(KEY, manager)
  } catch {
    // Storage is refused: the choice lasts as long as nothing reads it again.
  }
  window.dispatchEvent(new Event(KEY))
}

const none = () => null

/**
 * The package manager a reader chose, and how to choose another. It is the first of `managers`
 * on the server, until the page has hydrated, until the reader chooses, and when what they chose
 * is not among `managers` (a block that offers fewer).
 */
export function usePackageManager(
  /** The managers offered, in order. Default: all of them. */
  managers: readonly PackageManager[] = PACKAGE_MANAGERS
): [PackageManager, (manager: PackageManager) => void] {
  const saved = useSyncExternalStore(subscribe, read, none)
  return [
    managers.find((manager) => manager === saved) ??
      managers[0] ??
      PACKAGE_MANAGERS[0],
    choosePackageManager,
  ]
}

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
}

/**
 * Command lines as the markup a code block draws: each after a prompt, marked as the engine
 * marks a terminal's, its text escaped. The words are not coloured: that is done when a site is
 * built, and a command written for the reader's manager is written in the browser.
 */
export function commandMarkup(lines: readonly string[]): string {
  return lines
    .map(
      (line) =>
        `<span class="th-token th-prompt">$</span> ${line.replace(/[&<>"]/g, (character) => ESCAPES[character]!)}`
    )
    .join("\n")
}

/**
 * An install block for the reader's package manager: the manager and how to choose another, the
 * commands as the text a reader copies (`source`) and as a terminal's markup (`html`).
 */
export function useInstall(
  /** What the block asks for: the attributes of `<!-- ::install … -->`. */
  request: InstallRequest,
  managers?: readonly PackageManager[]
): {
  manager: PackageManager
  choose: (manager: PackageManager) => void
  source: string
  html: string
} {
  const [manager, choose] = usePackageManager(managers)
  const lines = installLines(manager, request)
  return {
    manager,
    choose,
    source: lines.join("\n"),
    html: commandMarkup(lines),
  }
}

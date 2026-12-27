/**
 * What the docs of a component library stand on, beside the docs' own provider: the frameworks
 * and bases a component is shown in, the reader's choice among them (one for the whole site),
 * and where the site serves an item's preview, its code and its registry document. A site that
 * documents no components never loads this entry.
 */
import {
  createContext,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
} from "react"
import type { ReactNode } from "react"

import { usePage } from "./document.tsx"

/**
 * A framework and base a component can be shown in: its id (`vue/reka`), its label where it
 * stands alone (`Vue · Reka UI`), and, for a picker that groups by framework, its framework and
 * its base's own name.
 */
export type Combination = {
  id: string
  label: string
  framework?: { id: string; label: string } | undefined
  base?: string | undefined
}

/** Where the reader's choice is kept: a key in storage, and a cookie a server can read. */
export type CombinationNames = { storage?: string; cookie?: string }

export type ComponentDocsConfig = {
  /** The combinations the site has, in the order they are shown. */
  combinations: readonly Combination[]
  /**
   * Of the combinations an item has (their ids), the one shown while the reader has chosen none.
   * Default: the first.
   */
  defaultCombination?: (ids: readonly string[]) => string | undefined
  /** The names the choice is kept under. Default: `docs-ui:combination` and `docs-ui-combination`. */
  names?: CombinationNames
  /**
   * Where an item's live preview is served: a page of the site that shows the item alone, in a
   * combination when one is named. Without it, a preview says it has none.
   */
  previewSrc?: (item: string, combination?: string) => string
  /**
   * What a preview's address adds once the page has hydrated (`preset=…`): what only the browser
   * knows, such as a design the reader saved. Called in the browser alone.
   */
  frameQuery?: () => string
  /** Where a demo's code is served, as a project writes it. */
  demoCode?: (item: string) => string
  /** Which icon library's code a demo that draws icons shows. */
  iconLibrary?: string
  /** Where an item's registry document is served. */
  registryItem?: (name: string) => string
  /** Which of an item's builds its code is read from (the design's style). */
  codeStyle?: string
}

const Context = createContext<ComponentDocsConfig | null>(null)

export function ComponentDocsProvider({
  value,
  children,
}: {
  value: ComponentDocsConfig
  children: ReactNode
}) {
  return <Context value={value}>{children}</Context>
}

/** The site's configuration; outside `<ComponentDocsProvider>` it stops, saying what is missing. */
export function useComponentDocs(): ComponentDocsConfig {
  const value = useContext(Context)
  if (!value)
    throw new Error(
      "@kirana-docs/react: wrap the docs in <ComponentDocsProvider>"
    )
  return value
}

/**
 * The site's configuration for a part that also stands in docs with no components: undefined
 * outside `<ComponentDocsProvider>`, where `useComponentDocs` stops.
 */
export function useOptionalComponentDocs(): ComponentDocsConfig | undefined {
  return useContext(Context) ?? undefined
}

export const COMBINATION_STORAGE = "docs-ui:combination"
export const COMBINATION_COOKIE = "docs-ui-combination"

const storageOf = (names: CombinationNames | undefined) =>
  names?.storage ?? COMBINATION_STORAGE
const cookieOf = (names: CombinationNames | undefined) =>
  names?.cookie ?? COMBINATION_COOKIE

/** The saved choice, read once: a route's loader in the browser, or a page with no provider. */
export function savedCombination(names?: CombinationNames): string | null {
  try {
    return localStorage.getItem(storageOf(names))
  } catch {
    // Storage is refused: nothing is saved.
    return null
  }
}

/** The choice in a `Cookie` header or `document.cookie`, for a server that sends the reader's page. */
export function readCombinationCookie(
  cookies: string | undefined,
  name = COMBINATION_COOKIE
): string | undefined {
  const value = cookies
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1)
  return value ? decodeURIComponent(value) : undefined
}

function writeCookie(id: string, names: CombinationNames | undefined) {
  document.cookie = `${cookieOf(names)}=${encodeURIComponent(id)}; path=/; max-age=31536000; samesite=lax`
}

/**
 * Saves the reader's choice, in storage and in the cookie, and tells every part of the page that
 * follows it. A browser that refuses storage keeps the cookie.
 */
export function chooseCombination(id: string, names?: CombinationNames): void {
  try {
    localStorage.setItem(storageOf(names), id)
  } catch {
    // Storage is refused: the cookie still carries the choice to the server.
  }
  writeCookie(id, names)
  window.dispatchEvent(new Event(storageOf(names)))
}

/**
 * Writes a choice that storage holds and the cookie does not into the cookie: one saved before
 * the site had the cookie, or kept after its cookies were cleared. For once a page has hydrated.
 */
export function rememberCombination(names?: CombinationNames): void {
  const saved = savedCombination(names)
  if (
    saved &&
    readCombinationCookie(document.cookie, cookieOf(names)) !== saved
  )
    writeCookie(saved, names)
}

const none = () => null

/** The saved choice alone, followed as it changes: for a page outside the docs, with no provider. */
export function useSavedCombination(names?: CombinationNames): string | null {
  const storage = storageOf(names)
  const subscribe = useCallback(
    (onChange: () => void) => {
      window.addEventListener("storage", onChange)
      window.addEventListener(storage, onChange)
      return () => {
        window.removeEventListener("storage", onChange)
        window.removeEventListener(storage, onChange)
      }
    },
    [storage]
  )
  const cookie = names?.cookie
  const read = useCallback(
    () => savedCombination({ storage, ...(cookie ? { cookie } : {}) }),
    [storage, cookie]
  )
  return useSyncExternalStore(subscribe, read, none)
}

/**
 * Of the combinations offered, the one shown: the page's own, else the reader's saved choice,
 * else the site's default, else the first.
 */
function shownOf(
  available: readonly Combination[],
  page: string | undefined,
  saved: string | null,
  defaultCombination: ComponentDocsConfig["defaultCombination"]
): Combination | undefined {
  const find = (id: string | null | undefined) =>
    available.find((combination) => combination.id === id)
  return (
    find(page) ??
    find(saved) ??
    find(defaultCombination?.(available.map((each) => each.id))) ??
    available[0]
  )
}

/**
 * The combinations an item has (`only`, their ids; every one the site has without it), the one
 * shown, and `choose`. Shown is the page's own when the page is published for one variant, else
 * the reader's saved choice when the item has it, else the site's default, else the item's first.
 * The server and the first render know no saved choice.
 */
export function useCombination(only?: readonly string[]): {
  available: readonly Combination[]
  current: Combination | undefined
  choose: (id: string) => void
} {
  const { combinations, defaultCombination, names } = useComponentDocs()
  const saved = useSavedCombination(names)
  const page = usePage()?.variant?.id
  const available = only
    ? combinations.filter((combination) => only.includes(combination.id))
    : combinations
  const current = shownOf(available, page, saved, defaultCombination)
  const choose = useCallback(
    (id: string) => chooseCombination(id, names),
    [names]
  )
  return { available, current, choose }
}

/**
 * The combinations each tab of a group names, when every tab names some: a heading is a
 * combination's label, or several with commas between them, for what they share. Undefined for
 * any other group, and for one with no tab.
 */
export function tabCombinations(
  tabs: readonly { name: string }[],
  combinations: readonly Combination[]
): string[][] | undefined {
  if (tabs.length === 0) return undefined
  const named = tabs.map((tab) =>
    tab.name
      .split(",")
      .map(
        (label) => combinations.find((each) => each.label === label.trim())?.id
      )
  )
  return named.every((ids) => ids.every((id) => id !== undefined))
    ? (named as string[][])
    : undefined
}

/**
 * A group of tabs that follows the reader's framework and base: when every tab names
 * combinations of the site (`tabCombinations`), the open tab is the one that names the
 * combination shown, and `choose` chooses a tab's combination for the whole site, its first when
 * it names several. Undefined for any other group and outside `<ComponentDocsProvider>`: the
 * group then keeps its own tab.
 */
export function useFollowingTabs(
  tabs: readonly { slug: string; name: string }[]
): { value: string; choose: (slug: string) => void } | undefined {
  const config = useContext(Context)
  const saved = useSavedCombination(config?.names)
  const page = usePage()?.variant?.id
  const named = config ? tabCombinations(tabs, config.combinations) : undefined
  if (!config || !named) return undefined
  const offered = named.flat()
  const shown = shownOf(
    config.combinations.filter((each) => offered.includes(each.id)),
    page,
    saved,
    config.defaultCombination
  )!.id
  return {
    value: tabs[named.findIndex((ids) => ids.includes(shown))]!.slug,
    choose: (slug) => {
      const ids = named[tabs.findIndex((tab) => tab.slug === slug)]
      // A tab that names the combination shown is open already: the choice stands.
      if (ids && !ids.includes(shown)) chooseCombination(ids[0]!, config.names)
    },
  }
}

/** One of a page's variants, as a link among the others. */
export type VariantLink = {
  id: string
  /** Its name among its framework's: the combination's base, or the page's own label for it. */
  label: string
  href: string
  /** The page being read. */
  current: boolean
}

/**
 * The variants of a page published once per variant, for a switch under its title: those of the
 * page's own framework (the half of a variant's id before its slash; every variant where the
 * ids have none), each a link to its own address, and `choose`, which saves one as the reader's
 * choice for the site. `framework` is its name where the site's combinations give one. A page
 * with no variant has none.
 */
export function useVariants(): {
  framework: string | undefined
  variants: readonly VariantLink[]
  choose: (id: string) => void
} {
  const config = useContext(Context)
  const variant = usePage()?.variant
  const names = config?.names
  const choose = useCallback(
    (id: string) => chooseCombination(id, names),
    [names]
  )
  if (!variant) return { framework: undefined, variants: [], choose }
  const named = (id: string) =>
    config?.combinations.find((each) => each.id === id)
  const framework = variant.id.includes("/")
    ? variant.id.split("/")[0]!
    : undefined
  return {
    framework:
      framework === undefined
        ? undefined
        : (named(variant.id)?.framework?.label ?? framework),
    variants: variant.siblings
      .filter(
        (sibling) =>
          framework === undefined || sibling.id.startsWith(`${framework}/`)
      )
      .map((sibling) => ({
        id: sibling.id,
        label: named(sibling.id)?.base ?? sibling.label,
        href: sibling.href,
        current: sibling.id === variant.id,
      })),
    choose,
  }
}

/** `"react/base, react/aria"` as a list, for an embed's attribute; undefined when it names none. */
export function combinationList(
  value: string | undefined
): string[] | undefined {
  const ids = value
    ?.split(",")
    .map((id) => id.trim())
    .filter(Boolean)
  return ids?.length ? ids : undefined
}

/** A combination's framework: the one it names, or the first half of its id. */
const frameworkOf = (combination: Combination) =>
  combination.framework ?? {
    id: combination.id.split("/")[0]!,
    label: combination.id.split("/")[0]!,
  }

/** A combination's name in a picker's field: its framework and its base, or its label. */
export function combinationName(combination: Combination): string {
  return combination.framework && combination.base
    ? `${combination.framework.label} · ${combination.base}`
    : combination.label
}

/** Combinations as a picker lists them: each framework a group of its bases, in the order given. */
export function groupCombinations(
  combinations: readonly Combination[]
): { id: string; label: string; combinations: Combination[] }[] {
  const groups = new Map<
    string,
    { id: string; label: string; combinations: Combination[] }
  >()
  for (const combination of combinations) {
    const { id, label } = frameworkOf(combination)
    const group = groups.get(id) ?? { id, label, combinations: [] }
    group.combinations.push(combination)
    groups.set(id, group)
  }
  return [...groups.values()]
}

/**
 * Code kept once for several combinations: a document of code per combination writes one whose
 * code is another's as `{ "same": "<its id>" }`. This reads each such entry as the code it names.
 */
export function withShared<Entry>(
  sources: Record<string, Entry | { same: string }>
): Record<string, Entry> {
  const out: Record<string, Entry> = {}
  for (const [id, entry] of Object.entries(sources)) {
    const same =
      typeof entry === "object" && entry !== null && "same" in entry
        ? (entry as { same: unknown }).same
        : undefined
    out[id] = (typeof same === "string" ? sources[same] : entry) as Entry
  }
  return out
}

const never = () => () => {}
const inBrowser = () => true
const onServer = () => false

/**
 * An item's live preview, for a frame on the page: whether the site serves one, the frame's
 * address, and the combinations the embed names with the reader's among them. The address is
 * there once the page has hydrated and not before, so a frame's first address is its final one
 * and it loads once: a page made ahead knows neither the reader's choice nor what `frameQuery`
 * reads. `loading` is true from an address until the frame has loaded it.
 */
export function usePreview(
  item: string | undefined,
  /** The embed's `combinations` attribute, as written. */
  combinations?: string
): {
  served: boolean
  src: string | undefined
  loading: boolean
  /** For the frame's `onLoad`. */
  loaded: () => void
  /** The combinations to choose among; none when the embed names none. */
  available: readonly Combination[]
  current: Combination | undefined
  choose: (id: string) => void
} {
  const { previewSrc, frameQuery } = useComponentDocs()
  const hydrated = useSyncExternalStore(never, inBrowser, onServer)
  const only = combinationList(combinations)
  const { available, current, choose } = useCombination(only)
  const [shown, setShown] = useState<string>()

  let src: string | undefined
  if (item && previewSrc && hydrated) {
    const base = previewSrc(item, only ? current?.id : undefined)
    const extra = frameQuery?.()
    src = extra ? `${base}${base.includes("?") ? "&" : "?"}${extra}` : base
  }
  return {
    served: Boolean(item && previewSrc),
    src,
    loading: src !== undefined && shown !== src,
    loaded: () => setShown(src),
    available: only ? available : [],
    current: only ? current : undefined,
    choose,
  }
}

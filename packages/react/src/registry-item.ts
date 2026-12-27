/**
 * A registry item's document, read in the browser from where the site serves it
 * (`ComponentDocsConfig.registryItem`), so a docs page never carries a copy of the registry that
 * has gone stale: the files a project gets when it installs the item, for the reader's framework
 * and base and the page's style, and what an installation by hand is made of. The code is
 * coloured in the browser, by the engine's own highlighter.
 */
import { useEffect, useMemo, useRef, useState } from "react"

import {
  combinationList,
  useCombination,
  useComponentDocs,
} from "./components.tsx"
import type { Combination } from "./components.tsx"
import { useHighlighter } from "./highlighted.ts"

/** A file of a registry item: where it goes among its type's files, and its text. */
export type RegistryFile = { path: string; type: string; content?: string }

/** What a combination adds to an item: its markup, and what that markup needs. */
type RegistryBuild = {
  files?: RegistryFile[]
  dependencies?: Record<string, string>
  registryDependencies?: string[]
}

/** A registry item's document, as `kirana-style ui build` writes it: the fields read here. */
export type RegistryItem = {
  type?: string
  registryDependencies?: string[]
  dependencies?: Record<string, string>
  styles?: RegistryFile[]
  files?: RegistryFile[]
  /** By framework, then by base. */
  frameworks?: Record<string, Record<string, RegistryBuild>>
  /** The style modules written out for one design's style, by style, then by base. */
  flattened?: { builds?: Record<string, Record<string, RegistryFile[]>> }
}

/** Where each type of file is written in a project, under its sources, when it changed none. */
export const INSTALL_FOLDERS: Readonly<Record<string, string>> = {
  ui: "components/ui",
  component: "components",
  lib: "lib",
  hook: "hooks",
  page: "app",
}

const LANGUAGES: Record<string, string> = {
  tsx: "tsx",
  ts: "ts",
  css: "css",
  json: "json",
  vue: "vue",
  svelte: "svelte",
  html: "html",
}

/** A file as a project has it: its path, its text, and the language to colour it in. */
export type InstalledFile = { file: string; source: string; lang: string }

/** An installed file with its markup, for a code block. */
export type ShownFile = InstalledFile & { html: string }

const build = (item: RegistryItem, combination: string) => {
  const [framework = "", base = ""] = combination.split("/")
  return { base, of: item.frameworks?.[framework]?.[base] }
}

/**
 * An item's files for one framework and base, in one style, as a project gets them: the
 * combination's markup, the style modules (written out for `style` where the item has that
 * build), then the files every combination shares. A path is under its type's folder, and an
 * import of the registry's own file (`@/registry/ui/…`) is written as the project's.
 */
export function installedFiles(
  item: RegistryItem,
  combination: string,
  style?: string,
  folders: Readonly<Record<string, string>> = INSTALL_FOLDERS
): InstalledFile[] {
  const { base, of } = build(item, combination)
  const modules =
    (style ? item.flattened?.builds?.[style]?.[base] : undefined) ??
    item.styles ??
    []
  return [...(of?.files ?? []), ...modules, ...(item.files ?? [])].map(
    (file) => ({
      file: `${folders[file.type] ?? file.type}/${file.path}`,
      source: (file.content ?? "").replace(
        /@\/registry\/([a-z-]+)\//g,
        (written, type: string) =>
          folders[type] ? `@/${folders[type]}/` : written
      ),
      lang: LANGUAGES[file.path.split(".").pop()!] ?? "plaintext",
    })
  )
}

/**
 * The packages an item needs in one framework and base, by name: its own and the combination's.
 * `skip` leaves out what the project has already (what its setup installed).
 */
export function neededPackages(
  item: RegistryItem,
  combination: string,
  skip?: (name: string) => boolean
): string[] {
  return Object.keys({
    ...item.dependencies,
    ...build(item, combination).of?.dependencies,
  }).filter((name) => !skip?.(name))
}

/** `"trace code-block"` as the items it names. */
export function itemNames(name: string | undefined): string[] {
  return name?.split(/\s+/).filter(Boolean) ?? []
}

/** What installing an item by hand takes: the item, the modules copied with it, what it uses. */
export type Installation = {
  item: RegistryItem
  /** The registry's items that are not components and that it reads, at any depth. */
  shared: RegistryItem[]
  /** The components it uses, by name: each installed on its own, from its own page. */
  uses: string[]
}

async function readItem(address: string): Promise<RegistryItem> {
  const response = await fetch(address)
  if (!response.ok) throw new Error(`${address}: ${response.status}`)
  return (await response.json()) as RegistryItem
}

/**
 * Reads an item and what it stands on, for one framework and base. A dependency that is a
 * component is used, not copied, and one that another registry holds (`@name/item`) is used too,
 * since this site does not serve it; every other one is copied with the item, and what it reads
 * in turn is followed. `provided` names what a project has from its setup: never a step.
 */
export async function readInstallation(
  name: string,
  address: (name: string) => string,
  combination: string,
  provided: readonly string[] = []
): Promise<Installation> {
  const dependencies = (item: RegistryItem) => [
    ...(item.registryDependencies ?? []),
    ...(build(item, combination).of?.registryDependencies ?? []),
  ]
  const item = await readItem(address(name))
  const shared: RegistryItem[] = []
  const uses: string[] = []
  const seen = new Set([name, ...provided])
  let queue = dependencies(item)
  while (queue.length > 0) {
    const next: string[] = []
    for (const dependency of queue) {
      if (seen.has(dependency)) continue
      seen.add(dependency)
      if (dependency.startsWith("@")) {
        uses.push(dependency)
        continue
      }
      const found = await readItem(address(dependency))
      if (found.type === "component") uses.push(dependency)
      else {
        shared.push(found)
        next.push(...dependencies(found))
      }
    }
    queue = next
  }
  return { item, shared, uses }
}

/**
 * Whether what was asked for is there: `none` when nothing can be read (no item named, or a site
 * that serves no registry documents), then `loading`, then `ready` or `failed`.
 */
export type ReadState = "none" | "loading" | "ready" | "failed"

/**
 * What `read` resolves to, for the thing `key` names: nothing while it is on the way or after it
 * failed, and nothing of the last key's once the key has changed. No key, nothing read.
 */
function useRead<Value>(
  key: string | undefined,
  read: () => Promise<Value>
): { state: ReadState; value: Value | undefined } {
  const [settled, setSettled] = useState<{ key: string; value?: Value }>()
  // The newest reader, for the effect: it reads again when the key changes, not on every render.
  const reader = useRef(read)
  useEffect(() => {
    reader.current = read
  })
  useEffect(() => {
    if (key === undefined) return
    let live = true
    // What could not be read settles with no value, which is how a failure is told.
    void reader
      .current()
      .catch(() => undefined)
      .then((value) => {
        if (live) setSettled(value === undefined ? { key } : { key, value })
      })
    return () => {
      live = false
    }
  }, [key])
  if (key === undefined) return { state: "none", value: undefined }
  if (settled?.key !== key) return { state: "loading", value: undefined }
  return settled.value === undefined
    ? { state: "failed", value: undefined }
    : { state: "ready", value: settled.value }
}

type Chosen = {
  /** The combinations the embed has, the one shown, and how the reader chooses another. */
  available: readonly Combination[]
  current: Combination | undefined
  choose: (id: string) => void
}

/**
 * An item's code as a project gets it, for `<!-- ::component-code name="…" -->`: the files for
 * the reader's framework and base and the page's style, each with its markup, read once the
 * embed is on the page. `combinations` is the embed's attribute (`"react/base, vue/ark"`).
 */
export function useComponentCode(
  name: string | undefined,
  combinations?: string,
  /** Where each type of file is written in a project. Default: `INSTALL_FOLDERS`. */
  folders?: Readonly<Record<string, string>>
): Chosen & { state: ReadState; files: readonly ShownFile[] } {
  const { registryItem, codeStyle } = useComponentDocs()
  const chosen = useCombination(combinationList(combinations))
  const address = name && registryItem ? registryItem(name) : undefined
  const { state, value } = useRead(address, () => readItem(address!))
  const highlight = useHighlighter(address !== undefined)
  const combination = chosen.current?.id
  const files = useMemo(
    () =>
      value && combination
        ? installedFiles(value, combination, codeStyle, folders).map(
            (file) => ({ ...file, html: highlight(file.source, file.lang) })
          )
        : [],
    [value, combination, codeStyle, folders, highlight]
  )
  return { ...chosen, state, files }
}

/**
 * An item's installation, for `<!-- ::installation name="…" -->`. `name` may list several items:
 * a command adds them all (`names`), and the steps by hand copy the first and add the others.
 * The steps are read only once `open` (a reader on the command's tab never pays for them): the
 * components to add first (`uses`), the packages to install, and the files to copy, each with
 * its markup.
 */
export function useInstallation(
  name: string | undefined,
  combinations?: string,
  {
    open = true,
    provided,
    skipPackage,
    folders,
  }: {
    /** Whether the steps by hand are shown. Default: true. */
    open?: boolean
    /** The registry's items a project has from its setup: never a step of their own. */
    provided?: readonly string[]
    /** The packages a project has from its setup: left out of the ones to install. */
    skipPackage?: (name: string) => boolean
    /** Where each type of file is written in a project. Default: `INSTALL_FOLDERS`. */
    folders?: Readonly<Record<string, string>>
  } = {}
): Chosen & {
  names: string[]
  state: ReadState
  uses: readonly string[]
  packages: readonly string[]
  files: readonly ShownFile[]
} {
  const { registryItem, codeStyle } = useComponentDocs()
  const chosen = useCombination(combinationList(combinations))
  const names = itemNames(name)
  const first = names[0]
  const combination = chosen.current?.id
  const readable = first !== undefined && registryItem !== undefined
  const wanted = readable && open && combination !== undefined
  const { state, value } = useRead(
    wanted
      ? [registryItem(first), combination, ...(provided ?? [])].join(" ")
      : undefined,
    () => readInstallation(first!, registryItem!, combination!, provided)
  )
  const highlight = useHighlighter(wanted)
  const steps = useMemo(() => {
    if (!value || !combination) return { uses: [], packages: [], files: [] }
    return {
      // The other items a pattern names, before the ones the first item uses.
      uses: [...new Set([...itemNames(name).slice(1), ...value.uses])],
      packages: neededPackages(value.item, combination, skipPackage),
      files: [value.item, ...value.shared]
        .flatMap((item) =>
          installedFiles(item, combination, codeStyle, folders)
        )
        .map((file) => ({ ...file, html: highlight(file.source, file.lang) })),
    }
  }, [value, combination, codeStyle, folders, highlight, skipPackage, name])
  return {
    ...chosen,
    names,
    // Steps not opened yet are on the way; steps that cannot be read are none.
    state: readable && state === "none" ? "loading" : state,
    ...steps,
  }
}

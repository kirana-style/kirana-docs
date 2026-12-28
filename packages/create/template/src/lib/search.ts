import { search as rank } from "@kirana-docs/core/search"
import type { SearchRecord } from "@kirana-docs/core/types"

let records: readonly SearchRecord[] = []
let loading: Promise<void> | undefined

/** Loads what search reads, once, when a reader first reaches for it. */
export function loadSearch(): Promise<void> {
  loading ??= import("@/generated/search.gen").then((module) => {
    records = module.SEARCH
  })
  return loading
}

export const search = (query: string) => rank(records, query)

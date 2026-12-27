import { relation } from "@kirana-style/core"

import { disclosure } from "@/lib/kirana/states"

/** A collapsible section, read by what is inside it (`group/collapsible`). */
export const collapsibleScope = relation("collapsible")

export const OPEN = {
  base: collapsibleScope.within(disclosure.open.base),
  aria: collapsibleScope.within(disclosure.open.aria),
  ark: collapsibleScope.within(disclosure.open.ark),
  ng: collapsibleScope.within(disclosure.open.ng),
  reka: collapsibleScope.within(disclosure.open.reka),
  bits: collapsibleScope.within(disclosure.open.bits),
  uisdk: collapsibleScope.within(disclosure.open.uisdk),
}

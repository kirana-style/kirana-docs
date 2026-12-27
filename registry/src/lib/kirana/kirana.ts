import { exclusiveAcross } from "@kirana-style/states"
import * as Base from "@kirana-style/states/base-ui"
import * as Aria from "@kirana-style/states/react-aria"
import * as Ark from "@kirana-style/states/ark-ui"
import * as Reka from "@kirana-style/states/reka-ui"
import * as Bits from "@kirana-style/states/bits-ui"
import * as KiranaUi from "@kirana-style/states/kirana-ui"
import * as UiSdk from "@kirana-style/states/ui-sdk"
import type { KiranaConfig } from "@kirana-style/core/config"

import type { StateKeys } from "./states"

export const orientation = {
  horizontal: {
    base: Base.Separator.orientation.horizontal,
    aria: '[aria-orientation="horizontal"]',
    ark: '[data-orientation="horizontal"]',
    reka: '[data-orientation="horizontal"]',
    bits: '[data-orientation="horizontal"]',
    uisdk: '[data-orientation="horizontal"]',
  },
  vertical: {
    base: Base.Separator.orientation.vertical,
    aria: '[aria-orientation="vertical"]',
    ark: '[data-orientation="vertical"]',
    reka: '[data-orientation="vertical"]',
    bits: '[data-orientation="vertical"]',
    uisdk: '[data-orientation="vertical"]',
  },
} as const satisfies Record<string, StateKeys>

export const registryConfig = {
  conditions: {
    exclusive: [
      ...Base.exclusive,
      ...Aria.exclusive,
      ...Ark.exclusive,
      ...Reka.exclusive,
      ...Bits.exclusive,
      ...UiSdk.exclusive,
      ...KiranaUi.exclusive,
      [orientation.horizontal.base, orientation.vertical.aria],
      [orientation.vertical.base, orientation.horizontal.aria],
      [orientation.horizontal.aria, orientation.vertical.aria],
      ['[aria-invalid="true"]', Aria.Checkbox.focusVisible],
      [
        '[data-placement^="top"]',
        '[data-placement^="bottom"]',
        '[data-placement^="left"]',
        '[data-placement^="right"]',
      ],
      ['[data-state$="open"]', '[data-state="closed"]'],
      ['[data-swipe-axis="x"]', '[data-swipe-axis="y"]'],
      ['[data-selected-single="true"]', '[data-range-start="true"]'],
      ['[data-selected-single="true"]', '[data-range-middle="true"]'],
      ['[data-selected-single="true"]', '[data-range-end="true"]'],
      ['[data-range-start="true"]', '[data-range-middle="true"]'],
      ['[data-range-end="true"]', '[data-range-middle="true"]'],
      [
        ':is([data-slot="badge"] > *)',
        ':is([data-slot="attachment"][data-orientation="vertical"] [data-slot="attachment-media"] > *)',
      ],
    ],
    exclusiveAcross: /* @__PURE__ */ exclusiveAcross(
      Base,
      Aria,
      Ark,
      Reka,
      Bits
    ),
  },
} satisfies KiranaConfig

/**
 * `registryConfig` with the reset and typeset underneath every Kirana rule: what `kirana-style ui
 * init` spreads into a project's `kirana.config.ts`, beside the reset it imports. `typeset` is the
 * layer of `typeset.css` (the `typeset` item), so an element's own `sx` beats it; a project without
 * it declares an empty layer.
 */
export const installConfig = {
  ...registryConfig,
  layers: { before: ["reset", "typeset"] },
} satisfies KiranaConfig

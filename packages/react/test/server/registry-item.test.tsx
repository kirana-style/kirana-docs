/**
 * A registry item's code on a server: nothing is read there, so a page renders the embed as on
 * the way, which is what a browser then starts from.
 */
import { renderToString } from "react-dom/server"
import { expect, it } from "vite-plus/test"

import { ComponentDocsProvider } from "../../src/components.tsx"
import type { ComponentDocsConfig } from "../../src/components.tsx"
import { useComponentCode, useInstallation } from "../../src/registry-item.ts"

const SITE: ComponentDocsConfig = {
  combinations: [
    { id: "react/base", label: "React · Base UI" },
    { id: "vue/reka", label: "Vue · Reka UI" },
  ],
  registryItem: () => {
    throw new Error("read on a server")
  },
}

it("renders an item's code as on the way, reading nothing", () => {
  function Code() {
    const { state, files, current } = useComponentCode(undefined, "vue/reka")
    return (
      <b>
        {state} {files.length} {current?.id}
      </b>
    )
  }
  expect(
    renderToString(
      <ComponentDocsProvider value={SITE}>
        <Code />
      </ComponentDocsProvider>
    )
  ).toBe("<b>none<!-- --> <!-- -->0<!-- --> <!-- -->vue/reka</b>")
})

it("renders an installation with its items named and its steps on the way", () => {
  function Steps() {
    const { state, names, files, uses } = useInstallation(
      "trace code-block",
      undefined,
      {
        open: false,
      }
    )
    return (
      <b>
        {state} {names.join("+")} {files.length + uses.length}
      </b>
    )
  }
  expect(
    renderToString(
      <ComponentDocsProvider value={SITE}>
        <Steps />
      </ComponentDocsProvider>
    )
  ).toBe("<b>loading<!-- --> <!-- -->trace+code-block<!-- --> <!-- -->0</b>")
})

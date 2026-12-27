/**
 * A demo's code on a server: nothing is fetched there and nothing coloured, so a page made
 * ahead says the code is on the way, which is what a browser then starts from.
 */
import { renderToString } from "react-dom/server"
import { expect, it } from "vite-plus/test"

import { ComponentDocsProvider } from "../../src/components.tsx"
import type { ComponentDocsConfig } from "../../src/components.tsx"
import { useDemoCode } from "../../src/demo-code.ts"

const SITE: ComponentDocsConfig = {
  combinations: [{ id: "react/base", label: "React · Base UI" }],
  demoCode: (item) => `/r/demos/${item}.json`,
}

function Shown({ item }: { item?: string }) {
  const { status, files, highlight } = useDemoCode(item, "react/base")
  return (
    <output data-files={files.length}>
      {status}: {highlight("a < b", "ts")}
    </output>
  )
}

it("renders a demo's code as on the way, asking for nothing", () => {
  expect(
    renderToString(
      <ComponentDocsProvider value={SITE}>
        <Shown item="button-demo" />
      </ComponentDocsProvider>
    )
  ).toBe(
    '<output data-files="0">loading<!-- -->: <!-- -->a &amp;lt; b</output>'
  )
})

it("renders none where nothing is served", () => {
  expect(
    renderToString(
      <ComponentDocsProvider value={{ combinations: SITE.combinations }}>
        <Shown item="button-demo" />
      </ComponentDocsProvider>
    )
  ).toContain(">none<")
})

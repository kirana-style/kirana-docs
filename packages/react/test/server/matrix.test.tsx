/** The components' matrix on a server: the first framework's table, its links not yet marked as live. */
import { renderToString } from "react-dom/server"
import { expect, it } from "vite-plus/test"

import { ComponentDocsProvider } from "../../src/components.tsx"
import { useComponentsMatrix } from "../../src/matrix.ts"
import { DocsProvider } from "../../src/provider.tsx"
import { config } from "../fixtures.tsx"

it("renders the first framework's table, before the page runs", () => {
  function Looked() {
    const { framework, filter, columns, rows, hydrated } =
      useComponentsMatrix("components")
    return (
      <output data-hydrated={hydrated}>
        {framework} {filter} {columns.length} {rows.map((row) => row.title)}
      </output>
    )
  }
  const html = renderToString(
    <DocsProvider
      value={config({
        pages: [
          {
            href: "/docs/components/button/vue-reka",
            title: "Button",
            description: "",
            section: "components",
            order: 1,
            variant: {
              id: "vue/reka",
              label: "Vue · Reka UI",
              name: "Button",
              of: "/docs/components/button",
              default: true,
              siblings: [],
            },
          },
        ],
      })}
    >
      <ComponentDocsProvider value={{ combinations: [] }}>
        <Looked />
      </ComponentDocsProvider>
    </DocsProvider>
  )
  expect(html).toBe(
    '<output data-hydrated="false">vue<!-- --> <!-- -->all<!-- --> <!-- -->1<!-- --> <!-- -->Button</output>'
  )
})

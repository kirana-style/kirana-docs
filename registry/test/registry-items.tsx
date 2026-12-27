/**
 * A registry for the tests of what reads one: its items by name, the site that serves them, and
 * a fetch that answers their addresses alone. Every other request goes to the real fetch: the
 * page's own stylesheet is asked for again while the tests run.
 */
import type { ReactNode } from "react"
import { highlightCss } from "@kirana-docs/core/highlight-css"
import { extensions } from "@kirana-docs/core/markdown"
import { ComponentDocsProvider } from "@kirana-docs/react/components"
import type { ComponentDocsConfig } from "@kirana-docs/react/components"
import { DocsDocument } from "@kirana-docs/react/document"
import type { Directives } from "@kirana-docs/react/document"
import type { RegistryItem } from "@kirana-docs/react/registry-item"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { vi } from "vite-plus/test"

import { proseComponents, proseDirectives } from "@/components/docs/prose"
import { Docs } from "./page.tsx"

const LONG = Array.from(
  { length: 30 },
  (_, index) => `export const step${index} = ${index}`
).join("\n")

export const REGISTRY: Record<string, RegistryItem> = {
  button: {
    type: "component",
    registryDependencies: ["tokens", "@other/reset"],
    dependencies: { "@acme/styles": "^1.0.0", clsx: "^2.0.0" },
    styles: [
      {
        path: "button.styles.ts",
        type: "ui",
        content:
          'import { theme } from "@/registry/lib/tokens"\n\nexport const button = { color: theme.primary }\n',
      },
    ],
    frameworks: {
      react: {
        base: {
          files: [
            {
              path: "button.tsx",
              type: "ui",
              content:
                'import { button } from "@/registry/ui/button.styles"\n\nexport function Button() {\n  return <button sx={button} />\n}\n',
            },
          ],
          dependencies: { "@base-ui/react": "^1.0.0" },
          registryDependencies: ["spinner"],
        },
        aria: {
          files: [
            {
              path: "button.tsx",
              type: "ui",
              content:
                'import { Button as Aria } from "react-aria-components"\n\nexport const Button = Aria\n',
            },
          ],
          dependencies: { "react-aria-components": "^1.0.0" },
        },
      },
      vue: { reka: {} },
    },
  },
  // One file: a block with no row of tabs.
  tokens: {
    type: "lib",
    files: [{ path: "tokens.ts", type: "lib", content: `${LONG}\n` }],
  },
  spinner: { type: "component" },
  // Many files with long names and a long line, for a phone.
  wide: {
    type: "component",
    files: [
      "a-very-long-file-name-for-a-part.tsx",
      "another-long-file-name.styles.ts",
      "third-part-of-the-item.tsx",
      "fourth-part.tsx",
      "fifth-part-with-a-long-name.tsx",
    ].map((path) => ({
      path,
      type: "ui",
      content: `export const aVeryLongNameForAThing = defineTokens("theme", { primary: "blue", secondary: "green", third: "red" })\n// ${path}\n`,
    })),
  },
  bare: { type: "component" },
}

const address = (name: string) => `https://registry.example/r/${name}.json`

export const SITE: ComponentDocsConfig = {
  combinations: [
    {
      id: "react/base",
      label: "React · Base UI",
      framework: { id: "react", label: "React" },
      base: "Base UI",
    },
    {
      id: "react/aria",
      label: "React · React Aria",
      framework: { id: "react", label: "React" },
      base: "React Aria",
    },
    {
      id: "vue/reka",
      label: "Vue · Reka UI",
      framework: { id: "vue", label: "Vue" },
      base: "Reka UI",
    },
  ],
  registryItem: address,
}

/** The engine's stylesheet, which a site's content step writes to a file it loads. */
export function coloured() {
  const sheet = document.createElement("style")
  sheet.textContent = highlightCss()
  document.head.append(sheet)
}

/**
 * The registry answering. With `held`, each answer waits for `release()`, so a test of the wait
 * holds the answer itself; with `down`, the network refuses.
 */
export function registry({ held = false, down = false } = {}) {
  const real = window.fetch.bind(window)
  const asked: string[] = []
  let release = () => {}
  const gate = held
    ? new Promise<void>((resolve) => {
        release = resolve
      })
    : Promise.resolve()
  vi.spyOn(window, "fetch").mockImplementation(async (input, init) => {
    const url = String(input instanceof Request ? input.url : input)
    if (!url.startsWith("https://registry.example/")) return real(input, init)
    const name = url.split("/r/")[1]!.replace(".json", "")
    asked.push(name)
    await gate
    if (down) throw new TypeError("Failed to fetch")
    const item = REGISTRY[name]
    return item
      ? Response.json(item)
      : new Response("Not found", { status: 404 })
  })
  return { asked, release }
}

/** A docs page of a component library's site. */
export function Site({
  children,
  value,
}: {
  children: ReactNode
  value?: Partial<ComponentDocsConfig>
}) {
  return (
    <Docs>
      <ComponentDocsProvider value={{ ...SITE, ...value }}>
        <article style={{ maxWidth: 736, padding: 20 }}>{children}</article>
      </ComponentDocsProvider>
    </Docs>
  )
}

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
export function Written({
  lines,
  directives,
  value,
}: {
  lines: string[]
  directives: Directives
  value?: Partial<ComponentDocsConfig>
}) {
  return (
    <Site {...(value ? { value } : {})}>
      <DocsDocument
        document={parseMarkdown(lines.join("\n"), { extensions })}
        components={proseComponents}
        directives={{ ...proseDirectives, ...directives }}
      />
    </Site>
  )
}

export const all = <E extends Element = HTMLElement>(selector: string) => [
  ...document.querySelectorAll<E>(selector),
]
export const style = (element: Element) => getComputedStyle(element)
export const box = (element: Element) => element.getBoundingClientRect()

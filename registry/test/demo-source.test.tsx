import type { ReactNode } from "react"
import { css } from "@kirana-style/core"
import { highlightCss } from "@kirana-docs/core/highlight-css"
import { extensions } from "@kirana-docs/core/markdown"
import { ComponentDocsProvider } from "@kirana-docs/react/components"
import type { ComponentDocsConfig } from "@kirana-docs/react/components"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { afterEach, beforeAll, expect, it, vi } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { DemoSource, demoSourceDirectives } from "@/components/docs/demo-source"
import { proseComponents, proseDirectives } from "@/components/docs/prose"
import { Docs, contrast, mount } from "./page.tsx"

// The engine's stylesheet, which a site's content step writes to a file it loads.
beforeAll(() => {
  const sheet = document.createElement("style")
  sheet.textContent = highlightCss()
  document.head.append(sheet)
})
afterEach(() => {
  localStorage.clear()
  document.cookie = "docs-ui-combination=; path=/; max-age=0"
})

const SITE: ComponentDocsConfig = {
  combinations: [
    { id: "react/base", label: "React · Base UI" },
    { id: "react/aria", label: "React · React Aria" },
    { id: "vue/reka", label: "Vue · Reka UI" },
  ],
  demoCode: (item) => `/r/demos/${item}.json`,
}

function Site({
  children,
  value,
}: {
  children: ReactNode
  value?: ComponentDocsConfig
}) {
  return (
    <Docs>
      <ComponentDocsProvider value={value ?? SITE}>
        <article style={{ maxWidth: 736, padding: 20 }}>{children}</article>
      </ComponentDocsProvider>
    </Docs>
  )
}

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({
  lines,
  value,
}: {
  lines: string[]
  value?: ComponentDocsConfig
}) {
  return (
    <Site {...(value ? { value } : {})}>
      <DocsDocument
        document={parseMarkdown(lines.join("\n"), { extensions })}
        components={proseComponents}
        directives={{ ...proseDirectives, ...demoSourceDirectives }}
      />
    </Site>
  )
}

/**
 * The site answering for its demos' code: each address has the document the test gives it, a
 * status, or a promise the test settles. Every other address is fetched for real: the page's
 * stylesheet fetches itself again, and an answer made up for it would replace every style.
 */
function serving(answers: Record<string, unknown>) {
  const real = window.fetch.bind(window)
  return vi.spyOn(window, "fetch").mockImplementation((input, init) => {
    if (typeof input !== "string" || !(input in answers))
      return real(input, init)
    const answer = answers[input]
    if (answer instanceof Promise) return answer as Promise<Response>
    if (typeof answer === "number")
      return Promise.resolve(new Response("Not found", { status: answer }))
    return Promise.resolve(new Response(JSON.stringify(answer)))
  })
}

const all = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
]
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()
const captions = () => all("figcaption").map((caption) => caption.textContent)
const sources = () => all("pre").map((pre) => pre.textContent)
const said = () => all("article p").map((line) => line.textContent)

const FORM = [
  'import { useForm } from "react-hook-form"',
  "",
  "// The finished form.",
  "export function FormDemo() {",
  ...Array.from(
    { length: 20 },
    (_, index) => `  const field${index} = ${index}`
  ),
  "  return <form />",
  "}",
].join("\n")

it("shows a demo's whole code under its title, folded when it is long", async () => {
  await browser.viewport(1280, 800)
  serving({
    "/r/demos/form-demo.json": {
      "react/base": FORM,
      "vue/reka": "<template>\n  <form />\n</template>",
    },
  })
  await mount(
    <Written
      lines={[
        "The finished form:",
        "",
        '<!-- ::demo-source item="form-demo" title="form.tsx" -->',
        "",
        "After.",
      ]}
    />
  )
  await expect.poll(sources).toEqual([FORM])
  // The site's default combination, since the embed names none.
  expect(captions()).toEqual(["form.tsxExpand"])
  const [pre] = all("pre")
  expect(pre!.getAttribute("data-lang")).toBe("tsx")
  await expect
    .poll(() => pre!.querySelector(".th-keyword")?.textContent)
    .toBe("import")
  // The code block's own frame, on the page's ground, as wide as the text.
  const figure = pre!.closest("figure")!
  expect(box(figure).width).toBe(696)
  expect(style(figure).backgroundColor).toBe(
    style(document.documentElement).backgroundColor
  )
  // Long code starts folded, and opens from its header.
  const panel = pre!.parentElement!
  expect(box(panel).height).toBe(256)
  const toggle = figure.querySelector<HTMLElement>("figcaption button")!
  expect(toggle.getAttribute("aria-expanded")).toBe("false")
  await userEvent.click(toggle)
  await expect.poll(() => box(panel).height).toBeGreaterThan(400)
})

it("follows the reader's framework and base among those the embed names", async () => {
  const fetched = serving({
    "/r/demos/form-demo.json": {
      "react/base": "const base = 1",
      "react/aria": { same: "react/base" },
      "vue/reka": "<template>reka</template>",
    },
  })
  localStorage.setItem("docs-ui:combination", "vue/reka")
  await mount(
    <Written
      lines={[
        '<!-- ::demo-source item="form-demo" combinations="react/base,vue/reka" -->',
        "",
        '<!-- ::demo-source item="form-demo" combinations="react/base,react/aria" -->',
        "",
        '<!-- ::demo-source item="form-demo" -->',
      ]}
    />
  )
  // The reader's where the embed has it, the embed's first where it has not, and the site's
  // default where the embed names none.
  await expect
    .poll(sources)
    .toEqual(["<template>reka</template>", "const base = 1", "const base = 1"])
  // A block with no title is named by its language.
  expect(captions()).toEqual(["VUE", "TSX", "TSX"])
  expect(
    fetched.mock.calls.filter(([input]) => input === "/r/demos/form-demo.json")
  ).toHaveLength(3)
})

it("shows the files a demo imports, a block each under the file's name", async () => {
  serving({
    "/r/demos/form-demo.parts.json": {
      "react/base": {
        "components/form/field-row.tsx": "export const row = 1",
        "components/form/schema.ts": "export const schema = 2",
      },
    },
    "/parts/form-demo": {
      "react/base": { "components/elsewhere/row.tsx": "export const far = 3" },
    },
  })
  const { render } = await mount(
    <Written
      lines={[
        '<!-- ::demo-source item="form-demo" parts="true" title="Not a part\'s name" -->',
      ]}
    />
  )
  await expect
    .poll(sources)
    .toEqual(["export const row = 1", "export const schema = 2"])
  expect(captions()).toEqual(["field-row.tsx", "schema.ts"])
  expect(all("pre").map((pre) => pre.getAttribute("data-lang"))).toEqual([
    "tsx",
    "ts",
  ])
  // Each a file, by its drawing.
  for (const caption of all("figcaption"))
    expect(caption.querySelector("svg")!.childElementCount).toBeGreaterThan(0)

  // A combination whose demo imports nothing of its own shows nothing, and says nothing.
  render(
    <Written
      lines={[
        "Before.",
        "",
        '<!-- ::demo-source item="form-demo" parts="true" combinations="vue/reka" -->',
      ]}
    />
  )
  await expect.poll(said).toEqual(["Before."])
  expect(all("figure")).toHaveLength(0)

  // A site that serves its parts elsewhere says where, in a part of its own.
  render(
    <Site>
      <DemoSource
        item="form-demo"
        parts="true"
        partsAddress={() => "/parts/form-demo"}
      />
    </Site>
  )
  await expect.poll(sources).toEqual(["export const far = 3"])
})

it("says the code is on the way, and why it is not there", async () => {
  let answer!: (response: Response) => void
  serving({
    "/r/demos/slow.json": new Promise<Response>((resolve) => {
      answer = resolve
    }),
    "/r/demos/gone.json": 404,
    "/r/demos/other.json": { "vue/reka": "<template />" },
  })
  await mount(
    <Written
      lines={[
        '<!-- ::demo-source item="slow" -->',
        "",
        '<!-- ::demo-source item="gone" -->',
        "",
        '<!-- ::demo-source item="other" -->',
        "",
        "<!-- ::demo-source -->",
      ]}
    />
  )
  await expect
    .poll(said)
    .toEqual([
      "Loading the code of slow",
      "The code of gone could not be read.",
      "No code for other.",
      "No code: the embed names no item.",
    ])
  // Only what is on the way is a status: the rest is said once and stays.
  expect(all('[role="status"]').map((line) => line.textContent)).toEqual([
    "Loading the code of slow",
  ])
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const line of all("article p"))
      await expect
        .poll(() => contrast(line), {
          message: `${scheme}: ${line.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
  answer(new Response(JSON.stringify({ "react/base": "const a = 1" })))
  await expect.poll(sources).toEqual(["const a = 1"])
  expect(document.querySelector('[role="status"]')).toBeNull()
})

it("says so where the site serves no demo's code, and asks for nothing", async () => {
  const fetched = serving({})
  await mount(
    <Written
      value={{ combinations: SITE.combinations }}
      lines={['<!-- ::demo-source item="form-demo" -->']}
    />
  )
  expect(said()).toEqual(["No code for form-demo."])
  expect(
    fetched.mock.calls.filter(
      ([input]) => typeof input === "string" && input.includes("form-demo")
    )
  ).toHaveLength(0)
})

it("says its words in a site's own language, and takes a site's own styles", async () => {
  const own = css({ marginInlineStart: "12px" })
  let answer!: (response: Response) => void
  serving({
    "/r/demos/gagal.json": 500,
    "/r/demos/ada.json": { "react/base": "const a = 1" },
    "/r/demos/lambat.json": new Promise<Response>((resolve) => {
      answer = resolve
    }),
  })
  const words = {
    loading: (item: string) => `Memuat kode ${item}`,
    failed: (item: string) => `Kode ${item} tidak terbaca.`,
    missing: () => "Tidak ada kode.",
  }
  await mount(
    <Site>
      <DemoSource item="lambat" words={words} sx={own} />
      <DemoSource item="gagal" words={words} sx={own} />
      <DemoSource words={words} sx={own} />
      <DemoSource item="ada" combinations="vue/reka" words={words} sx={own} />
      <DemoSource item="ada" title="a.ts" sx={own} />
    </Site>
  )
  await expect
    .poll(said)
    .toEqual([
      "Memuat kode lambat",
      "Kode gagal tidak terbaca.",
      "Tidak ada kode.",
      "Tidak ada kode.",
    ])
  await expect.poll(captions).toEqual(["a.ts"])
  for (const part of [...all("article p"), ...all("figure")])
    expect(style(part).marginLeft).toBe("12px")
  answer(new Response("{}"))
  await expect.poll(() => said()[0]).toBe("Tidak ada kode.")
})

it("keeps a long line inside a phone", async () => {
  await browser.viewport(390, 800)
  serving({
    "/r/demos/wide.json": {
      "react/base":
        'export const theme = defineTokens("theme", { primary: "blue", secondary: "green", accent: "red" })',
    },
  })
  await mount(
    <Written
      lines={[
        '<!-- ::demo-source item="wide" title="packages/a-very-long-folder/with-a-very-long-file-name.tsx" -->',
      ]}
    />
  )
  await expect.poll(() => sources().length).toBe(1)
  expect(document.documentElement.scrollWidth).toBe(390)
  const panel = all("pre")[0]!.parentElement!
  expect(panel.scrollWidth).toBeGreaterThan(panel.clientWidth)
  expect(box(all("figure button")[0]!).right).toBeLessThanOrEqual(370)
})

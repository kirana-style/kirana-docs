import type { ReactNode } from "react"
import { expect, it, vi } from "vite-plus/test"

import { ComponentDocsProvider } from "../src/components.tsx"
import type { ComponentDocsConfig } from "../src/components.tsx"
import {
  demoLanguage,
  fileLanguage,
  firstLines,
  partsAddress,
  useDemoCode,
} from "../src/demo-code.ts"
import { mount } from "./mount.tsx"

const SITE: ComponentDocsConfig = {
  combinations: [
    { id: "react/base", label: "React · Base UI" },
    { id: "react/aria", label: "React · React Aria" },
    { id: "vue/reka", label: "Vue · Reka UI" },
  ],
  demoCode: (item) => `/r/demos/${item}.json`,
}

const within = (node: ReactNode, overrides?: Partial<ComponentDocsConfig>) => (
  <ComponentDocsProvider value={{ ...SITE, ...overrides }}>
    {node}
  </ComponentDocsProvider>
)

/**
 * The site answering for its demos: each address has what the test gives it, a document, a
 * status, a promise the test settles, or a function that makes one of them when asked. Every
 * other address is fetched for real.
 */
function serving(answers: Record<string, unknown>) {
  const real = window.fetch.bind(window)
  return vi.spyOn(window, "fetch").mockImplementation((input, init) => {
    if (typeof input !== "string" || !(input in answers))
      return real(input, init)
    const given = answers[input]
    // A function is asked when the address is: a failure made ahead would be nobody's yet.
    const answer: unknown = typeof given === "function" ? given() : given
    if (answer instanceof Promise) return answer as Promise<Response>
    if (typeof answer === "number")
      return Promise.resolve(new Response("Not found", { status: answer }))
    return Promise.resolve(
      new Response(typeof answer === "string" ? answer : JSON.stringify(answer))
    )
  })
}

/** What an embed draws from the hook: its status, and each file with its language and markup. */
function Shown({
  item,
  combination,
  parts,
  partsAt,
}: {
  item?: string
  combination?: string
  parts?: boolean
  partsAt?: (address: string) => string
}) {
  const { status, files, highlight } = useDemoCode(item, combination, {
    ...(parts === undefined ? {} : { parts }),
    ...(partsAt ? { partsAddress: partsAt } : {}),
  })
  return (
    <section>
      <output data-for={combination}>{status}</output>
      {files.map((file) => (
        <pre
          key={file.path ?? ""}
          data-path={file.path}
          data-name={file.name}
          data-lang={file.lang}
          dangerouslySetInnerHTML={{
            __html: highlight(file.source, file.lang),
          }}
        />
      ))}
    </section>
  )
}

const status = () => document.querySelector("output")?.textContent
type Drawn = { path?: string; name?: string; lang?: string; text: string }
const files = (): Drawn[] =>
  [...document.querySelectorAll("pre")].map((file) => {
    const { path, name, lang } = file.dataset
    return {
      ...(path === undefined ? {} : { path }),
      ...(name === undefined ? {} : { name }),
      ...(lang === undefined ? {} : { lang }),
      text: file.textContent,
    }
  })

const BUTTON = {
  "react/base": 'export const a = "base"',
  "react/aria": { same: "react/base" },
  "vue/reka": {
    lucide: "<template>lucide</template>",
    tabler: "<template>tabler</template>",
  },
}

it("reads a demo's code for the combination asked for, coloured once the highlighter is there", async () => {
  const fetched = serving({ "/r/demos/button-demo.json": BUTTON })
  const { render } = mount(
    within(<Shown item="button-demo" combination="react/base" />)
  )
  await expect.poll(status).toBe("ready")
  expect(files()).toEqual([{ lang: "tsx", text: 'export const a = "base"' }])
  await expect
    .poll(() => document.querySelector("pre .th-keyword")?.textContent)
    .toBe("export")

  // A combination whose code is another's has that code; the document is not asked for again.
  render(within(<Shown item="button-demo" combination="react/aria" />))
  await expect
    .poll(() => document.querySelector("output")!.dataset.for)
    .toBe("react/aria")
  await expect
    .poll(files)
    .toEqual([{ lang: "tsx", text: 'export const a = "base"' }])
  // A demo that draws icons has a source for each library: the site's, or its first.
  render(within(<Shown item="button-demo" combination="vue/reka" />))
  await expect
    .poll(files)
    .toEqual([{ lang: "vue", text: "<template>lucide</template>" }])
  render(
    within(<Shown item="button-demo" combination="vue/reka" />, {
      iconLibrary: "tabler",
    })
  )
  await expect
    .poll(files)
    .toEqual([{ lang: "vue", text: "<template>tabler</template>" }])
  render(
    within(<Shown item="button-demo" combination="vue/reka" />, {
      iconLibrary: "phosphor",
    })
  )
  await expect
    .poll(files)
    .toEqual([{ lang: "vue", text: "<template>lucide</template>" }])
  expect(
    fetched.mock.calls.filter(
      ([input]) => input === "/r/demos/button-demo.json"
    )
  ).toHaveLength(1)

  // A combination the demo has no code in has no file, and that is no failure.
  render(within(<Shown item="button-demo" combination="svelte/bits" />))
  await expect.poll(files).toEqual([])
  expect(status()).toBe("ready")
})

it("shows the site's default combination where the embed names none", async () => {
  serving({ "/r/demos/card.json": { ...BUTTON, "react/empty": {} } })
  const { render } = mount(within(<Shown item="card" />))
  await expect
    .poll(files)
    .toEqual([{ lang: "tsx", text: 'export const a = "base"' }])
  render(
    within(<Shown item="card" />, {
      defaultCombination: (ids) => ids.find((id) => id.startsWith("vue/")),
    })
  )
  await expect
    .poll(files)
    .toEqual([{ lang: "vue", text: "<template>lucide</template>" }])
  // A demo written for no icon library has no code to show.
  render(within(<Shown item="card" combination="react/empty" />))
  await expect.poll(files).toEqual([])
  expect(status()).toBe("ready")
  render(within(<Shown item="card" />))
  await expect.poll(() => files().length).toBe(1)
  // A site with no combination has none to show.
  render(within(<Shown item="card" />, { combinations: [] }))
  await expect.poll(files).toEqual([])
  expect(status()).toBe("ready")
})

it("says a demo's code is on the way until the site has answered", async () => {
  let answer!: (response: Response) => void
  serving({
    "/r/demos/slow.json": new Promise<Response>((resolve) => {
      answer = resolve
    }),
  })
  mount(within(<Shown item="slow" combination="react/base" />))
  await expect.poll(status).toBe("loading")
  expect(files()).toEqual([])
  answer(new Response(JSON.stringify({ "react/base": "const a = 1" })))
  await expect.poll(status).toBe("ready")
  expect(files()).toEqual([{ lang: "tsx", text: "const a = 1" }])
})

it("leaves an answer for a demo the embed has left", async () => {
  let answer!: (response: Response) => void
  let refuse!: (reason: Error) => void
  const fetched = serving({
    "/r/demos/first.json": new Promise<Response>((resolve) => {
      answer = resolve
    }),
    "/r/demos/second.json": new Promise<Response>((_, reject) => {
      refuse = reject
    }),
    "/r/demos/third.json": { "react/base": "const third = 3" },
  })
  const asked = (item: string) =>
    fetched.mock.calls.some(([input]) => input === `/r/demos/${item}.json`)
  const { render } = mount(
    within(<Shown item="first" combination="react/base" />)
  )
  await expect.poll(() => asked("first")).toBe(true)
  render(within(<Shown item="second" combination="react/base" />))
  await expect.poll(() => asked("second")).toBe(true)
  expect(status()).toBe("loading")
  render(within(<Shown item="third" combination="react/base" />))
  await expect.poll(files).toEqual([{ lang: "tsx", text: "const third = 3" }])
  // The first demo's answer and the second's failure come after: neither is the third's.
  answer(new Response(JSON.stringify({ "react/base": "const first = 1" })))
  refuse(new Error("offline"))
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(status()).toBe("ready")
  expect(files()).toEqual([{ lang: "tsx", text: "const third = 3" }])
})

it("says a site that did not answer with the demo's document", async () => {
  serving({
    "/r/demos/gone.json": 404,
    "/r/demos/page.json": "<!doctype html><title>Not the demo</title>",
    "/r/demos/list.json": ["not", "a", "document"],
    "/r/demos/offline.json": () =>
      Promise.reject(new TypeError("Failed to fetch")),
  })
  for (const item of ["gone", "page", "list", "offline"]) {
    const { unmount } = mount(
      within(<Shown item={item} combination="react/base" />)
    )
    await expect.poll(status, { message: item }).toBe("failed")
    expect(files()).toEqual([])
    unmount()
  }
})

it("asks for nothing where the site serves no demo's code, or the embed names no item", async () => {
  const fetched = serving({})
  const asked = () =>
    fetched.mock.calls.filter(
      ([input]) => typeof input === "string" && input.includes("/r/demos/")
    )
  const { render } = mount(within(<Shown combination="react/base" />))
  await expect.poll(status).toBe("none")
  render(
    <ComponentDocsProvider value={{ combinations: SITE.combinations }}>
      <Shown item="button-demo" combination="react/base" />
    </ComponentDocsProvider>
  )
  await expect.poll(status).toBe("none")
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(asked()).toHaveLength(0)
  // Nor is the highlighter's own work shown for it.
  expect(files()).toEqual([])
})

it("reads the files a demo imports, each by its name and its own language", async () => {
  const PARTS = {
    "react/base": {
      "components/form/field-row.tsx": "export const row = 1",
      "components/form/schema.ts": { lucide: "export const schema = 2" },
    },
    "react/aria": { same: "react/base" },
    "vue/reka": {
      "components/form/FieldRow.vue": "<template>row</template>",
      "components/form/form.css": ".row { color: red }",
    },
    "svelte/bits": "not a list of files",
  }
  serving({
    "/r/demos/form-demo.parts.json": PARTS,
    "/api/parts/form-demo": {
      "vue/reka": { "components/elsewhere/Row.vue": "<template />" },
    },
  })
  const { render } = mount(
    within(<Shown item="form-demo" combination="react/aria" parts />)
  )
  await expect.poll(files).toEqual([
    {
      path: "components/form/field-row.tsx",
      name: "field-row.tsx",
      lang: "tsx",
      text: "export const row = 1",
    },
    {
      path: "components/form/schema.ts",
      name: "schema.ts",
      lang: "ts",
      text: "export const schema = 2",
    },
  ])
  render(within(<Shown item="form-demo" combination="vue/reka" parts />))
  await expect
    .poll(() => files().map((file) => [file.name, file.lang]))
    .toEqual([
      ["FieldRow.vue", "vue"],
      ["form.css", "css"],
    ])
  // A combination whose demo has no part, or an entry that is no list of files, has none.
  render(within(<Shown item="form-demo" combination="angular/ng" parts />))
  await expect.poll(files).toEqual([])
  render(within(<Shown item="form-demo" combination="svelte/bits" parts />))
  await expect.poll(files).toEqual([])
  expect(status()).toBe("ready")

  // A site that serves its parts elsewhere says where.
  render(
    within(
      <Shown
        item="form-demo"
        combination="vue/reka"
        parts
        partsAt={() => "/api/parts/form-demo"}
      />
    )
  )
  await expect.poll(() => files().map((file) => file.name)).toEqual(["Row.vue"])
})

it("names a demo's language, a file's, and where a demo's parts are", () => {
  expect(demoLanguage("react/base")).toBe("tsx")
  expect(demoLanguage("vue/reka")).toBe("vue")
  expect(demoLanguage("svelte/bits")).toBe("svelte")
  expect(demoLanguage("angular/ng")).toBe("ts")
  expect(demoLanguage(undefined)).toBe("tsx")
  expect(fileLanguage("components/a/row.tsx")).toBe("tsx")
  expect(fileLanguage("lib/schema.ts")).toBe("ts")
  expect(fileLanguage("Row.svelte")).toBe("svelte")
  expect(fileLanguage("data.json")).toBe("json")
  expect(fileLanguage("page.html")).toBe("html")
  expect(fileLanguage("Makefile")).toBe("tsx")
  expect(partsAddress("/r/demos/form.json")).toBe("/r/demos/form.parts.json")
  expect(partsAddress("/api/demo?item=form")).toBe("/api/demo?item=form.parts")
})

it("cuts a source to its first lines", () => {
  expect(firstLines("one\ntwo\nthree\nfour", 3)).toBe("one\ntwo\nthree")
  expect(firstLines("one", 3)).toBe("one")
  expect(firstLines("", 3)).toBe("")
})

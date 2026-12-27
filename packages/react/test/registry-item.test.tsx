import { afterEach, expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { ComponentDocsProvider } from "../src/components.tsx"
import type { ComponentDocsConfig } from "../src/components.tsx"
import {
  INSTALL_FOLDERS,
  installedFiles,
  itemNames,
  neededPackages,
  readInstallation,
  useComponentCode,
  useInstallation,
} from "../src/registry-item.ts"
import type { RegistryItem } from "../src/registry-item.ts"
import { mount } from "./mount.tsx"

const BUTTON: RegistryItem = {
  type: "component",
  registryDependencies: ["tokens", "@kirana/kirana"],
  dependencies: { "@kirana-style/core": "^0.4.0", clsx: "^2.0.0" },
  styles: [
    {
      path: "button.styles.ts",
      type: "ui",
      content:
        'import { theme } from "@/registry/lib/tokens"\nexport const button = {}\n',
    },
  ],
  files: [{ path: "use-press.ts", type: "hook", content: "export {}\n" }],
  frameworks: {
    react: {
      base: {
        files: [
          {
            path: "button.tsx",
            type: "ui",
            content:
              'import { button } from "@/registry/ui/button.styles"\nimport { x } from "@/registry/elsewhere/x"\nconst a = 1 < 2\n',
          },
        ],
        dependencies: { "@base-ui/react": "^1.0.0" },
        registryDependencies: ["spinner"],
      },
      aria: {
        files: [{ path: "button.tsx", type: "ui", content: "export {}\n" }],
        dependencies: { "react-aria-components": "^1.0.0" },
      },
    },
    vue: { reka: { files: [{ path: "button.vue", type: "ui" }] } },
  },
  flattened: {
    builds: {
      vega: {
        base: [
          {
            path: "button.styles.ts",
            type: "ui",
            content: "export const button = { vega: true }\n",
          },
        ],
      },
    },
  },
}

/** What the registry holds, by name: `tokens` reads `scales`, `spinner` is a component. */
const REGISTRY: Record<string, RegistryItem> = {
  button: BUTTON,
  tokens: {
    type: "lib",
    registryDependencies: ["scales", "tokens"],
    files: [{ path: "tokens.ts", type: "lib", content: "export {}\n" }],
  },
  scales: {
    type: "lib",
    files: [{ path: "scales.unknown", type: "lib", content: "scales\n" }],
  },
  spinner: { type: "component" },
  card: { type: "component", styles: [{ path: "card.styles.ts", type: "ui" }] },
}

const address = (name: string) => `https://registry.example/r/${name}.json`

const SITE: ComponentDocsConfig = {
  combinations: [
    { id: "react/base", label: "React · Base UI" },
    { id: "react/aria", label: "React · React Aria" },
    { id: "vue/reka", label: "Vue · Reka UI" },
  ],
  registryItem: address,
  codeStyle: "vega",
}

/**
 * The registry answering its own addresses, and every other request passed to the real fetch.
 * With `held`, each answer waits for `release()`: a test of the wait holds the answer itself.
 */
function registry({ held = false, down = false } = {}) {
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
    asked.push(url.split("/r/")[1]!.replace(".json", ""))
    await gate
    if (down) throw new TypeError("Failed to fetch")
    const item = REGISTRY[asked.at(-1)!]
    return item
      ? Response.json(item)
      : new Response("Not found", { status: 404 })
  })
  return { asked, release }
}

const site = (node: React.ReactNode, value?: Partial<ComponentDocsConfig>) =>
  mount(
    <ComponentDocsProvider value={{ ...SITE, ...value }}>
      {node}
    </ComponentDocsProvider>
  )

afterEach(() => localStorage.clear())

it("writes an item's files as a project gets them, for a framework, a base and a style", () => {
  const files = installedFiles(BUTTON, "react/base", "vega")
  expect(files.map((file) => [file.file, file.lang])).toEqual([
    ["components/ui/button.tsx", "tsx"],
    ["components/ui/button.styles.ts", "ts"],
    ["hooks/use-press.ts", "ts"],
  ])
  // An import of the registry's own file is the project's; one of a type no folder is named for
  // stays as it was written.
  expect(files[0]!.source).toBe(
    'import { button } from "@/components/ui/button.styles"\nimport { x } from "@/registry/elsewhere/x"\nconst a = 1 < 2\n'
  )
  // The style's own build of the modules, where the item has one for the base.
  expect(files[1]!.source).toBe("export const button = { vega: true }\n")
  expect(installedFiles(BUTTON, "react/aria", "vega")[1]!.source).toContain(
    '"@/lib/tokens"'
  )
  expect(installedFiles(BUTTON, "react/base", "luma")[1]!.source).toContain(
    '"@/lib/tokens"'
  )
  expect(installedFiles(BUTTON, "react/base")[1]!.source).toContain(
    '"@/lib/tokens"'
  )
  // A file with no text is empty, and one of a combination the item lacks is left out.
  expect(installedFiles(BUTTON, "vue/reka")[0]).toEqual({
    file: "components/ui/button.vue",
    source: "",
    lang: "vue",
  })
  expect(
    installedFiles(BUTTON, "svelte/bits").map((file) => file.file)
  ).toEqual(["components/ui/button.styles.ts", "hooks/use-press.ts"])
  expect(installedFiles({}, "react")).toEqual([])
  // A site's own folders, and a type it names none for.
  expect(
    installedFiles(REGISTRY.scales!, "react/base", undefined, { ui: "ui" })[0]
  ).toEqual({
    file: "lib/scales.unknown",
    source: "scales\n",
    lang: "plaintext",
  })
  expect(
    installedFiles(BUTTON, "react/base", undefined, { ui: "ui" }).map(
      (file) => file.file
    )
  ).toEqual(["ui/button.tsx", "ui/button.styles.ts", "hook/use-press.ts"])
  expect(INSTALL_FOLDERS.page).toBe("app")
})

it("names the packages a combination needs, without what the project has", () => {
  expect(neededPackages(BUTTON, "react/base")).toEqual([
    "@kirana-style/core",
    "clsx",
    "@base-ui/react",
  ])
  expect(
    neededPackages(BUTTON, "react/aria", (name) =>
      name.startsWith("@kirana-style/")
    )
  ).toEqual(["clsx", "react-aria-components"])
  expect(neededPackages(BUTTON, "vue/reka")).toEqual([
    "@kirana-style/core",
    "clsx",
  ])
  expect(neededPackages({}, "react/base")).toEqual([])
})

it("reads the items a name lists", () => {
  expect(itemNames("trace  code-block ")).toEqual(["trace", "code-block"])
  expect(itemNames("button")).toEqual(["button"])
  expect(itemNames("")).toEqual([])
  expect(itemNames(undefined)).toEqual([])
})

it("follows what an item stands on: modules copied, components and other registries used", async () => {
  const { asked } = registry()
  const read = await readInstallation("button", address, "react/base")
  expect(read.item).toEqual(BUTTON)
  // `tokens` and what it reads are copied; a module that names itself is read once.
  expect(read.shared).toEqual([REGISTRY.tokens, REGISTRY.scales])
  // Another registry's item is not this site's to serve; a component has its own page.
  expect(read.uses).toEqual(["@kirana/kirana", "spinner"])
  expect(asked).toEqual(["button", "tokens", "spinner", "scales"])

  // What a project has from its setup is never read, and a base adds only its own.
  asked.length = 0
  const aria = await readInstallation("button", address, "react/aria", [
    "@kirana/kirana",
    "tokens",
  ])
  expect(aria).toEqual({ item: BUTTON, shared: [], uses: [] })
  expect(asked).toEqual(["button"])

  await expect(
    readInstallation("missing", address, "react/base")
  ).rejects.toThrow("https://registry.example/r/missing.json: 404")
})

function Code({
  name,
  combinations,
  folders,
}: {
  name?: string
  combinations?: string
  folders?: Record<string, string>
}) {
  const { state, files, available, current, choose } = useComponentCode(
    name,
    combinations,
    folders
  )
  return (
    <section>
      <output>{state}</output>
      <i>{current?.id}</i>
      <b>{available.length}</b>
      <button type="button" onClick={() => choose("react/aria")}>
        aria
      </button>
      {files.map((file) => (
        <code
          key={file.file}
          title={file.file}
          data-lang={file.lang}
          dangerouslySetInnerHTML={{ __html: file.html }}
        />
      ))}
    </section>
  )
}

const state = () => document.querySelector("output")!.textContent
const shown = () =>
  [...document.querySelectorAll("code")].map((code) => code.title)

it("gives an item's code for the reader's combination, coloured, once it is read", async () => {
  const { asked, release } = registry({ held: true })
  site(<Code name="button" />)
  // On the way until the registry answers.
  await expect.poll(state).toBe("loading")
  expect(shown()).toEqual([])
  expect(asked).toEqual(["button"])

  release()
  await expect.poll(state).toBe("ready")
  expect(shown()).toEqual([
    "components/ui/button.tsx",
    "components/ui/button.styles.ts",
    "hooks/use-press.ts",
  ])
  const first = document.querySelector("code")!
  // Its characters are drawn, not read as markup, and coloured once the highlighter is there.
  expect(first.textContent).toContain("const a = 1 < 2")
  await expect
    .poll(() => first.querySelector(".th-keyword")?.textContent)
    .toBe("import")
  expect(
    document.querySelector('code[title$="styles.ts"]')!.textContent
  ).toContain("vega: true")

  // Another combination is the same document, read once.
  await userEvent.click(page.getByRole("button", { name: "aria" }))
  await expect
    .poll(() => document.querySelector("i")!.textContent)
    .toBe("react/aria")
  expect(document.querySelector("code")!.textContent).toBe("export {}\n")
  expect(asked).toEqual(["button"])
})

it("keeps to the combinations an embed names, and a site's own folders", async () => {
  registry()
  site(
    <Code
      name="button"
      combinations="vue/reka, react/aria"
      folders={{ ui: "ui" }}
    />
  )
  await expect.poll(state).toBe("ready")
  expect(document.querySelector("b")!.textContent).toBe("2")
  expect(document.querySelector("i")!.textContent).toBe("react/aria")
  expect(shown()[0]).toBe("ui/button.tsx")
})

it("says code that cannot be read, and reads none without a name or an address", async () => {
  const missing = registry()
  const first = site(<Code name="nothing" />)
  await expect.poll(state).toBe("failed")
  expect(missing.asked).toEqual(["nothing"])
  first.unmount()
  vi.restoreAllMocks()

  // The network refusing is said the same.
  registry({ down: true })
  const second = site(<Code name="button" />)
  await expect.poll(state).toBe("failed")
  second.unmount()
  vi.restoreAllMocks()

  const { asked } = registry()
  const third = site(<Code />)
  await expect.poll(state).toBe("none")
  third.unmount()
  const { registryItem: _, ...bare } = SITE
  mount(
    <ComponentDocsProvider value={bare}>
      <Code name="button" />
    </ComponentDocsProvider>
  )
  await expect.poll(state).toBe("none")
  expect(asked).toEqual([])
})

it("shows the item it is asked for now, not the one before it", async () => {
  const held = registry({ held: true })
  const { render, unmount } = site(<Code name="button" />)
  await expect.poll(state).toBe("loading")
  // Another item is asked for before the first answered: the first answer is not shown.
  render(
    <ComponentDocsProvider value={SITE}>
      <Code name="card" />
    </ComponentDocsProvider>
  )
  await expect.poll(() => held.asked).toEqual(["button", "card"])
  held.release()
  await expect.poll(state).toBe("ready")
  expect(shown()).toEqual(["components/ui/card.styles.ts"])

  // And back: on the way again, with nothing of the card's left.
  vi.restoreAllMocks()
  const again = registry({ held: true })
  render(
    <ComponentDocsProvider value={SITE}>
      <Code name="button" />
    </ComponentDocsProvider>
  )
  await expect.poll(state).toBe("loading")
  expect(shown()).toEqual([])
  // Gone before its answer came: nothing is set on what is no longer there.
  unmount()
  again.release()
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(document.querySelector("output")).toBeNull()
})

function Steps(props: {
  name?: string
  combinations?: string
  open?: boolean
  provided?: readonly string[]
  skipPackage?: (name: string) => boolean
}) {
  const { name, combinations, ...options } = props
  const steps = useInstallation(name, combinations, options)
  return (
    <section>
      <output>{steps.state}</output>
      <i>{steps.current?.id}</i>
      <b>{steps.names.join("+")}</b>
      <u>{steps.uses.join(",")}</u>
      <s>{steps.packages.join(",")}</s>
      <button type="button" onClick={() => steps.choose("react/aria")}>
        aria
      </button>
      {steps.files.map((file) => (
        <code
          key={file.file}
          title={file.file}
          dangerouslySetInnerHTML={{ __html: file.html }}
        />
      ))}
    </section>
  )
}

const text = (selector: string) => document.querySelector(selector)!.textContent

it("reads an installation's steps once they are opened, for the reader's combination", async () => {
  const { asked, release } = registry({ held: true })
  const { render } = site(<Steps name="button card" open={false} />)
  // The command's tab knows the items without reading anything.
  await expect.poll(() => text("b")).toBe("button+card")
  expect(state()).toBe("loading")
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(asked).toEqual([])

  render(
    <ComponentDocsProvider value={SITE}>
      <Steps name="button card" />
    </ComponentDocsProvider>
  )
  await expect.poll(() => asked).toEqual(["button"])
  expect(state()).toBe("loading")
  release()
  await expect.poll(state).toBe("ready")
  // The pattern's other item first, then what the first one uses.
  expect(text("u")).toBe("card,@kirana/kirana,spinner")
  expect(text("s")).toBe("@kirana-style/core,clsx,@base-ui/react")
  // The first item's files, then the modules copied with it.
  expect(shown()).toEqual([
    "components/ui/button.tsx",
    "components/ui/button.styles.ts",
    "hooks/use-press.ts",
    "lib/tokens.ts",
    "lib/scales.unknown",
  ])
  await expect
    .poll(() => document.querySelector("code .th-keyword")?.textContent)
    .toBe("import")

  // Another base has other steps: read again for it.
  asked.length = 0
  await userEvent.click(page.getByRole("button", { name: "aria" }))
  await expect
    .poll(() => text("s"))
    .toBe("@kirana-style/core,clsx,react-aria-components")
  expect(text("u")).toBe("card,@kirana/kirana")
  expect(asked).toEqual(["button", "tokens", "scales"])
})

it("leaves out what a project has from its setup", async () => {
  registry()
  site(
    <Steps
      name="button"
      combinations="react/base"
      provided={["@kirana/kirana", "tokens"]}
      skipPackage={(name) => name.startsWith("@kirana-style/")}
    />
  )
  await expect.poll(state).toBe("ready")
  expect(text("u")).toBe("spinner")
  expect(text("s")).toBe("clsx,@base-ui/react")
  expect(shown()).toHaveLength(3)
})

it("says steps that cannot be read, and has none without a name or an address", async () => {
  registry()
  const first = site(<Steps name="button nothing" provided={["tokens"]} />)
  await expect.poll(state).toBe("ready")
  first.unmount()

  // A module it stands on that the registry lacks fails the steps: half of them would mislead.
  const second = site(<Steps name="tokens" />)
  await expect.poll(state).toBe("ready")
  second.unmount()
  const third = site(<Steps name="nothing" />)
  await expect.poll(state).toBe("failed")
  expect(shown()).toEqual([])
  expect(text("u")).toBe("")
  third.unmount()

  const fourth = site(<Steps />)
  await expect.poll(state).toBe("none")
  expect(text("b")).toBe("")
  fourth.unmount()
  const { registryItem: _, ...bare } = SITE
  const fifth = mount(
    <ComponentDocsProvider value={bare}>
      <Steps name="button" />
    </ComponentDocsProvider>
  )
  await expect.poll(state).toBe("none")
  fifth.unmount()
  // A site with no combination has nothing to read the steps for.
  mount(
    <ComponentDocsProvider value={{ ...SITE, combinations: [] }}>
      <Steps name="button" />
    </ComponentDocsProvider>
  )
  await expect.poll(state).toBe("loading")
})

import type { ReactNode } from "react"
import type { PageMeta } from "@kirana-docs/core/types"
import { extensions } from "@kirana-docs/core/markdown"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { afterEach, expect, it, vi } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import {
  COMBINATION_COOKIE,
  COMBINATION_STORAGE,
  ComponentDocsProvider,
  chooseCombination,
  combinationList,
  combinationName,
  groupCombinations,
  readCombinationCookie,
  rememberCombination,
  savedCombination,
  tabCombinations,
  useCombination,
  useFollowingTabs,
  useOptionalComponentDocs,
  usePreview,
  useSavedCombination,
  useVariants,
  withShared,
} from "../src/components.tsx"
import type { Combination, ComponentDocsConfig } from "../src/components.tsx"
import { DocsDocument } from "../src/document.tsx"
import { mount } from "./mount.tsx"

const COMBINATIONS: readonly Combination[] = [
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
  { id: "svelte/bits", label: "Svelte with Bits UI" },
]

const site = (
  overrides?: Partial<ComponentDocsConfig>
): ComponentDocsConfig => ({
  combinations: COMBINATIONS,
  ...overrides,
})

const within = (node: ReactNode, overrides?: Partial<ComponentDocsConfig>) => (
  <ComponentDocsProvider value={site(overrides)}>{node}</ComponentDocsProvider>
)

function forget(name: string) {
  document.cookie = `${name}=; path=/; max-age=0`
}
afterEach(() => {
  forget(COMBINATION_COOKIE)
  forget("ours")
})

/** What an embed shows: the combinations it may, the one it does, and a button for each. */
function Shown({ name = "Shown", only }: { name?: string; only?: string }) {
  const { available, current, choose } = useCombination(combinationList(only))
  return (
    <section aria-label={name}>
      <output>{current?.id ?? "none"}</output>
      {available.map((combination) => (
        <button
          key={combination.id}
          type="button"
          onClick={() => choose(combination.id)}
        >
          {combination.id}
        </button>
      ))}
    </section>
  )
}

const shown = (name = "Shown") =>
  document.querySelector(`[aria-label="${name}"] output`)!.textContent
const offered = (name = "Shown") =>
  [...document.querySelectorAll(`[aria-label="${name}"] button`)].map(
    (button) => button.textContent
  )

it("shows the first combination an item has, or the one the site names", async () => {
  mount(
    within(
      <>
        <Shown name="Every" />
        <Shown name="Some" only="vue/reka, react/aria" />
        <Shown name="Unknown" only="solid/ark" />
      </>
    )
  )
  await expect.poll(() => shown("Every")).toBe("react/base")
  expect(offered("Every")).toEqual(COMBINATIONS.map(({ id }) => id))
  // An item's own combinations, in the site's order and not the embed's.
  expect(offered("Some")).toEqual(["react/aria", "vue/reka"])
  expect(shown("Some")).toBe("react/aria")
  // One the site does not have is not offered, and nothing is shown for it.
  expect(offered("Unknown")).toEqual([])
  expect(shown("Unknown")).toBe("none")

  const defaultCombination = vi.fn((ids: readonly string[]) => ids.at(-1))
  mount(
    within(<Shown name="Default" only="react/aria,vue/reka" />, {
      defaultCombination,
    })
  )
  await expect.poll(() => shown("Default")).toBe("vue/reka")
  expect(defaultCombination).toHaveBeenCalledWith(["react/aria", "vue/reka"])
  // A default the item does not have falls to its first.
  mount(
    within(<Shown name="Elsewhere" only="react/aria,vue/reka" />, {
      defaultCombination: () => "react/base",
    })
  )
  await expect.poll(() => shown("Elsewhere")).toBe("react/aria")
})

it("keeps the reader's choice for the whole site, in storage and in a cookie", async () => {
  mount(
    within(
      <>
        <Shown name="One" />
        <Shown name="Two" only="react/base,vue/reka" />
        <Shown name="Without" only="react/base,react/aria" />
      </>
    )
  )
  await userEvent.click(
    page.getByLabelText("One").getByRole("button", { name: "vue/reka" })
  )
  // Every embed that has it follows; one that does not keeps its own first.
  await expect.poll(() => shown("One")).toBe("vue/reka")
  expect(shown("Two")).toBe("vue/reka")
  expect(shown("Without")).toBe("react/base")
  expect(localStorage.getItem(COMBINATION_STORAGE)).toBe("vue/reka")
  expect(savedCombination()).toBe("vue/reka")
  // The cookie carries it to a server, which reads it from the request.
  expect(document.cookie).toContain(`${COMBINATION_COOKIE}=vue%2Freka`)
  expect(readCombinationCookie(document.cookie)).toBe("vue/reka")

  // A page opened later starts from it.
  mount(within(<Shown name="Later" />))
  await expect.poll(() => shown("Later")).toBe("vue/reka")
})

it("follows a choice made in another tab", async () => {
  mount(within(<Shown />))
  await expect.poll(() => shown()).toBe("react/base")
  localStorage.setItem(COMBINATION_STORAGE, "react/aria")
  window.dispatchEvent(new StorageEvent("storage"))
  await expect.poll(() => shown()).toBe("react/aria")
})

it("keeps the choice under the site's own names", async () => {
  const names = { storage: "ours:combination", cookie: "ours" }
  mount(
    within(
      <>
        <Shown />
        <Saved names={names} />
        <Saved />
      </>,
      { names }
    )
  )
  await userEvent.click(page.getByRole("button", { name: "react/aria" }))
  await expect.poll(() => shown()).toBe("react/aria")
  expect(localStorage.getItem("ours:combination")).toBe("react/aria")
  expect(localStorage.getItem(COMBINATION_STORAGE)).toBeNull()
  expect(readCombinationCookie(document.cookie, "ours")).toBe("react/aria")
  expect(readCombinationCookie(document.cookie)).toBeUndefined()
  expect(savedCombination(names)).toBe("react/aria")
  // A page with no provider reads the same store by its names, and the default's is empty.
  expect(saved()).toEqual(["react/aria", "none"])
})

function Saved({ names }: { names?: { storage: string; cookie: string } }) {
  return <samp>{useSavedCombination(names) ?? "none"}</samp>
}
const saved = () =>
  [...document.querySelectorAll("samp")].map((each) => each.textContent)

it("follows the saved choice on a page with no provider", async () => {
  mount(<Saved />)
  await expect.poll(saved).toEqual(["none"])
  chooseCombination("vue/reka")
  await expect.poll(saved).toEqual(["vue/reka"])
})

it("shows the page's own combination on a page published for one", async () => {
  localStorage.setItem(COMBINATION_STORAGE, "vue/reka")
  const variant: PageMeta = {
    href: "/docs/components/react/aria/button",
    title: "Button",
    description: "A button.",
    section: "components",
    order: 1,
    variant: {
      id: "react/aria",
      label: "React Aria",
      name: "button",
      of: "/docs/components/button",
      default: false,
      siblings: [],
    },
  }
  mount(
    within(
      <DocsDocument
        document={parseMarkdown("<!-- ::shown -->", { extensions })}
        directives={{ shown: Shown }}
        page={variant}
      />
    )
  )
  // Whatever was saved: the page is that variant's.
  await expect.poll(() => shown()).toBe("react/aria")
})

it("takes a browser that refuses storage quietly, and keeps the cookie", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("Refused", "SecurityError")
  })
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Refused", "SecurityError")
  })
  expect(savedCombination()).toBeNull()
  mount(within(<Shown />))
  await expect.poll(() => shown()).toBe("react/base")
  await userEvent.click(page.getByRole("button", { name: "vue/reka" }))
  await expect
    .poll(() => readCombinationCookie(document.cookie))
    .toBe("vue/reka")
  // Nothing is saved to read back, so the page stays on its first.
  expect(shown()).toBe("react/base")
})

it("writes a choice storage holds into a cookie that lacks it", () => {
  // Nothing saved: nothing to write.
  rememberCombination()
  expect(document.cookie).not.toContain(COMBINATION_COOKIE)

  localStorage.setItem(COMBINATION_STORAGE, "vue/reka")
  rememberCombination()
  expect(readCombinationCookie(document.cookie)).toBe("vue/reka")

  // A cookie that says the same is left as it is.
  const written = vi.spyOn(document, "cookie", "set")
  rememberCombination()
  expect(written).not.toHaveBeenCalled()
  written.mockRestore()

  // One that says another is put right, under the site's names too.
  localStorage.setItem("ours:combination", "react/aria")
  document.cookie = "ours=vue%2Freka; path=/"
  rememberCombination({ storage: "ours:combination", cookie: "ours" })
  expect(readCombinationCookie(document.cookie, "ours")).toBe("react/aria")
})

it("reads the choice from a request's cookies", () => {
  expect(readCombinationCookie(undefined)).toBeUndefined()
  expect(readCombinationCookie("")).toBeUndefined()
  expect(
    readCombinationCookie("theme=dark; docs-ui-combination=vue%2Freka")
  ).toBe("vue/reka")
  expect(
    readCombinationCookie("docs-ui-combination=; theme=dark")
  ).toBeUndefined()
  // Not a cookie whose name only ends the same.
  expect(readCombinationCookie("my-docs-ui-combination=x")).toBeUndefined()
  expect(readCombinationCookie("a=1; ours=react%2Fbase", "ours")).toBe(
    "react/base"
  )
})

it("reads an embed's list of combinations", () => {
  expect(combinationList("react/base, react/aria ,,vue/reka")).toEqual([
    "react/base",
    "react/aria",
    "vue/reka",
  ])
  expect(combinationList(undefined)).toBeUndefined()
  expect(combinationList("")).toBeUndefined()
  expect(combinationList(" , ")).toBeUndefined()
})

it("names a combination and groups a list by framework", () => {
  expect(combinationName(COMBINATIONS[0]!)).toBe("React · Base UI")
  // One that names no framework or base of its own is its label.
  expect(combinationName(COMBINATIONS[3]!)).toBe("Svelte with Bits UI")
  expect(
    groupCombinations(COMBINATIONS).map((group) => [
      group.id,
      group.label,
      group.combinations.map(({ id }) => id),
    ])
  ).toEqual([
    ["react", "React", ["react/base", "react/aria"]],
    ["vue", "Vue", ["vue/reka"]],
    // Its framework is read from its id.
    ["svelte", "svelte", ["svelte/bits"]],
  ])
  expect(groupCombinations([])).toEqual([])
})

it("reads code kept once for several combinations", () => {
  expect(
    withShared<string | { lucide: string }>({
      "vue/reka": "<template />",
      "vue/ark": { same: "vue/reka" },
      "react/base": { lucide: "<Icon />" },
      "react/aria": { same: "react/base" },
    })
  ).toEqual({
    "vue/reka": "<template />",
    "vue/ark": "<template />",
    "react/base": { lucide: "<Icon />" },
    "react/aria": { lucide: "<Icon />" },
  })
  // An entry that is nothing, or names another with no word, is given as it is.
  expect(
    withShared<unknown>({ a: null, b: { same: 1 }, c: { same: "missing" } })
  ).toEqual({ a: null, b: { same: 1 }, c: undefined })
})

/** A preview as a frame's item draws it. */
function Framed({
  item,
  combinations,
}: {
  item?: string
  combinations?: string
}) {
  const preview = usePreview(item, combinations)
  return (
    <figure
      data-served={preview.served}
      data-loading={preview.loading}
      data-src={preview.src ?? "none"}
      data-offered={preview.available.map(({ id }) => id).join(" ")}
      data-current={preview.current?.id ?? "none"}
    >
      <button type="button" onClick={preview.loaded}>
        loaded
      </button>
      <button type="button" onClick={() => preview.choose("vue/reka")}>
        vue
      </button>
    </figure>
  )
}
const framed = () =>
  Object.fromEntries(Object.entries(document.querySelector("figure")!.dataset))

it("gives a preview its frame's address once the page has hydrated", async () => {
  const previewSrc = (item: string, combination?: string) =>
    `/preview/${combination ?? "any"}/${item}`
  mount(within(<Framed item="button-demo" />, { previewSrc }))
  await expect.poll(framed).toEqual({
    served: "true",
    loading: "true",
    src: "/preview/any/button-demo",
    // An embed that names no combination offers none.
    offered: "",
    current: "none",
  })
  await userEvent.click(page.getByRole("button", { name: "loaded" }))
  await expect.poll(() => framed().loading).toBe("false")
})

it("frames an item in the reader's combination, and loads again when it changes", async () => {
  const previewSrc = (item: string, combination?: string) =>
    `/preview/${combination ?? "any"}/${item}?frame=1`
  mount(
    within(<Framed item="button-demo" combinations="react/aria,vue/reka" />, {
      previewSrc,
      frameQuery: () => "preset=warm",
    })
  )
  await expect.poll(framed).toEqual({
    served: "true",
    loading: "true",
    // What the browser alone knows is added to an address that has a query already.
    src: "/preview/react/aria/button-demo?frame=1&preset=warm",
    offered: "react/aria vue/reka",
    current: "react/aria",
  })
  await userEvent.click(page.getByRole("button", { name: "loaded" }))
  await expect.poll(() => framed().loading).toBe("false")

  await userEvent.click(page.getByRole("button", { name: "vue" }))
  await expect
    .poll(() => framed().src)
    .toBe("/preview/vue/reka/button-demo?frame=1&preset=warm")
  expect(framed().loading).toBe("true")
  expect(framed().current).toBe("vue/reka")
})

it("adds what the browser knows to an address with no query, and nothing when there is none", async () => {
  const previewSrc = (item: string) => `/preview/${item}`
  mount(
    within(<Framed item="card" />, {
      previewSrc,
      frameQuery: () => "preset=warm",
    })
  )
  await expect.poll(() => framed().src).toBe("/preview/card?preset=warm")
  mount(within(<Framed item="card" />, { previewSrc, frameQuery: () => "" }))
  await expect
    .poll(() => [...document.querySelectorAll("figure")].at(-1)!.dataset.src)
    .toBe("/preview/card")
})

it("says a preview is not served where the site serves none or the embed names none", async () => {
  mount(within(<Framed item="button-demo" />))
  await expect.poll(framed).toMatchObject({
    served: "false",
    loading: "false",
    src: "none",
  })
  mount(within(<Framed />, { previewSrc: (item) => `/preview/${item}` }))
  await expect
    .poll(() => [...document.querySelectorAll("figure")].at(-1)!.dataset.served)
    .toBe("false")
})

it("gives a part that stands in any docs the site's configuration, or nothing", async () => {
  function Read({ name }: { name: string }) {
    const config = useOptionalComponentDocs()
    return (
      <output aria-label={name}>
        {config ? config.combinations.length : "none"}
      </output>
    )
  }
  mount(
    <>
      <Read name="Outside" />
      {within(<Read name="Inside" />)}
    </>
  )
  await expect
    .poll(() => document.querySelector('[aria-label="Outside"]')?.textContent)
    .toBe("none")
  expect(document.querySelector('[aria-label="Inside"]')!.textContent).toBe("4")
})

it("reads which combinations a group of tabs names", () => {
  const named = (...names: string[]) =>
    tabCombinations(
      names.map((name) => ({ name })),
      COMBINATIONS
    )
  expect(named("React · Base UI", "Vue · Reka UI")).toEqual([
    ["react/base"],
    ["vue/reka"],
  ])
  // A heading may name several, for what they share.
  expect(
    named("React · Base UI, React · React Aria", " Svelte with Bits UI ")
  ).toEqual([["react/base", "react/aria"], ["svelte/bits"]])
  // One heading that is no combination, and the group is a group of its own.
  expect(named("React · Base UI", "npm")).toBeUndefined()
  expect(named("React · Base UI, Solid")).toBeUndefined()
  expect(named()).toBeUndefined()
})

const FRAMEWORK_TABS = [
  { slug: "react", name: "React · Base UI, React · React Aria" },
  { slug: "vue", name: "Vue · Reka UI" },
]

/** A group of tabs as a frame draws one: the open tab, and a button for each. */
function Group({
  name = "Group",
  tabs = FRAMEWORK_TABS,
}: {
  name?: string
  tabs?: readonly { slug: string; name: string }[]
}) {
  const following = useFollowingTabs(tabs)
  return (
    <section aria-label={name}>
      <output>{following ? following.value : "its own"}</output>
      {[...tabs, { slug: "gone", name: "Gone" }].map((tab) => (
        <button
          key={tab.slug}
          type="button"
          onClick={() => following?.choose(tab.slug)}
        >
          {`open ${tab.slug}`}
        </button>
      ))}
    </section>
  )
}

it("opens the tab that names the reader's combination, and chooses by tab", async () => {
  mount(
    within(
      <>
        <Group />
        <Shown />
      </>
    )
  )
  await expect.poll(() => shown("Group")).toBe("react")

  await userEvent.click(page.getByRole("button", { name: "open vue" }))
  await expect.poll(() => shown("Group")).toBe("vue")
  // The choice is the site's: what else follows it has it too, and it is kept.
  expect(shown()).toBe("vue/reka")
  expect(localStorage.getItem(COMBINATION_STORAGE)).toBe("vue/reka")

  // A tab that names several takes its first.
  await userEvent.click(page.getByRole("button", { name: "open react" }))
  await expect.poll(() => shown("Group")).toBe("react")
  expect(shown()).toBe("react/base")

  // One of them chosen elsewhere: the tab stays open, and opening it again changes nothing.
  await userEvent.click(page.getByRole("button", { name: "react/aria" }))
  await expect.poll(() => shown()).toBe("react/aria")
  expect(shown("Group")).toBe("react")
  await userEvent.click(page.getByRole("button", { name: "open react" }))
  await userEvent.click(page.getByRole("button", { name: "open gone" }))
  expect(localStorage.getItem(COMBINATION_STORAGE)).toBe("react/aria")

  // A combination the group does not name leaves it on its first.
  await userEvent.click(page.getByRole("button", { name: "svelte/bits" }))
  await expect.poll(() => shown()).toBe("svelte/bits")
  expect(shown("Group")).toBe("react")
})

it("leaves any other group, and docs with no components, their own tab", async () => {
  mount(
    <>
      <Group name="Outside" />
      {within(
        <Group
          name="Managers"
          tabs={[
            { slug: "npm", name: "npm" },
            { slug: "pnpm", name: "pnpm" },
          ]}
        />
      )}
    </>
  )
  await expect.poll(() => shown("Outside")).toBe("its own")
  expect(shown("Managers")).toBe("its own")
  // Nothing is chosen where nothing follows.
  await userEvent.click(
    document.querySelector<HTMLElement>('[aria-label="Outside"] button')!
  )
  expect(localStorage.getItem(COMBINATION_STORAGE)).toBeNull()
})

it("opens the page's own tab on a page published for one variant", async () => {
  localStorage.setItem(COMBINATION_STORAGE, "vue/reka")
  mount(
    within(
      <DocsDocument
        document={parseMarkdown("<!-- ::group -->", { extensions })}
        directives={{ group: Group }}
        page={BUTTON}
      />
    )
  )
  await expect.poll(() => shown("Group")).toBe("react")
})

const BUTTON: PageMeta = {
  href: "/docs/components/react/aria/button",
  title: "Button",
  description: "A button.",
  section: "components",
  order: 1,
  variant: {
    id: "react/aria",
    label: "React Aria",
    name: "button",
    of: "/docs/components/button",
    default: false,
    siblings: [
      {
        id: "react/base",
        label: "Base",
        href: "/docs/components/react/base/button",
      },
      {
        id: "react/aria",
        label: "Aria",
        href: "/docs/components/react/aria/button",
      },
      {
        id: "react/own",
        label: "Our own",
        href: "/docs/components/react/own/button",
      },
      {
        id: "vue/reka",
        label: "Reka",
        href: "/docs/components/vue/reka/button",
      },
    ],
  },
}

/** A page's variants as a frame draws them: a link each, and the framework they are of. */
function Variants() {
  const { framework, variants, choose } = useVariants()
  return (
    <nav aria-label={framework ?? "no framework"}>
      {variants.map((variant) => (
        <a
          key={variant.id}
          href={variant.href}
          aria-current={variant.current ? "page" : undefined}
          onClick={(event) => {
            event.preventDefault()
            choose(variant.id)
          }}
        >
          {variant.label}
        </a>
      ))}
    </nav>
  )
}

const variantsOn = (meta: PageMeta | undefined, provided = true) => {
  const document = (
    <DocsDocument
      document={parseMarkdown("<!-- ::variants -->", { extensions })}
      directives={{ variants: Variants }}
      {...(meta ? { page: meta } : {})}
    />
  )
  return mount(provided ? within(document) : document)
}
const links = () =>
  [...document.querySelectorAll<HTMLAnchorElement>("nav a")].map((link) => [
    link.textContent,
    link.getAttribute("href"),
    link.getAttribute("aria-current"),
  ])

it("lists a page's variants in its own framework, each a link, the page's own marked", async () => {
  variantsOn(BUTTON)
  await expect.poll(links).toEqual([
    // The site's name for a base, and the page's own label where the site has none.
    ["Base UI", "/docs/components/react/base/button", null],
    ["React Aria", "/docs/components/react/aria/button", "page"],
    ["Our own", "/docs/components/react/own/button", null],
  ])
  expect(document.querySelector("nav")!.getAttribute("aria-label")).toBe(
    "React"
  )

  // Following a link also saves it as the reader's choice.
  await userEvent.click(page.getByRole("link", { name: "Base UI" }))
  expect(localStorage.getItem(COMBINATION_STORAGE)).toBe("react/base")
  expect(readCombinationCookie(document.cookie)).toBe("react/base")
})

it("lists variants with the page's labels in docs that name no combinations", async () => {
  variantsOn(BUTTON, false)
  await expect.poll(links).toEqual([
    ["Base", "/docs/components/react/base/button", null],
    ["Aria", "/docs/components/react/aria/button", "page"],
    ["Our own", "/docs/components/react/own/button", null],
  ])
  // The framework is named as the id has it.
  expect(document.querySelector("nav")!.getAttribute("aria-label")).toBe(
    "react"
  )
  await userEvent.click(page.getByRole("link", { name: "Our own" }))
  expect(localStorage.getItem(COMBINATION_STORAGE)).toBe("react/own")
})

it("lists every variant where their ids name no framework, and none on a page with none", async () => {
  const first = variantsOn({
    ...BUTTON,
    variant: {
      ...BUTTON.variant!,
      id: "v2",
      siblings: [
        { id: "v1", label: "Version 1", href: "/docs/v1/button" },
        { id: "v2", label: "Version 2", href: "/docs/v2/button" },
      ],
    },
  })
  await expect.poll(links).toEqual([
    ["Version 1", "/docs/v1/button", null],
    ["Version 2", "/docs/v2/button", "page"],
  ])
  expect(document.querySelector("nav")!.getAttribute("aria-label")).toBe(
    "no framework"
  )
  first.unmount()

  const { variant: _, ...plain } = BUTTON
  variantsOn(plain)
  await expect.poll(() => document.querySelector("nav")).not.toBeNull()
  expect(links()).toEqual([])
  expect(document.querySelector("nav")!.getAttribute("aria-label")).toBe(
    "no framework"
  )
})

import type { ComponentProps } from "react"
import { css } from "@kirana-style/core"
import { afterEach, beforeAll, expect, it, vi } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import {
  Installation,
  installationDirectives,
} from "@/components/docs/installation"
import { contrast, mount } from "./page.tsx"
import {
  Site,
  Written,
  all,
  box,
  coloured,
  registry,
  style,
} from "./registry-items.tsx"

beforeAll(coloured)
afterEach(() => localStorage.clear())

const looks = {
  list: css({ backgroundColor: "rgb(240, 240, 255)" }),
  tab: css({ letterSpacing: "1px" }),
}

type Props = ComponentProps<typeof Installation>

/** What one site gives the section: its command, its setup, and where its pages are. */
const ACME: Props = {
  command: (names) => ({ exec: `acme add ${names.join(" ")}` }),
  more: ({ names, combination }) =>
    combination?.id.startsWith("react/") ? (
      <p data-more="">Or with another tool: {names.join(" and ")}</p>
    ) : null,
  setup: {
    title: "Set the project up, if it is not:",
    request: { dev: "@acme/cli", exec: "acme init" },
  },
  provided: ["@other/reset"],
  skipPackage: (name) => name.startsWith("@acme/"),
  pageOf: (name) =>
    name === "spinner" ? "/docs/components/spinner" : undefined,
}

/** A site's own directive: the frame's section, with what the site names. */
const acme = {
  installation: (props: Props) => <Installation {...props} {...ACME} />,
}

const plain = (...lines: string[]) => (
  <Written lines={lines} directives={installationDirectives} />
)
const ways = () =>
  all('[role="tablist"][aria-label="How to install"] [role="tab"]')
const steps = () => all("ol > li")
const titles = () => steps().map((step) => step.querySelector("p")!.textContent)
const terminals = () =>
  all('figure[data-variant="terminal"] pre').map((pre) => pre.textContent)
const files = () =>
  all("ol figure:not([data-variant]) figcaption").map(
    (caption) => caption.querySelector("svg + span")!.textContent
  )
const status = () => document.querySelector('[role="status"]')
const picker = () =>
  document.querySelector<HTMLElement>('[data-slot="select-trigger"]')
const choose = async (base: string) => {
  await userEvent.click(picker()!)
  await userEvent.click(
    all('[role="option"]').find((option) => option.textContent === base)!
  )
}

it("draws the steps to add an item by hand, read from the registry", async () => {
  await browser.viewport(1280, 800)
  const { asked, release } = registry({ held: true })
  await mount(
    plain(
      "## Installation",
      "",
      '<!-- ::installation name="button" combinations="react/base,react/aria" -->'
    )
  )
  // With no command given there is one way, so no tabs: the steps, said while they are read.
  await expect
    .poll(() => status()?.textContent)
    .toBe("Loading the steps for button")
  expect(ways()).toHaveLength(0)
  expect(steps()).toHaveLength(0)

  release()
  await expect
    .poll(titles)
    .toEqual([
      "Add the components it uses: @other/reset, spinner",
      "Install the following dependencies:",
      "Copy and paste the following code into your project.",
      "Update the import paths to match your project setup.",
    ])
  expect(status()).toBeNull()
  // The item, the module it reads, and the component it uses, which is not copied.
  expect(asked).toEqual(["button", "tokens", "spinner"])
  // No page is known for what it uses: names, not links.
  expect(steps()[0]!.querySelector("a")).toBeNull()
  // The packages for the reader's package manager, the first until they choose.
  expect(terminals()).toEqual([
    "$ npm install @acme/styles clsx @base-ui/react",
  ])
  // Every file to copy, the item's then the module's, as the project has them.
  expect(files()).toEqual([
    "components/ui/button.tsx",
    "components/ui/button.styles.ts",
    "lib/tokens.ts",
  ])
  const code = steps()[2]!.querySelector("pre")!
  await expect
    .poll(() => code.querySelector(".th-keyword")?.textContent)
    .toBe("import")
  // A long file is folded until a reader opens it; a short one has nothing to open.
  const blocks = all("ol figure:not([data-variant])")
  expect(blocks[2]!.querySelector("figcaption button")!.textContent).toBe(
    "Expand"
  )
  expect(blocks[0]!.querySelectorAll("figcaption button")).toHaveLength(1)
  // The last step is words alone, and ends the list.
  expect(steps()[3]!.children).toHaveLength(1)
  expect(box(steps()[3]!).bottom).toBe(
    box(steps()[3]!.querySelector("p")!).bottom
  )

  // A list a screen reader counts, each number drawn by the browser on the line at the side.
  const list = document.querySelector("ol")!
  expect(style(list).listStyleType).toBe("none")
  expect(style(list).borderInlineStartWidth).toBe("1px")
  for (const step of steps()) {
    const disc = step.querySelector("p > span")!
    expect(disc.getAttribute("aria-hidden")).toBe("true")
    expect(getComputedStyle(disc, "::before").content).toBe("counter(step)")
    expect(style(step).counterIncrement).toBe("step 1")
    // Its middle on the middle of the line, its words clear of it.
    expect(box(disc).left + box(disc).width / 2).toBe(box(list).left + 0.5)
    expect(box(step.querySelector("p > span + span")!).left).toBeGreaterThan(
      box(disc).right
    )
  }
})

it("follows the reader's framework and base", async () => {
  await browser.viewport(1280, 800)
  const { asked } = registry()
  await mount(
    plain(
      '<!-- ::installation name="button" combinations="react/base,react/aria,vue/reka" -->'
    )
  )
  await expect.poll(() => steps()).toHaveLength(4)
  expect(picker()!.getAttribute("aria-label")).toBe("Framework and base")
  expect(picker()!.textContent).toBe("React · Base UI")

  // Another base needs other packages and uses other components: its steps are read again.
  asked.length = 0
  await choose("React Aria")
  await expect
    .poll(terminals)
    .toEqual(["$ npm install @acme/styles clsx react-aria-components"])
  expect(titles()[0]).toBe("Add the components it uses: @other/reset")
  expect(steps()[2]!.querySelector("pre")!.textContent).toContain(
    'from "react-aria-components"'
  )
  expect(asked).toEqual(["button", "tokens"])

  // A base the item has only its styles for.
  await choose("Reka UI")
  await expect.poll(terminals).toEqual(["$ npm install @acme/styles clsx"])
  expect(files()).toEqual(["components/ui/button.styles.ts", "lib/tokens.ts"])
})

it("leaves out the steps an item does not need", async () => {
  registry()
  await mount(plain('<!-- ::installation name="tokens" -->'))
  // Nothing it uses, no package: copy the file, mind the paths.
  await expect
    .poll(titles)
    .toEqual([
      "Copy and paste the following code into your project.",
      "Update the import paths to match your project setup.",
    ])
  expect(files()).toEqual(["lib/tokens.ts"])
  expect(terminals()).toEqual([])
})

it("puts a site's command first, and reads the steps only when a reader opens them", async () => {
  await browser.viewport(1280, 800)
  const { asked } = registry()
  await mount(
    <Written
      lines={[
        '<!-- ::installation name="button spinner" combinations="react/base,vue/reka" -->',
      ]}
      directives={acme}
    />
  )
  expect(ways().map((way) => way.textContent)).toEqual(["Command", "Manual"])
  expect(ways()[0]!.getAttribute("aria-selected")).toBe("true")
  // The command adds every item named, for the reader's package manager.
  expect(terminals()).toEqual(["$ npx acme add button spinner"])
  // What else the site offers, under it.
  const more = document.querySelector("[data-more]")!
  expect(more.textContent).toBe("Or with another tool: button and spinner")
  expect(box(more).top).toBeGreaterThan(
    box(document.querySelector('figure[data-variant="terminal"]')!).bottom
  )
  // Nothing was asked of the registry for a reader who takes the command.
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(asked).toEqual([])

  // The steps, from the keyboard.
  ways()[0]!.focus()
  await userEvent.keyboard("{ArrowRight}")
  await expect.poll(() => document.activeElement).toBe(ways()[1])
  await userEvent.keyboard("{Enter}")
  await expect
    .poll(titles)
    .toEqual([
      "Set the project up, if it is not:",
      "Add the components it uses: spinner",
      "Install the following dependencies:",
      "Copy and paste the following code into your project.",
      "Update the import paths to match your project setup.",
    ])
  expect(document.querySelector("[data-more]")).toBeNull()
  // The site's setup, then the packages without what the setup installed.
  expect(terminals()).toEqual([
    "$ npm install -D @acme/cli\n$ npx acme init",
    "$ npm install clsx @base-ui/react",
  ])
  // The pattern's other item is used, said once, and links to its page; what the setup provides
  // is no step.
  const link = steps()[1]!.querySelector("a")!
  expect(link.textContent).toBe("spinner")
  expect(link.getAttribute("href")).toBe("/docs/components/spinner")
  expect(style(link).textDecorationLine).toBe("underline")
  expect(asked).toEqual(["button", "tokens", "spinner"])

  // Back to the command, which a base outside the site's other tool has alone.
  await choose("Reka UI")
  await expect.poll(() => picker()!.textContent).toBe("Vue · Reka UI")
  await userEvent.click(ways()[0]!)
  await expect.poll(terminals).toEqual(["$ npx acme add button spinner"])
  expect(document.querySelector("[data-more]")).toBeNull()
})

it("says what it cannot show", async () => {
  registry()
  const { render } = await mount(
    plain(
      '<!-- ::installation name="nothing" -->',
      "",
      "<!-- ::installation -->"
    )
  )
  await expect
    .poll(() => all("article p").map((line) => line.textContent))
    .toEqual([
      "The steps for nothing could not be loaded.",
      "No installation: the embed names no item.",
    ])

  // A site that serves no registry documents still has its command.
  vi.restoreAllMocks()
  const { asked } = registry()
  render(
    <Site value={{ registryItem: undefined as never }}>
      <Installation name="button" {...ACME} />
    </Site>
  )
  await expect.poll(terminals).toEqual(["$ npx acme add button"])
  await userEvent.click(ways()[1]!)
  await expect
    .poll(() => all('[role="tabpanel"] p').map((line) => line.textContent))
    .toEqual(["No steps for button: the site serves no registry items."])
  expect(asked).toEqual([])
})

it("says its words in a site's own language", async () => {
  const { release } = registry({ held: true })
  await mount(
    <Site>
      <Installation
        name="button"
        combinations="react/base,react/aria"
        command={(names) => ({ exec: `acme add ${names.join(" ")}` })}
        folders={{ ui: "komponen" }}
        words={{
          ways: "Cara memasang",
          command: "Perintah",
          manual: "Manual sendiri",
          picker: "Kerangka dan dasar",
          uses: "Tambahkan komponen:",
          packages: "Pasang dependensi:",
          copy: "Salin kode ini.",
          paths: "Sesuaikan jalur impor.",
          loading: (name) => `Memuat langkah ${name}`,
        }}
      />
      <Installation words={{ missing: () => "Tidak ada." }} />
    </Site>
  )
  const list = document.querySelector('[role="tablist"]')!
  expect(list.getAttribute("aria-label")).toBe("Cara memasang")
  const own = [...list.querySelectorAll('[role="tab"]')]
  expect(own.map((way) => way.textContent)).toEqual([
    "Perintah",
    "Manual sendiri",
  ])
  expect(all("article > p").at(-1)!.textContent).toBe("Tidak ada.")

  await userEvent.click(own[1]!)
  await expect.poll(() => status()?.textContent).toBe("Memuat langkah button")
  release()
  await expect
    .poll(titles)
    .toEqual([
      "Tambahkan komponen: @other/reset, spinner",
      "Pasang dependensi:",
      "Salin kode ini.",
      "Sesuaikan jalur impor.",
    ])
  expect(picker()!.getAttribute("aria-label")).toBe("Kerangka dan dasar")
  expect(files()[0]).toBe("komponen/button.tsx")
})

it("takes a site's own look for its two ways, and the site's own install block", async () => {
  registry()
  await mount(
    <Site>
      <Installation
        name="button"
        {...ACME}
        listSx={looks.list}
        tabSx={looks.tab}
        Install={({ packages, dev, exec }) => (
          <p data-install="">
            {[packages, dev, exec].filter(Boolean).join(" then ")}
          </p>
        )}
      />
    </Site>
  )
  const blocks = () => all("[data-install]").map((each) => each.textContent)
  expect(
    style(document.querySelector('[role="tablist"]')!).backgroundColor
  ).toBe("rgb(240, 240, 255)")
  for (const way of ways()) expect(style(way).letterSpacing).toBe("1px")
  expect(blocks()).toEqual(["acme add button"])

  // Every command of the steps is drawn with it too.
  await userEvent.click(ways()[1]!)
  await expect
    .poll(blocks)
    .toEqual(["@acme/cli then acme init", "clsx @base-ui/react"])
  expect(terminals()).toEqual([])
})

it("keeps a phone's page from scrolling sideways, each number before its step", async () => {
  await browser.viewport(390, 800)
  registry()
  await mount(
    <Written
      lines={['<!-- ::installation name="wide button" -->']}
      directives={acme}
    />
  )
  await userEvent.click(ways()[1]!)
  await expect.poll(() => steps()).toHaveLength(4)
  expect(document.documentElement.scrollWidth).toBe(390)
  // No line at the side: the steps have the page's edge, and each number leads its words.
  const list = document.querySelector("ol")!
  expect(style(list).borderInlineStartWidth).toBe("0px")
  for (const step of steps()) {
    const [disc, words] = [...step.querySelector("p")!.children]
    expect(box(step).left).toBe(20)
    expect(box(disc!).left).toBe(20)
    expect(box(disc!).width).toBe(24)
    expect(box(words!).left).toBeGreaterThan(box(disc!).right)
    expect(box(words!).right).toBeLessThanOrEqual(370)
  }
  // The long lines scroll in each block's own box.
  for (const block of all("ol figure:not([data-variant])")) {
    const scroller = block.querySelector("figcaption + div")!
    expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth)
    expect(box(block).right).toBeLessThanOrEqual(370)
  }
})

it("is readable by day and by night", async () => {
  const { release } = registry({ held: true })
  await mount(
    <Written
      lines={[
        '<!-- ::installation name="button spinner" combinations="react/base,react/aria" -->',
      ]}
      directives={acme}
    />
  )
  await userEvent.click(ways()[1]!)
  await expect.poll(() => status()).not.toBeNull()
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [...ways(), status()!])
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
  release()
  await expect.poll(() => steps()).toHaveLength(5)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const step of steps()) {
      const [disc, words] = [...step.querySelector("p")!.children]
      await expect
        .poll(() => contrast(words!), {
          message: `${scheme}: ${words!.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
      // The number, on its disc.
      await expect
        .poll(() => contrast(disc!, disc!), { message: `${scheme}: a number` })
        .toBeGreaterThanOrEqual(4.5)
    }
    await expect
      .poll(() => contrast(steps()[1]!.querySelector("a")!), {
        message: scheme,
      })
      .toBeGreaterThanOrEqual(4.5)
  }
})

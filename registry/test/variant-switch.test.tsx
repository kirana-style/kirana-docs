import type { PageMeta } from "@kirana-docs/core/types"
import { extensions } from "@kirana-docs/core/markdown"
import {
  COMBINATION_COOKIE,
  COMBINATION_STORAGE,
  ComponentDocsProvider,
  readCombinationCookie,
} from "@kirana-docs/react/components"
import type { Combination } from "@kirana-docs/react/components"
import { DocsDocument } from "@kirana-docs/react/document"
import { css } from "@kirana-style/core"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { afterEach, expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { proseComponents, proseDirectives } from "@/components/docs/prose"
import {
  VariantSwitch,
  variantSwitchDirectives,
} from "@/components/docs/variant-switch"
import { Docs, contrast, mount, touchSize } from "./page.tsx"

const COMBINATIONS: readonly Combination[] = [
  ["react/kirana", "React", "Kirana Primitives"],
  ["react/base", "React", "Base UI"],
  ["react/aria", "React", "React Aria"],
  ["react/uisdk", "React", "ui-sdk"],
  ["vue/reka", "Vue", "Reka UI"],
].map(([id, framework, base]) => ({
  id: id!,
  label: `${framework} · ${base}`,
  framework: { id: id!.split("/")[0]!, label: framework! },
  base,
}))

/** A component's page as the engine publishes it for one variant, with its siblings. */
const button = (
  id: string,
  ids = COMBINATIONS.map((each) => each.id)
): PageMeta => ({
  href: `/docs/components/${id}/button`,
  title: "Button",
  description: "A button, drawn by the library itself.",
  section: "components",
  order: 1,
  variant: {
    id,
    label: id,
    name: "button",
    of: "/docs/components/button",
    default: id === ids[0],
    siblings: ids.map((each) => ({
      id: each,
      label: each.split("/")[1]!,
      href: `/docs/components/${each}/button`,
    })),
  },
})

/** A page as the engine narrows it: the switch's directive under the title. */
const LINES = ["# Button", "", "<!-- ::frameworks -->", "", "A button's text."]

function Written({
  page,
  provided = true,
}: {
  page: PageMeta
  provided?: boolean
}) {
  const written = (
    <article style={{ maxWidth: 736, padding: 20 }}>
      <DocsDocument
        document={parseMarkdown(LINES.join("\n"), { extensions })}
        components={proseComponents}
        directives={{ ...proseDirectives, ...variantSwitchDirectives }}
        page={page}
      />
    </article>
  )
  return (
    <Docs>
      {provided ? (
        <ComponentDocsProvider value={{ combinations: COMBINATIONS }}>
          {written}
        </ComponentDocsProvider>
      ) : (
        written
      )}
    </Docs>
  )
}

const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()
const switches = () => [
  ...document.querySelectorAll<HTMLElement>("article nav"),
]
const links = () => [
  ...document.querySelectorAll<HTMLAnchorElement>("article nav a"),
]

afterEach(() => {
  document.cookie = `${COMBINATION_COOKIE}=; path=/; max-age=0`
})

it("draws the page's variants in its framework as links, the page's own marked", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written page={button("react/base")} />)
  const [nav] = switches()
  // Under the title and its description, before the page's text.
  expect(nav!.previousElementSibling!.textContent).toBe(
    "A button, drawn by the library itself."
  )
  expect(nav!.getAttribute("aria-label")).toBe("React variants")
  // The other framework's variant is not here: the framework is chosen elsewhere.
  expect(
    links().map((link) => [link.textContent, link.getAttribute("href")])
  ).toEqual([
    ["Kirana Primitives", "/docs/components/react/kirana/button"],
    ["Base UI", "/docs/components/react/base/button"],
    ["React Aria", "/docs/components/react/aria/button"],
    ["ui-sdk", "/docs/components/react/uisdk/button"],
  ])
  expect(links().map((link) => link.getAttribute("aria-current"))).toEqual([
    null,
    "page",
    null,
    null,
  ])
  // Links in a list, which says how many there are; nothing claims to be a tab.
  expect(nav!.querySelectorAll("ul > li > a")).toHaveLength(4)
  expect(document.querySelector('[role="tab"], [role="tablist"]')).toBeNull()

  // The page's own stands on a ground of its own, in the text's colour; the frame holds them
  // in one row, as wide as they are.
  const [first, current] = links()
  expect(style(current!).backgroundColor).not.toBe(
    style(first!).backgroundColor
  )
  expect(style(current!).color).not.toBe(style(first!).color)
  const list = nav!.querySelector("ul")!
  expect(style(list).borderTopWidth).toBe("1px")
  expect(box(list).width).toBeLessThan(500)
  expect(new Set(links().map((link) => box(link).top)).size).toBe(1)
  // The frame's corners and the links' turn about one centre: its radius is theirs and the gap.
  expect(parseFloat(style(list).borderTopLeftRadius)).toBe(
    parseFloat(style(first!).borderTopLeftRadius) + 3
  )
})

it("saves the variant a reader follows as their choice for the site", async () => {
  await mount(<Written page={button("react/base")} />)
  expect(localStorage.getItem(COMBINATION_STORAGE)).toBeNull()
  await userEvent.click(links()[2]!)
  expect(localStorage.getItem(COMBINATION_STORAGE)).toBe("react/aria")
  expect(readCombinationCookie(document.cookie)).toBe("react/aria")
})

it("is worked from the keyboard, each link a stop with its focus seen", async () => {
  await mount(<Written page={button("react/base")} />)
  for (const link of links()) {
    await userEvent.tab()
    expect(document.activeElement).toBe(link)
    expect(style(link).outlineStyle).not.toBe("none")
  }
  await userEvent.keyboard("{Enter}")
  expect(localStorage.getItem(COMBINATION_STORAGE)).toBe("react/uisdk")
})

it("draws nothing on a page with one variant in its framework, or with none", async () => {
  const { render } = await mount(<Written page={button("vue/reka")} />)
  expect(document.querySelector("h1")!.textContent).toBe("Button")
  expect(switches()).toHaveLength(0)

  const { variant: _, ...plain } = button("react/base")
  render(<Written page={plain} />)
  await expect
    .poll(() => document.querySelector("article p:last-child"))
    .not.toBeNull()
  expect(switches()).toHaveLength(0)
})

it("names the variants as the page does in docs that name no combinations", async () => {
  await mount(<Written page={button("react/base")} provided={false} />)
  expect(switches()[0]!.getAttribute("aria-label")).toBe("react variants")
  expect(links().map((link) => link.textContent)).toEqual([
    "kirana",
    "base",
    "aria",
    "uisdk",
  ])
  await userEvent.click(links()[0]!)
  expect(localStorage.getItem(COMBINATION_STORAGE)).toBe("react/kirana")
})

it("says its name in a site's own language", async () => {
  const page = button("v2", ["v1", "v2"])
  page.variant!.siblings.forEach((sibling, index) =>
    Object.assign(sibling, { label: `Versi ${index + 1}` })
  )
  await mount(
    <Docs>
      <article>
        <DocsDocument
          document={parseMarkdown("<!-- ::frameworks -->", { extensions })}
          directives={{
            frameworks: () => (
              <>
                <VariantSwitch />
                <VariantSwitch
                  label={(framework) => `Varian ${framework ?? "halaman"}`}
                />
              </>
            ),
          }}
          page={page}
        />
      </article>
    </Docs>
  )
  // Variants whose ids name no framework are all listed, and the switch is named without one.
  expect(switches().map((nav) => nav.getAttribute("aria-label"))).toEqual([
    "Variants",
    "Varian halaman",
  ])
  expect(
    links()
      .slice(0, 2)
      .map((link) => link.textContent)
  ).toEqual(["Versi 1", "Versi 2"])
})

const looks = {
  list: css({ backgroundColor: "rgb(240, 240, 255)" }),
  link: css({
    backgroundColor: { "[aria-current]": "rgb(255, 255, 0)" },
    letterSpacing: "1px",
  }),
}

it("takes a site's own look for the switch and the link the reader is on", async () => {
  await mount(
    <Docs>
      <ComponentDocsProvider value={{ combinations: COMBINATIONS }}>
        <article>
          <DocsDocument
            document={parseMarkdown("<!-- ::frameworks -->", { extensions })}
            components={proseComponents}
            directives={{
              frameworks: () => (
                <VariantSwitch listSx={looks.list} linkSx={looks.link} />
              ),
            }}
            page={button("react/base")}
          />
        </article>
      </ComponentDocsProvider>
    </Docs>
  )
  expect(style(document.querySelector("article nav ul")!).backgroundColor).toBe(
    "rgb(240, 240, 255)"
  )
  expect(links().map((link) => style(link).letterSpacing)).toEqual([
    "1px",
    "1px",
    "1px",
    "1px",
  ])
  expect(style(links()[1]!).backgroundColor).toBe("rgb(255, 255, 0)")
  expect(style(links()[0]!).backgroundColor).not.toBe("rgb(255, 255, 0)")
})

it("lets more variants than a phone is wide be swiped, and never the page", async () => {
  await browser.viewport(390, 800)
  const many = [
    ...COMBINATIONS,
    ...["ark", "radix", "headless", "ariakit"].map((base) => ({
      id: `react/${base}`,
      label: `React · ${base}`,
      framework: { id: "react", label: "React" },
      base: `${base} with a longer name`,
    })),
  ]
  await mount(
    <Docs>
      <ComponentDocsProvider value={{ combinations: many }}>
        <article style={{ maxWidth: 736, padding: 20 }}>
          <DocsDocument
            document={parseMarkdown(LINES.join("\n"), { extensions })}
            components={proseComponents}
            directives={variantSwitchDirectives}
            page={button(
              "react/base",
              many.map((each) => each.id)
            )}
          />
        </article>
      </ComponentDocsProvider>
    </Docs>
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  const list = document.querySelector<HTMLElement>("article nav ul")!
  expect(box(list).width).toBe(350)
  expect(list.scrollWidth).toBeGreaterThan(list.clientWidth)
  // No name is squeezed onto two lines to fit.
  for (const link of links())
    expect(box(link).height).toBe(box(links()[0]!).height)
  // The last is reached by the keyboard, and scrolled into view.
  links().at(-1)!.focus({ preventScroll: true })
  await expect
    .poll(() => box(links().at(-1)!).right)
    .toBeLessThanOrEqual(box(list).right)
  // A finger's size where the pointer is one.
  expect(touchSize(links()[0]!).height).toEqual(["2.75rem"])
})

it("is readable by day and by night", async () => {
  await mount(<Written page={button("react/base")} />)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const link of links())
      await expect
        .poll(
          () =>
            // The page's own link is read on its own ground, the others on the page's.
            link.hasAttribute("aria-current")
              ? contrast(link, link)
              : contrast(link),
          { message: `${scheme}: ${link.textContent}` }
        )
        .toBeGreaterThanOrEqual(4.5)
  }
  // Under the pointer a link takes the text's colour, far from the quiet one it rests in.
  const resting = contrast(links()[0]!)
  await userEvent.hover(links()[0]!)
  await expect.poll(() => contrast(links()[0]!)).toBeGreaterThan(resting + 5)
})

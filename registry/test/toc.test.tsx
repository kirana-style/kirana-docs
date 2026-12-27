import { css } from "@kirana-style/core"
import { expect, it } from "vite-plus/test"

import { TableOfContents } from "@/components/docs/toc"
import { contrast, mount } from "./page.tsx"

const HEADINGS = [
  { id: "install", text: "Install", level: 2 },
  { id: "with-a-template", text: "With a template", level: 3 },
  { id: "configure", text: "Configure", level: 2 },
  { id: "deploy", text: "Deploy", level: 2 },
]

const own = {
  place: css({ marginBlockStart: "40px" }),
  mark: css({ backgroundColor: "rgb(0, 128, 255)" }),
}

/** A docs page: its sections 900 px apart, its table of contents kept beside them. */
function Page(props: Partial<Parameters<typeof TableOfContents>[0]>) {
  return (
    <main style={{ display: "grid", gridTemplateColumns: "1fr 14rem" }}>
      <article>
        <div style={{ height: 300 }} />
        {HEADINGS.map((heading) => (
          <section key={heading.id} style={{ height: 900 }}>
            <h2 id={heading.id}>{heading.text}</h2>
          </section>
        ))}
      </article>
      <aside style={{ position: "sticky", top: 16, alignSelf: "start" }}>
        <TableOfContents headings={HEADINGS} {...props} />
      </aside>
    </main>
  )
}

const contents = () => document.querySelector("nav")
const entries = () => [...document.querySelectorAll<HTMLElement>("nav a")]
const entry = (id: string) =>
  document.querySelector<HTMLElement>(`nav a[href="#${id}"]`)!
const current = () =>
  document.querySelector('nav [aria-current="location"]')?.textContent
const markOf = () =>
  document.querySelector<HTMLElement>("nav span[aria-hidden]")!
const middle = (element: Element) => {
  const box = element.getBoundingClientRect()
  return box.top + box.height / 2
}
const read = (id: string) =>
  window.scrollTo(
    0,
    document.getElementById(id)!.getBoundingClientRect().top +
      window.scrollY -
      60
  )

it("lists a page's headings as links to them, a heading under another one step in", async () => {
  mount(<Page />)
  await expect.poll(contents).not.toBeNull()

  expect(contents()!.getAttribute("aria-label")).toBe("On this page")
  expect(contents()!.querySelector("p")!.textContent).toBe("On this page")
  expect(
    entries().map((link) => [link.getAttribute("href"), link.textContent])
  ).toEqual(HEADINGS.map((heading) => [`#${heading.id}`, heading.text]))

  const inset = (id: string) =>
    Number.parseFloat(getComputedStyle(entry(id)).paddingInlineStart)
  expect(inset("install")).toBe(16)
  expect(inset("with-a-template")).toBe(28)

  // Above the first heading nothing is marked, and the mark is not shown.
  expect(current()).toBeUndefined()
  expect(getComputedStyle(markOf()).opacity).toBe("0")
})

it("marks the heading being read: its entry in the page's ink, the mark at its middle", async () => {
  mount(<Page />)
  await expect.poll(contents).not.toBeNull()
  const quiet = getComputedStyle(entry("configure")).color

  read("configure")
  await expect.poll(current).toBe("Configure")
  await expect
    .poll(() => getComputedStyle(entry("configure")).color)
    .not.toBe(quiet)
  expect(getComputedStyle(entry("install")).color).toBe(quiet)
  expect(getComputedStyle(markOf()).opacity).toBe("1")
  await expect
    .poll(() => Math.abs(middle(markOf()) - middle(entry("configure"))))
    .toBeLessThan(0.75)
  // Before the entries, on the side a line starts from.
  expect(markOf().getBoundingClientRect().left).toBe(
    entry("configure").getBoundingClientRect().left
  )
})

it("slides the mark from one entry to the next, and never into its first place", async () => {
  mount(<Page />)
  await expect.poll(contents).not.toBeNull()
  expect(getComputedStyle(markOf()).transitionProperty).toBe("none")

  // Its first place: there at once, with nothing in motion.
  read("install")
  await expect.poll(current).toBe("Install")
  expect(markOf().getAnimations()).toEqual([])
  expect(Math.abs(middle(markOf()) - middle(entry("install")))).toBeLessThan(
    0.75
  )
  expect(getComputedStyle(markOf()).transitionProperty).toBe("translate")
  expect(getComputedStyle(markOf()).transitionDuration).toBe("0.35s")

  // From there it travels, and is measured once it has arrived.
  read("deploy")
  await expect.poll(current).toBe("Deploy")
  await expect.poll(() => markOf().getAnimations().length).toBe(1)
  await expect.poll(() => markOf().getAnimations().length).toBe(0)
  expect(Math.abs(middle(markOf()) - middle(entry("deploy")))).toBeLessThan(
    0.75
  )
})

it("holds the mark still for a reader who asked for less motion", async () => {
  mount(<Page />)
  await expect.poll(contents).not.toBeNull()

  // The stylesheet's own rule, since a test cannot change what the reader's system says.
  const rules = (list: CSSRuleList): CSSRule[] =>
    [...list].flatMap((rule) => [
      rule,
      ...("cssRules" in rule ? rules(rule.cssRules as CSSRuleList) : []),
    ])
  const still = [...document.styleSheets]
    .flatMap((sheet) => rules(sheet.cssRules))
    .filter(
      (rule): rule is CSSMediaRule =>
        rule instanceof CSSMediaRule &&
        rule.conditionText.includes("prefers-reduced-motion: reduce")
    )
    .flatMap((media) => rules(media.cssRules))
    .filter(
      (rule): rule is CSSStyleRule =>
        rule instanceof CSSStyleRule &&
        markOf().matches(rule.selectorText) &&
        rule.style.transitionDuration !== ""
    )
  expect(still.map((rule) => rule.style.transitionDuration)).toEqual(["0s"])
})

it("is readable on the page by day and by night, marked or not", async () => {
  mount(<Page />)
  await expect.poll(contents).not.toBeNull()
  read("configure")
  await expect.poll(current).toBe("Configure")

  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [
      contents()!.querySelector("p")!,
      entry("install"),
      entry("configure"),
    ])
      // Polled: an entry's colour takes 150 ms to follow the scheme.
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

it("takes a site's own name for the list, its place and its mark", async () => {
  mount(<Page label="Contents" sx={own.place} markSx={own.mark} />)
  await expect.poll(contents).not.toBeNull()

  expect(contents()!.getAttribute("aria-label")).toBe("Contents")
  expect(contents()!.querySelector("p")!.textContent).toBe("Contents")
  expect(getComputedStyle(contents()!).marginBlockStart).toBe("40px")
  expect(getComputedStyle(markOf()).backgroundColor).toBe("rgb(0, 128, 255)")
  // The rest of the mark is still the item's.
  expect(getComputedStyle(markOf()).width).toBe("8px")
})

it("draws nothing for a page with no headings", async () => {
  const { render } = mount(<Page />)
  await expect.poll(contents).not.toBeNull()
  render(<Page headings={[]} />)
  await expect.poll(contents).toBeNull()
})

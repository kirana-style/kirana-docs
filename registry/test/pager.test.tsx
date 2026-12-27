import { css } from "@kirana-style/core"
import { expect, it } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { Pager, PagerArrows } from "@/components/docs/pager"
import { Docs, contrast, mount, reducedDurations } from "./page.tsx"

const PREVIOUS = { href: "/docs/install", title: "Installation" }
const NEXT = { href: "/docs/theming", title: "Theming the frame" }

const own = {
  place: css({ marginBlockStart: "56px" }),
  tile: css({ backgroundColor: "rgb(0, 128, 255)" }),
}

const pagination = () => document.querySelector("nav")
const links = () => [...document.querySelectorAll<HTMLElement>("a")]
const box = (element: Element) => element.getBoundingClientRect()
/** A card's words: its label, then the page's title. */
function words(card: Element) {
  const found = [
    ...card.querySelectorAll(":scope > span:not([aria-hidden]) > span"),
  ]
  expect(found).toHaveLength(2)
  return found as [Element, Element]
}

it("leads to the page before and the page after, side by side on a wide page", async () => {
  await page.viewport(1280, 800)
  await mount(
    <Docs>
      <Pager previous={PREVIOUS} next={NEXT} />
    </Docs>
  )
  await expect.poll(pagination).not.toBeNull()

  expect(pagination()!.getAttribute("aria-label")).toBe("Pagination")
  const [previous, next] = links()
  expect(previous!.getAttribute("href")).toBe("/docs/install")
  expect(previous!.textContent).toBe("PreviousInstallation")
  expect(next!.getAttribute("href")).toBe("/docs/theming")
  expect(next!.textContent).toBe("NextTheming the frame")

  // Two columns of one width, the next page's words and arrow at the line's end.
  expect(box(previous!).top).toBe(box(next!).top)
  expect(box(previous!).right).toBeLessThan(box(next!).left)
  expect(Math.abs(box(previous!).width - box(next!).width)).toBeLessThan(1)
  expect(getComputedStyle(next!).textAlign).toBe("end")
  const [back, forward] = [
    ...document.querySelectorAll("nav span[aria-hidden] > svg"),
  ]
  expect(box(back!).right).toBeLessThan(box(previous!).left + 60)
  expect(box(forward!).left).toBeGreaterThan(box(next!).right - 60)
  // Arrows that are drawn, and said by the words beside them alone.
  for (const arrow of [back!, forward!]) {
    expect(arrow.childElementCount).toBeGreaterThan(0)
    expect(arrow.closest("[aria-hidden]")).not.toBeNull()
    expect(box(arrow).width).toBe(16)
  }
})

it("sets the two side by side on a narrow screen too, as words with a small arrow", async () => {
  await page.viewport(390, 800)
  await mount(
    <Docs>
      <main style={{ padding: 20 }}>
        <Pager
          previous={PREVIOUS}
          next={{
            href: "/docs/theming",
            title: "Theming the frame and its colours",
          }}
        />
      </main>
    </Docs>
  )
  const [previous, next] = links()
  // One line of two cards of one size, not one over the other.
  expect(box(previous!).top).toBe(box(next!).top)
  expect(box(previous!).height).toBe(box(next!).height)
  expect(Math.abs(box(previous!).width - box(next!).width)).toBeLessThan(1)
  expect(box(previous!).right).toBeLessThan(box(next!).left)
  expect(box(next!).right).toBeLessThanOrEqual(370)
  expect(document.documentElement.scrollWidth).toBe(390)
  expect(box(previous!).height).toBeGreaterThanOrEqual(44)

  // No tile where there is no room for one: a small arrow beside the label, on its own side.
  const tiles = [...document.querySelectorAll("nav span[aria-hidden]")]
  expect(tiles.map((tile) => getComputedStyle(tile).display)).toEqual([
    "none",
    "none",
  ])
  const [back, forward] = [
    ...document.querySelectorAll("nav span:not([aria-hidden]) > svg"),
  ]
  for (const arrow of [back!, forward!]) {
    expect(getComputedStyle(arrow).display).toBe("block")
    expect(box(arrow).width).toBe(12)
    expect(arrow.childElementCount).toBeGreaterThan(0)
  }
  expect(box(back!).left).toBeLessThan(box(previous!).left + 20)
  expect(box(forward!).right).toBeGreaterThan(box(next!).right - 20)
  // A long title goes onto a second line inside its card.
  const [, title] = words(next!)
  expect(box(title).height).toBeGreaterThan(30)
  expect(box(title).left).toBeGreaterThanOrEqual(box(next!).left)
  expect(box(title).right).toBeLessThanOrEqual(box(next!).right)

  // With room, the tiles come back and the small arrows go.
  await page.viewport(1280, 800)
  await expect
    .poll(() => tiles.map((tile) => getComputedStyle(tile).display))
    .toEqual(["grid", "grid"])
  expect(getComputedStyle(back!).display).toBe("none")
  expect(getComputedStyle(forward!).display).toBe("none")
})

it("keeps the next page in the second column on a first page, and draws nothing for a lone one", async () => {
  await page.viewport(1280, 800)
  const { render } = await mount(
    <Docs>
      <Pager next={NEXT} />
    </Docs>
  )
  await expect.poll(pagination).not.toBeNull()
  expect(links()).toHaveLength(1)
  const middle = box(pagination()!).left + box(pagination()!).width / 2
  expect(box(links()[0]!).left).toBeGreaterThan(middle)

  render(
    <Docs>
      <Pager previous={PREVIOUS} />
    </Docs>
  )
  await expect
    .poll(() => links()[0]?.getAttribute("href"))
    .toBe("/docs/install")
  expect(box(links()[0]!).right).toBeLessThan(middle)

  render(
    <Docs>
      <Pager />
    </Docs>
  )
  await expect.poll(pagination).toBeNull()
})

it("lifts a card under the pointer, and holds it still for a reader who asked for less motion", async () => {
  await page.viewport(1280, 800)
  await mount(
    <Docs>
      <Pager previous={PREVIOUS} next={NEXT} />
    </Docs>
  )
  await expect.poll(pagination).not.toBeNull()
  const [previous] = links()
  expect(getComputedStyle(previous!).translate).toBe("0px")
  await userEvent.hover(previous!)
  await expect
    .poll(() => getComputedStyle(previous!).translate)
    .toBe("0px -2px")
  expect(reducedDurations(previous!)).toEqual(["0s"])
})

it("is reached by the keyboard in reading order, and readable by day and by night", async () => {
  await page.viewport(1280, 800)
  await mount(
    <Docs>
      <Pager previous={PREVIOUS} next={NEXT} />
    </Docs>
  )
  await expect.poll(pagination).not.toBeNull()
  const [previous, next] = links()
  await userEvent.tab()
  expect(document.activeElement).toBe(previous)
  await userEvent.tab()
  expect(document.activeElement).toBe(next)
  // The browser's own focus ring is kept.
  expect(getComputedStyle(next!).outlineStyle).not.toBe("none")

  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of words(previous!))
      expect(
        contrast(element),
        `${scheme}: ${element.textContent}`
      ).toBeGreaterThanOrEqual(4.5)
  }
})

it("takes a site's own words, its place and its tile", async () => {
  await mount(
    <Docs>
      <Pager
        previous={PREVIOUS}
        next={NEXT}
        previousLabel="Before"
        nextLabel="After"
        label="More pages"
        sx={own.place}
        tileSx={own.tile}
      />
    </Docs>
  )
  await expect.poll(pagination).not.toBeNull()
  expect(pagination()!.getAttribute("aria-label")).toBe("More pages")
  expect(links().map((link) => link.textContent)).toEqual([
    "BeforeInstallation",
    "AfterTheming the frame",
  ])
  expect(getComputedStyle(pagination()!).marginBlockStart).toBe("56px")
  const tile = document.querySelector<HTMLElement>("nav [aria-hidden]")!
  expect(getComputedStyle(tile).backgroundColor).toBe("rgb(0, 128, 255)")
  // The rest of the tile is still the item's.
  expect(getComputedStyle(tile).width).toBe("40px")
})

it("draws a site's own drawing on each tile, in place of the arrow", async () => {
  await mount(
    <Docs>
      <Pager
        previous={PREVIOUS}
        next={NEXT}
        tile={(side) => <b data-side={side}>{side === "next" ? "›" : "‹"}</b>}
      />
    </Docs>
  )
  await expect.poll(pagination).not.toBeNull()
  const tiles = [...document.querySelectorAll("nav a > [aria-hidden]")]
  expect(tiles).toHaveLength(2)
  // Each side is told which it is, and the item's own arrow is not drawn beside it.
  expect(
    tiles.map((tile) => tile.querySelector("b")!.getAttribute("data-side"))
  ).toEqual(["previous", "next"])
  for (const tile of tiles) expect(tile.querySelector("svg")).toBeNull()
  // The tile itself is still the item's: its size and its place in the card.
  expect(getComputedStyle(tiles[0]!).width).toBe("40px")
})

it("gives a page's tools two arrows, each named by where it leads", async () => {
  await page.viewport(390, 800)
  const { render } = await mount(
    <Docs>
      <PagerArrows previous={PREVIOUS} next={NEXT} sx={own.place} />
    </Docs>
  )
  await expect.poll(() => links().length).toBe(2)
  expect(links().map((link) => link.getAttribute("aria-label"))).toEqual([
    "Previous: Installation",
    "Next: Theming the frame",
  ])
  expect(links().map((link) => link.getAttribute("href"))).toEqual([
    "/docs/install",
    "/docs/theming",
  ])
  expect(getComputedStyle(links()[0]!.parentElement!).marginBlockStart).toBe(
    "56px"
  )

  // 32 px to look at, and 44 px for a finger.
  const [previous] = links()
  expect(box(previous!).width).toBe(32)
  expect(box(previous!).height).toBe(32)
  expect(getComputedStyle(previous!, "::after").inset).toBe("-6px")

  // A step smaller where a pointer is the rule.
  await page.viewport(1280, 800)
  await expect.poll(() => box(previous!).width).toBe(28)
  expect(getComputedStyle(previous!, "::after").inset).toBe("0px")

  render(
    <Docs>
      <PagerArrows next={NEXT} nextLabel="After" />
    </Docs>
  )
  await expect
    .poll(() => links().map((link) => link.getAttribute("aria-label")))
    .toEqual(["After: Theming the frame"])

  render(
    <Docs>
      <PagerArrows previous={PREVIOUS} previousLabel="Before" />
    </Docs>
  )
  await expect
    .poll(() => links().map((link) => link.getAttribute("aria-label")))
    .toEqual(["Before: Installation"])

  render(
    <Docs>
      <PagerArrows />
    </Docs>
  )
  await expect.poll(() => links().length).toBe(0)
  expect(document.querySelector("span")).toBeNull()
})

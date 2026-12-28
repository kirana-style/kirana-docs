import type { PageMeta } from "@kirana-docs/core/types"
import { expect, it } from "vite-plus/test"

import { dayText, editHref } from "../src/source.ts"

const page: PageMeta = {
  href: "/docs/cli",
  file: "content/docs/cli.md",
  title: "CLI",
  description: "",
  section: "start",
  order: 1,
}
const BASE = "https://github.com/acme/site/edit/main/apps/docs"

it("adds a page's file to the address its sources are edited under", () => {
  expect(editHref(page, BASE)).toBe(`${BASE}/content/docs/cli.md`)
  expect(editHref(page, `${BASE}/`)).toBe(`${BASE}/content/docs/cli.md`)
  // Each part of the path is encoded, and stays a part.
  expect(
    editHref({ ...page, file: "content/docs/c# & café/a?b.md" }, BASE)
  ).toBe(`${BASE}/content/docs/c%23%20%26%20caf%C3%A9/a%3Fb.md`)
})

it("takes a site's own answer for a page, also none", () => {
  const own = (each: PageMeta) =>
    each.section === "start" ? `https://cms.example/${each.title}` : undefined
  expect(editHref(page, own)).toBe("https://cms.example/CLI")
  expect(editHref({ ...page, section: "api" }, own)).toBeUndefined()
})

it("has no address where the site names none, or the page no file", () => {
  const { file: _file, ...written } = page
  expect(editHref(page, undefined)).toBeUndefined()
  expect(editHref(page, "")).toBeUndefined()
  expect(editHref(written, BASE)).toBeUndefined()
})

it("says a day in the language it is given, the same day in every time zone", () => {
  expect(dayText("2026-12-28")).toBe("December 28, 2026")
  expect(dayText("2026-12-28", "en-GB")).toBe("28 December 2026")
  expect(dayText("2026-12-28", "id")).toBe("28 Desember 2026")
})

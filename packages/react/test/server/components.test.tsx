/**
 * The component docs' entry on a server: no storage, no cookie jar, no window. A page renders
 * with the site's first combination and no frame, which is what a browser then starts from.
 */
import { renderToString } from "react-dom/server"
import { expect, it } from "vite-plus/test"

import {
  ComponentDocsProvider,
  savedCombination,
  useCombination,
  useComponentDocs,
  useFollowingTabs,
  usePreview,
  useSavedCombination,
  useVariants,
} from "../../src/components.tsx"
import type { ComponentDocsConfig } from "../../src/components.tsx"

const SITE: ComponentDocsConfig = {
  combinations: [
    { id: "react/base", label: "React · Base UI" },
    { id: "vue/reka", label: "Vue · Reka UI" },
  ],
  previewSrc: (item, combination) => `/preview/${combination}/${item}`,
  frameQuery: () => {
    throw new Error("read on a server")
  },
}

it("stops outside its provider, saying what is missing", () => {
  function Bare() {
    return <b>{useComponentDocs().combinations.length}</b>
  }
  expect(() => renderToString(<Bare />)).toThrow(
    "@kirana-docs/react: wrap the docs in <ComponentDocsProvider>"
  )
})

it("renders the site's first combination, whatever a reader saved", () => {
  function Shown() {
    const { available, current } = useCombination()
    const saved = useSavedCombination() ?? "none"
    return <b>{`${current?.id} of ${available.length}, saved ${saved}`}</b>
  }
  expect(
    renderToString(
      <ComponentDocsProvider value={SITE}>
        <Shown />
      </ComponentDocsProvider>
    )
  ).toBe("<b>react/base of 2, saved none</b>")
  expect(savedCombination()).toBeNull()
})

it("renders a preview with no frame yet, and asks the browser nothing", () => {
  function Framed() {
    const { served, src, loading } = usePreview("button-demo", "vue/reka")
    return <b>{[served, src ?? "none", loading].join(" ")}</b>
  }
  expect(
    renderToString(
      <ComponentDocsProvider value={SITE}>
        <Framed />
      </ComponentDocsProvider>
    )
  ).toBe("<b>true none false</b>")
})

it("renders tabs that follow on the site's first combination, and a page's variants as links", () => {
  function Tabs() {
    const following = useFollowingTabs([
      { slug: "vue", name: "Vue · Reka UI" },
      { slug: "react", name: "React · Base UI" },
    ])
    const { variants } = useVariants()
    return <b>{`${following?.value} open, ${variants.length} variants`}</b>
  }
  expect(
    renderToString(
      <ComponentDocsProvider value={SITE}>
        <Tabs />
      </ComponentDocsProvider>
    )
  ).toBe("<b>react open, 0 variants</b>")
  // Docs with no components: the group keeps its own tab.
  expect(renderToString(<Tabs />)).toBe("<b>undefined open, 0 variants</b>")
})

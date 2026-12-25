import { describe, expect, it } from "vite-plus/test"

import { narrow, variantHref } from "../src/variants.ts"

const VARIANTS = [
  { id: "react/base", label: "Base UI", name: "React with Base UI" },
  { id: "react/aria", label: "React Aria", name: "React with React Aria" },
  { id: "vue/ark", label: "Vue", name: "Vue" },
]

const SOURCE = `---
title: Button
---

# Button

<!-- ::preview item="button-demo" combinations="react/base,react/aria,vue/ark" -->
<!-- ::preview item="button-rtl" combinations="react/base" -->

<!-- ::start:only react/base,react/aria -->
With shadcn/ui's CLI too.
<!-- ::end:only -->

<!-- ::start:tabs -->

### Base UI

base usage

### Vue

vue usage

<!-- ::end:tabs -->

<!-- ::start:tabs -->

### npm

npm i

<!-- ::end:tabs -->
`

describe("narrow", () => {
  it("keeps what the variant has and pins its embeds", () => {
    const vue = narrow(SOURCE, "vue/ark", VARIANTS)
    expect(vue).toContain(
      '<!-- ::preview item="button-demo" combinations="vue/ark" -->'
    )
    expect(vue).not.toContain("button-rtl")
    expect(vue).not.toContain("shadcn/ui's CLI")
    expect(vue).toContain("vue usage")
    expect(vue).not.toContain("base usage")
    expect(vue).not.toContain("### Vue")
    expect(vue).toContain("# Button\n\n<!-- ::frameworks -->")
  })

  it("drops a variant tab group where the variant has no section", () => {
    const aria = narrow(SOURCE, "react/aria", VARIANTS)
    expect(aria).not.toContain("usage")
    expect(aria).toContain("With shadcn/ui's CLI too.")
  })

  it("gives a section to every variant its heading names", () => {
    const shared =
      "<!-- ::start:tabs -->\n\n### Base UI, React Aria\n\nreact usage\n\n### Vue\n\nvue usage\n\n<!-- ::end:tabs -->\n"
    expect(narrow(shared, "react/aria", VARIANTS)).toContain("react usage")
    expect(narrow(shared, "vue/ark", VARIANTS)).not.toContain("react usage")
  })

  it("leaves a tab group of other headings alone", () => {
    expect(narrow(SOURCE, "react/base", VARIANTS)).toContain("### npm")
  })

  it("narrows a block inside another", () => {
    const nested =
      "<!-- ::start:only react/base,vue/ark -->\n\n## Popup\n\n<!-- ::start:only react/base -->\n\nreact's\n\n<!-- ::end:only -->\n\n<!-- ::start:only vue/ark -->\n\nvue's\n\n<!-- ::end:only -->\n\nboth's\n\n<!-- ::end:only -->\n"
    expect(narrow(nested, "vue/ark", VARIANTS).trim()).toBe(
      "## Popup\n\nvue's\n\nboth's"
    )
    expect(narrow(nested, "react/aria", VARIANTS).trim()).toBe("")
  })

  it("leaves a tab group with no headings, and an embed that names no combinations", () => {
    const plain =
      '<!-- ::start:tabs -->\n\nno headings here\n\n<!-- ::end:tabs -->\n\n<!-- ::preview item="button-demo" -->\n'
    expect(narrow(plain, "vue/ark", VARIANTS)).toBe(plain)
  })

  it("puts the chat runtime's switch beside the frameworks where the page shows a chat demo", () => {
    const RUNTIMES = ["ai-sdk", "tanstack-ai"]
    const frameworks = (body: string, runtimes = RUNTIMES) =>
      /<!-- ::frameworks.*-->/.exec(
        narrow(`# Chat\n\n${body}\n`, "vue/ark", VARIANTS, runtimes)
      )?.[0]
    expect(frameworks("Text.")).toBe("<!-- ::frameworks -->")
    // A site with no such choice has no switch to draw.
    expect(
      frameworks('<!-- ::preview item="chat" runtimes="ai-sdk" -->', [])
    ).toBe("<!-- ::frameworks -->")
    expect(
      frameworks('<!-- ::preview item="chat" runtimes="ai-sdk,tanstack-ai" -->')
    ).toBe('<!-- ::frameworks runtimes="ai-sdk,tanstack-ai" -->')
    expect(
      frameworks(
        '<!-- ::start:runtime name="ai-sdk" -->\nText.\n<!-- ::end:runtime -->'
      )
    ).toBe('<!-- ::frameworks runtimes="ai-sdk,tanstack-ai" -->')
  })

  it("refuses an unknown variant in ::only", () => {
    expect(() =>
      narrow(
        "<!-- ::start:only svelte/ark -->x<!-- ::end:only -->",
        "vue/ark",
        VARIANTS
      )
    ).toThrow(/svelte\/ark/)
  })
})

describe("variantHref", () => {
  it("puts the variant before the page's name", () => {
    expect(variantHref("/docs/components/button", "vue/ark")).toBe(
      "/docs/components/vue/ark/button"
    )
  })
})

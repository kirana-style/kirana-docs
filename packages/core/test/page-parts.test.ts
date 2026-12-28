import { expect, it } from "vite-plus/test"

import { plainBlocks, plainLinks } from "../src/generate.ts"

/**
 * A frame draws these blocks as cards, as a tree of files and as a folded part of the page. What
 * they say is ordinary Markdown, so a page's twin keeps all of it: a list, and a title that is
 * the block's first line.
 */
it("keeps what a page's blocks say in its twin, without their markers", () => {
  const page = [
    "<!-- ::start:cards -->",
    "- [Install](/docs/install): add it to a project",
    "<!-- ::end:cards -->",
    "",
    "<!-- ::start:files -->",
    "- src/",
    "  - **main.ts**: where it starts",
    "<!-- ::end:files -->",
    "",
    "<!-- ::start:details -->",
    "**Why the order matters**",
    "",
    "Because.",
    "<!-- ::end:details -->",
  ]
  expect(plainLinks(plainBlocks(page.join("\n")), "https://example.com")).toBe(
    [
      "- [Install](https://example.com/docs/install.md): add it to a project",
      "",
      "- src/",
      "  - **main.ts**: where it starts",
      "",
      "**Why the order matters**",
      "",
      "Because.",
      "",
    ].join("\n")
  )
})

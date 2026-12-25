import { parseMarkdown } from "@tanstack/markdown/parser"
import { describe, expect, it } from "vite-plus/test"

import {
  createInline,
  enrich,
  highlightInline,
  highlightSource,
  highlightTerminal,
  inlineLang,
  splitHints,
} from "../src/highlight.ts"
import { createExtensions, extensions } from "../src/markdown.ts"

/** A site that documents a command line of its own, as Kirana's sites do. */
const SITE = {
  commands: ["kirana-style", "kirana"],
  flags: ["dry-run", "--install"],
}

/** The text of every token span of a kind, in order. */
const tokens = (html: string, kind: string) =>
  [...html.matchAll(new RegExp(`th-${kind}">([^<]*)<`, "g"))].map(
    (match) => match[1]
  )

describe("highlighting names the grammar leaves plain", () => {
  it("colours calls, members, keys, JSX tags and attributes, and leaves bindings alone", () => {
    const html = highlightSource(
      'const card = css({ display: "grid" })\nexport const Card = () => <p sx={[styles.card, ...rest]} />',
      "tsx"
    )
    expect(tokens(html, "function")).toEqual(["css"])
    expect(tokens(html, "property")).toEqual(["display", "card"])
    expect(tokens(html, "tag")).toEqual(["p"])
    expect(tokens(html, "attr")).toEqual(["sx"])
    // `card` after `const`, and `rest` after a spread, are names, not attributes or members.
    expect(html).toContain("</span> card = ")
    expect(html).toContain("...rest")
  })

  it("colours a command line's flags, and leaves other languages as the grammar wrote them", () => {
    expect(
      tokens(enrich("kirana-style init --dry-run -y", "bash"), "attr")
    ).toEqual(["--dry-run", "-y"])
    expect(enrich("a { color: red }", "css")).toBe("a { color: red }")
  })

  it("highlights a Vue or Svelte component, its script and its template", () => {
    const vue = highlightSource(
      '<script setup lang="ts">\nimport { css } from "@kirana-style/core"\n</script>\n\n<template>\n  <Alert v-if="open" :sx="styles.card" />\n</template>',
      "vue"
    )
    expect(tokens(vue, "keyword")).toEqual(["import", "from"])
    expect(tokens(vue, "tag")).toEqual([
      "script",
      "script",
      "template",
      "Alert",
      "template",
    ])
    expect(tokens(vue, "attr")).toEqual(["lang", "v-if", ":sx"])
    const svelte = highlightSource(
      '<script lang="ts">\n  let open = $state(false)\n</script>\n\n<Alert sx={styles.card} />',
      "svelte"
    )
    expect(tokens(svelte, "keyword")).toContain("let")
    expect(tokens(svelte, "tag")).toContain("Alert")
  })
})

describe("inline code", () => {
  const site = createInline(SITE)

  it("guesses the language from the text", () => {
    expect(inlineLang("npm install")).toBe("shell")
    expect(inlineLang("package.json")).toBe("plaintext")
    expect(inlineLang("@kirana-style/preset-scales")).toBe("plaintext")
    expect(inlineLang("@layer kirana")).toBe("css")
    expect(inlineLang("var(--gap)")).toBe("css-value")
    expect(inlineLang("--kvRYYL")).toBe("css-value")
    expect(inlineLang("hover:bg-blue-600/50")).toBe("utility")
    expect(inlineLang("grid gap-4 p-4")).toBe("utility")
    expect(inlineLang("w-(--sidebar-width)")).toBe("utility")
    expect(inlineLang("styles.card")).toBe("tsx")
    expect(inlineLang("css({})")).toBe("tsx")
    expect(inlineLang("Card")).toBe("tsx")
  })

  it("reads a site's own commands and flags as a command line, once the site names them", () => {
    expect(site.inlineLang("kirana-style init")).toBe("shell")
    expect(site.inlineLang("--dry-run")).toBe("shell")
    expect(site.highlightInline("--install")).toBe(
      '<span class="th-token th-attr">--install</span>'
    )
    expect(tokens(site.highlightInline("kirana-style lsp"), "command")).toEqual(
      ["kirana-style"]
    )
    // Unnamed, a command is words like any others, and a flag reads as a custom property.
    expect(inlineLang("kirana-style init")).toBe("utility")
    expect(inlineLang("--dry-run")).toBe("css-value")
    // A name is taken as written, never as a pattern.
    expect(createInline({ commands: ["a.b"] }).inlineLang("axb run")).toBe(
      "utility"
    )
  })

  it("colours each kind of span", () => {
    expect(highlightInline("kirana.config.json")).toBe("kirana.config.json")
    expect(
      tokens(highlightInline("calc(<value> * -1.5rem)"), "function")
    ).toEqual(["calc"])
    expect(
      tokens(highlightInline("calc(<value> * -1.5rem)"), "comment")
    ).toEqual(["&lt;value&gt;"])
    expect(
      tokens(highlightInline("calc(<value> * -1.5rem)"), "number")
    ).toEqual(["-1.5rem"])
    expect(tokens(highlightInline("var(--gap)"), "variable")).toEqual(["--gap"])
    const utility = highlightInline(
      "data-[state=open]:p-4 bg-blue-600/50 w-(--x) p-[3px]"
    )
    expect(tokens(utility, "attr")).toEqual(["data-[state=open]:"])
    expect(tokens(utility, "number")).toEqual(["4", "600", "/50"])
    expect(tokens(utility, "variable")).toEqual(["(--x)"])
    expect(tokens(utility, "string")).toEqual(["[3px]"])
    expect(tokens(highlightInline("npm run build"), "command")).toEqual(["npm"])
  })
})

describe("terminal sessions", () => {
  it("puts a prompt before commands and colours output the way a terminal does", () => {
    const html = highlightTerminal(
      [
        "$ kirana-style check src",
        "error[KRN1401] relation-without-anchor: never applied (a.tsx)",
        "warning[KRN1703] sx-on-external-component: not read",
        "error: plain",
        "  help: apply relation.anchor",
        "✓ engine       native",
        "All good.",
        "✗ packages     missing",
        "! types        not set up",
        "--- next.config.ts",
        "+ import x",
        "- export y",
        "  …",
        "  --> src/card.tsx:4:3",
        "1 diagnostic(s), 1 error(s)",
        "plain <text>",
        "",
      ].join("\n")
    )
    const lines = html.split("\n")
    expect(lines).toHaveLength(16)
    expect(lines[0]).toMatch(
      /^<span class="th-token th-prompt">\$<\/span> <span class="th-token th-command">kirana/
    )
    expect(tokens(html, "deleted")).toEqual([
      "error[KRN1401]",
      "error",
      "✗",
      "- export y",
    ])
    expect(tokens(html, "type")).toEqual(["warning[KRN1703]", "!"])
    expect(tokens(html, "strong")).toEqual([
      " relation-without-anchor",
      " sx-on-external-component",
      "",
      "--- next.config.ts",
    ])
    expect(tokens(html, "inserted")).toEqual([
      "help:",
      "✓",
      "All good.",
      "+ import x",
    ])
    expect(tokens(html, "comment")).toEqual([
      "  …",
      "  --&gt; src/card.tsx:4:3",
      "1 diagnostic(s), 1 error(s)",
    ])
    expect(lines.at(-1)).toBe("plain &lt;text&gt;")
  })

  it("colours a diagnostic report by its severity, its frame muted", () => {
    const html = highlightTerminal(
      [
        "  ⚠ KRN1703 sx-on-external-component: not read",
        "    ╭─[src/menu.tsx:14:21]",
        " 13 │   <Menu.Portal>",
        " 14 │     <Menu.Popup sx={popup} />",
        "    ·                 ──────────",
        "    ·",
        "    ╰────",
        "  help: spread the compiled props",
        "  × KRN1401 relation-without-anchor: never applied (a.tsx)",
        "  ☞ KRN1601 dynamic-bridged: bridged",
        // Any tool's report in this style, whatever it names before the colon.
        "  × eslint(no-unused-vars)<T>: 'a' is never read",
      ].join("\n")
    )
    expect(tokens(html, "type")).toEqual(["⚠", "                 ──────────"])
    expect(tokens(html, "deleted")).toEqual(["×", "×"])
    expect(tokens(html, "strong")).toEqual([
      "KRN1703 sx-on-external-component",
      "KRN1401 relation-without-anchor",
      "KRN1601 dynamic-bridged",
      "eslint(no-unused-vars)&lt;T&gt;",
    ])
    expect(tokens(html, "comment")).toEqual([
      "    ╭─[src/menu.tsx:14:21]",
      " 13 │",
      " 14 │",
      "    ·",
      "    ·",
      "    ╰────",
      "☞",
    ])
    expect(html.split("\n")[2]).toContain("   &lt;Menu.Portal&gt;")
  })

  it("treats every line of a shell block as a command, except comments and blank lines", () => {
    const html = highlightTerminal(
      "kirana-style init\n\n# a note\nkirana-style doctor\n",
      true
    ).split("\n")
    expect(html[0]).toContain("th-prompt")
    expect(html[1]).toBe("")
    expect(html[2]).not.toContain("th-prompt")
    expect(html[3]).toContain("th-prompt")
  })
})

describe("editor blocks", () => {
  it("takes the //: notes off the lines they end", () => {
    expect(splitHints("<a sx={x}> //: grid · p 1rem\n<b />\n")).toEqual({
      code: "<a sx={x}>\n<b />",
      hints: [{ line: 0, text: "grid · p 1rem" }],
    })
  })
})

describe("the markdown pipeline", () => {
  const parse = (source: string) => parseMarkdown(source, { extensions })

  it("highlights inline code with the site's own commands, where the site names them", () => {
    const html = (using: typeof extensions) =>
      JSON.stringify(
        parseMarkdown("Run `kirana-style init`.", { extensions: using })
      )
    expect(html(createExtensions(SITE))).toContain("th-command")
    expect(html(extensions)).not.toContain("th-command")
  })

  it("highlights inline code in paragraphs, emphasis, links and tables, not in headings", () => {
    const document = parse(
      "# Title `css()`\n\nText `sx={a}`, **bold `p-4`** and [a `b`](/x).\n\n| A |\n| - |\n| `c()` |\n"
    )
    const json = JSON.stringify(document.children)
    expect(json.match(/md-inline-code/g)).toHaveLength(4)
    expect(JSON.stringify(document.children[0])).not.toContain("md-inline-code")
  })

  it("renders shell blocks and sessions as terminals, and `editor` blocks with hints", () => {
    const document = parse(
      [
        "```bash",
        "kirana-style init",
        "```",
        "",
        "```console",
        "$ kirana-style check src",
        "```",
        "",
        '```tsx editor file="a.tsx"',
        "<a sx={x} /> //: grid",
        "```",
        "",
        '```tsx title="b.tsx" {1}',
        "const a = 1",
        "```",
        "",
        "> quote",
        "",
        "- item `x()`",
      ].join("\n")
    )
    const [bash, session, editor, plain] = document.children as {
      properties: Record<string, string>
    }[]
    expect(bash!.properties.variant).toBe("terminal")
    expect(session!.properties.variant).toBe("terminal")
    expect(editor!.properties).toMatchObject({
      variant: "editor",
      hints: '[{"line":0,"text":"grid"}]',
      source: "<a sx={x} />",
      file: "a.tsx",
    })
    expect(plain!.properties.variant).toBeUndefined()
    expect(plain!.properties.title).toBe("b.tsx")
  })

  it("joins a `do` block and the `dont` block after it into a pair", () => {
    const document = parse(
      [
        "```tsx do",
        "sx={[styles.card, sx]}",
        "```",
        "",
        "```tsx dont",
        "sx={[sx, styles.card]}",
        "```",
        "",
        "Between.",
        "",
        "```tsx dont",
        "alone()",
        "```",
        "",
        "```tsx do",
        "first()",
        "```",
        "",
        "```tsx",
        "plain()",
        "```",
        "",
        "```tsx do",
        "last()",
        "```",
      ].join("\n")
    )
    const nodes = document.children as {
      type: string
      properties?: Record<string, string>
    }[]
    expect(nodes.map((node) => node.properties?.variant ?? node.type)).toEqual([
      "pair",
      "paragraph",
      "dont",
      "do",
      "component",
      "do",
    ])
    expect(nodes[0]!.properties).toMatchObject({
      source: "sx={[styles.card, sx]}",
      pairSource: "sx={[sx, styles.card]}",
    })
    expect(nodes[0]!.properties!.pairHtml).toContain("styles")
  })
})

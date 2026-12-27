import { expect, it } from "vite-plus/test"

import { plainMarkup, useHighlighter } from "../src/highlighted.ts"
import { mount } from "./mount.tsx"

function Code({ source, wanted }: { source: string; wanted?: boolean }) {
  const highlight = useHighlighter(wanted)
  return <code dangerouslySetInnerHTML={{ __html: highlight(source, "ts") }} />
}

const code = () => document.querySelector("code")!

it("writes code as markup that draws its own characters", () => {
  expect(plainMarkup('if (a < b && b > "c") {}')).toBe(
    "if (a &lt; b &amp;&amp; b &gt; &quot;c&quot;) {}"
  )
})

it("shows code plain, then coloured once the highlighter is there", async () => {
  const { render, unmount } = mount(
    <Code source="const a = '<b>'" wanted={false} />
  )
  await expect.poll(() => code().textContent).toBe("const a = '<b>'")
  // Not wanted yet: nothing is loaded, and the text is drawn as text.
  await new Promise((resolve) => setTimeout(resolve, 100))
  expect(code().querySelector(".th-token")).toBeNull()
  expect(code().querySelector("b")).toBeNull()

  render(<Code source="const a = '<b>'" />)
  await expect
    .poll(() => code().querySelector(".th-keyword")?.textContent)
    .toBe("const")
  expect(code().textContent).toBe("const a = '<b>'")
  expect(code().querySelector("b")).toBeNull()

  // A second block has the highlighter the first one loaded.
  unmount()
  mount(<Code source="let b = 2" />)
  await expect
    .poll(() => code().querySelector(".th-keyword")?.textContent)
    .toBe("let")
})

/** Code read after the build, on a server: plain, as the browser's first render has it. */
import { renderToString } from "react-dom/server"
import { expect, it } from "vite-plus/test"

import { useHighlighter } from "../../src/highlighted.ts"

it("renders code plain, loading nothing", () => {
  function Code() {
    const highlight = useHighlighter()
    return (
      <code dangerouslySetInnerHTML={{ __html: highlight("a < b", "ts") }} />
    )
  }
  expect(renderToString(<Code />)).toBe("<code>a &lt; b</code>")
})

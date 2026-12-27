/** On a server there is no storage to read: a block is written for the first manager. */
import { renderToString } from "react-dom/server"
import { expect, it } from "vite-plus/test"

import { useInstall, usePackageManager } from "../../src/package-manager.ts"

it("renders the first manager, and an install block for it", () => {
  function Block() {
    const [manager] = usePackageManager()
    const [narrowed] = usePackageManager(["vp", "bun"])
    const install = useInstall({ packages: "react" })
    return (
      <pre data-manager={manager} data-narrowed={narrowed}>
        {install.source}
      </pre>
    )
  }
  expect(renderToString(<Block />)).toBe(
    '<pre data-manager="npm" data-narrowed="vp">npm install react</pre>'
  )
})

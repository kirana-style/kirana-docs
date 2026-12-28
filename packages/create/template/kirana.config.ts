import { defineConfig } from "@kirana-style/core/config"
import { installConfig } from "./src/lib/kirana/kirana.ts"

export default defineConfig({
  ...installConfig,
  // Where `npx kirana-style ui add` and `ui update` read components from.
  ui: {
    registries: {
      "@kirana-docs": "https://docs.kirana-style.workers.dev/r/{name}.json",
    },
    framework: "react",
    base: "kirana",
  },
})

import { defineConfig } from "@kirana-style/core/config"
import { installConfig } from "./src/lib/kirana/kirana.ts"

export default defineConfig({
  ...installConfig,
  ui: {
    framework: "react",
    base: "kirana",
  },
})

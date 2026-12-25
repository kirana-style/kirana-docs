import { defineConfig } from "@kirana-style/core/config"

export default defineConfig({
  // The Workers runtime's own modules, which the server code imports.
  externals: ["cloudflare:"],
})
